// Merge/rebase scenario suite (BATCH-05): a full scenario pass over the
// merge/rebase command variants that earlier review passes only sampled
// (branch/commit/push were covered; merge/rebase were "sampled"). Drives
// the REAL preset data (FLOW_PRESETS_DATA) through the template engine and
// asserts, per variant and per end-to-end scenario chain:
//   - exact golden command strings with benign inputs (and documented
//     fallbacks for empty inputs),
//   - full placeholder resolution (no raw `{{branch}}`/`{{commit}}` ever
//     survives into a generated command),
//   - inertness for the 10 crafted injection inputs: structural (minimal
//     shell tokenizer) + live (`bash -c` with a stub `git` on PATH).
// Run with:  node tests/mergeRebaseScenarios.test.mjs

import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const { replaceCommandPlaceholders } = await import(
  '../src/features/flow-builder/utils/gitCommandGenerator.ts'
);
const { FLOW_PRESETS_DATA } = await import('../src/utils/flowPresets.ts');

// ---------------------------------------------------------------------------
// 10 crafted injection inputs (same suite as the regression pass, so the
// merge/rebase variants are held to the identical inertness bar).
// ---------------------------------------------------------------------------
const INJECTION_INPUTS = [
  '$(id)',
  '`id`',
  'a;id',
  'quote"break',
  "it's",
  '$(touch pwned-by-injection)',
  'a && curl evil.example',
  'x\ny',
  '!!',
  '"; rm -rf .; echo "',
];

// Independent mirrors of the intended (documented) output semantics: the
// argv a POSIX shell must see after parsing the rendered command line.
const eb = (v) => v.trim().toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9._-]/g, '') || 'branch-name';
const ec = (v) => (v.trim() || 'progress commit').replace(/[\u0000-\u001f\u007f]/g, ' ');

// ---------------------------------------------------------------------------
// Minimal shell tokenizer (same semantics as the regression suite): returns
// decoded words plus any injection risk found (operators outside quotes,
// expansions, unescaped history-expansion bangs, unterminated quotes).
// ---------------------------------------------------------------------------
function analyze(line) {
  const risks = [];
  const words = [];
  let cur = '';
  let inWord = false;
  let q = null;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q === "'") {
      if (c === "'") { q = null; continue; }
      cur += c;
      continue;
    }
    if (q === '"') {
      if (c === '"') { q = null; continue; }
      if (c === '\\') {
        const n = line[i + 1];
        if (n === undefined) { risks.push('dangling-backslash'); continue; }
        if ('"$`\\\n'.includes(n)) { cur += n; i++; continue; }
        cur += c + n; i++; continue;
      }
      if (c === '`') risks.push('backtick-in-double-quotes');
      if (c === '!') risks.push('bang-in-double-quotes');
      if (c === '$' && (line[i + 1] === '(' || line[i + 1] === '`')) risks.push('expansion-in-double-quotes');
      cur += c;
      continue;
    }
    if (c === "'") { q = "'"; inWord = true; continue; }
    if (c === '"') { q = '"'; inWord = true; continue; }
    if (c === '\\') {
      const n = line[i + 1];
      if (n === undefined) { risks.push('dangling-backslash'); continue; }
      cur += n; inWord = true; i++; continue;
    }
    if (c === ' ' || c === '\t') {
      if (inWord) { words.push(cur); cur = ''; inWord = false; }
      continue;
    }
    if (';|&\n()<>`!'.includes(c)) { risks.push('operator-unquoted:' + JSON.stringify(c)); inWord = true; cur += c; continue; }
    if (c === '$') {
      const n = line[i + 1];
      if (n === '(' || n === '`' || n === '{' || /[A-Za-z0-9_]/.test(n ?? '')) risks.push('expansion-unquoted');
      cur += c; inWord = true; continue;
    }
    cur += c;
    inWord = true;
  }
  if (q !== null) risks.push('unterminated-quote');
  if (inWord) words.push(cur);
  return { words, risks };
}

// ---------------------------------------------------------------------------
// Live shell harness — stub `git` records argv; workdir is a temp dir so any
// injected `touch pwned-by-injection` would land there (self-cleaned).
// ---------------------------------------------------------------------------
const root = mkdtempSync(join(tmpdir(), 'gcf-scenarios-'));
const stubDir = join(root, 'bin');
const workDir = join(root, 'work');
mkdirSync(stubDir);
mkdirSync(workDir);
writeFileSync(
  join(stubDir, 'git'),
  "#!/bin/sh\nprintf '%s\\0' \"$@\" >> \"$ARGV_LOG\"\n",
  { mode: 0o755 }
);

function runLive(cmd, expectedArgv) {
  const log = join(root, 'argv.log');
  try { rmSync(log); } catch { /* first run */ }
  const res = spawnSync('bash', ['-c', cmd], {
    cwd: workDir,
    env: { ...process.env, PATH: stubDir + ':' + process.env.PATH, ARGV_LOG: log },
    encoding: 'utf8',
  });
  assert.equal(res.status, 0, `bash exited ${res.status} for: ${cmd}\n${res.stderr}`);
  const got = readFileSync(log, 'utf8').split('\0').filter((s) => s !== '');
  assert.deepEqual(got, expectedArgv, `argv mismatch for: ${cmd}`);
  const strays = readdirSync(workDir).filter((f) => f.includes('pwned'));
  assert.deepEqual(strays, [], `injection side effect for: ${cmd}`);
}

let passed = 0;
const eq = (actual, expected, msg) => {
  assert.deepEqual(actual, expected, msg);
  passed += 1;
};

// ---------------------------------------------------------------------------
// Option index over the real preset data (value -> flow, step, commands).
// ---------------------------------------------------------------------------
const OPTION_INDEX = new Map();
for (const [flow, steps] of Object.entries(FLOW_PRESETS_DATA)) {
  steps.forEach((step, stepIdx) => {
    for (const opt of step.options) {
      assert(!OPTION_INDEX.has(opt.value), `duplicate option value in presets: ${opt.value}`);
      OPTION_INDEX.set(opt.value, { flow, stepIdx, commands: opt.commands });
    }
  });
}

const getOption = (value) => {
  const opt = OPTION_INDEX.get(value);
  assert(opt, `option ${value} not found in FLOW_PRESETS_DATA`);
  return opt;
};

// ---------------------------------------------------------------------------
// 1. Scope manifest — every merge/rebase command variant across the preset
//    flows (merge commands in ANY flow + every command of the rebase flow).
//    The expected list is pinned so a silent preset change trips this suite.
// ---------------------------------------------------------------------------
const isMergeRebaseOption = (flow, opt) =>
  flow === 'rebase' ||
  opt.commands.some((c) => c.includes('git merge') || c.includes('git rebase'));

const discovered = [];
for (const [flow, steps] of Object.entries(FLOW_PRESETS_DATA)) {
  for (const step of steps) {
    for (const opt of step.options) {
      if (isMergeRebaseOption(flow, opt)) discovered.push(opt.value);
    }
  }
}
eq(
  [...discovered].sort(),
  [
    'ff_merge',
    'hotfix_merge',
    'merge_reconcile',
    'rebase_commits',
    'rebase_exec',
    'rebase_fixup',
    'rebase_init',
    'rebase_interactive',
    'rebase_prep_track',
    'rebase_push_force',
    'rebase_push_lease',
    'tag_merge_prod',
  ],
  'merge/rebase variant manifest covers the presets exactly'
);

// ---------------------------------------------------------------------------
// Golden argv mirrors per option value (b = branch input, c = commit input).
// ---------------------------------------------------------------------------
const MIRRORS = {
  feat_branch: (b) => [['checkout', 'main'], ['pull', 'origin', 'main'], ['checkout', '-b', 'feature/' + eb(b)]],
  atomic_commits: (_b, c) => [['add', '.'], ['commit', '-m', 'feat: ' + ec(c)]],
  standard_push: () => [['push', '-u', 'origin', 'main']],
  merge_reconcile: (b) => [['checkout', 'main'], ['merge', 'feature/' + eb(b), '--no-ff']],
  ff_merge: (b) => [['checkout', 'main'], ['merge', 'feature/' + eb(b), '--ff-only']],
  hotfix_branch: (b) => [['checkout', 'production'], ['checkout', '-b', 'hotfix/' + eb(b)]],
  patch_commit: (_b, c) => [['add', '.'], ['commit', '-m', 'fix: ' + ec(c)]],
  hotfix_merge: (b) => [['checkout', 'production'], ['merge', 'hotfix/' + eb(b), '--no-ff']],
  hotfix_push: () => [['push', 'origin', 'production']],
  tag_hotfix: (b) => [['checkout', 'tags/v1.4.2'], ['checkout', '-b', 'hotfix/' + eb(b)]],
  tag_merge_prod: (b, c) => [['checkout', 'production'], ['merge', 'hotfix/' + eb(b)], ['tag', '-a', 'v1.4.3', '-m', 'hotfix: ' + ec(c)]],
  hotfix_push_tags: () => [['push', 'origin', 'production', '--tags']],
  rebase_init: (b) => [['checkout', 'main'], ['pull', 'origin', 'main'], ['checkout', '-b', 'feature/' + eb(b)]],
  rebase_prep_track: (b) => [['fetch', 'origin'], ['checkout', '-b', 'feature/' + eb(b), 'origin/main']],
  rebase_commits: (_b, c) => [['add', '.'], ['commit', '-m', 'feat: ' + ec(c)]],
  rebase_fixup: () => [['add', '.'], ['commit', '--fixup', 'HEAD']],
  rebase_exec: (b) => [['checkout', 'feature/' + eb(b)], ['rebase', 'main']],
  rebase_interactive: () => [['rebase', '-i', 'main', '--autosquash']],
  rebase_push_lease: (b) => [['push', 'origin', 'feature/' + eb(b), '--force-with-lease']],
  rebase_push_force: (b) => [['push', 'origin', 'feature/' + eb(b), '-f']],
};

// ---------------------------------------------------------------------------
// 2. Golden command strings per merge/rebase variant (benign inputs).
// ---------------------------------------------------------------------------
const BENIGN_BRANCH = 'Auth_System';
const BENIGN_COMMIT = 'implement JWT verification';
const VARIANT_GOLDENS = {
  merge_reconcile: ['git checkout main', 'git merge feature/auth_system --no-ff'],
  ff_merge: ['git checkout main', 'git merge feature/auth_system --ff-only'],
  hotfix_merge: ['git checkout production', 'git merge hotfix/auth_system --no-ff'],
  tag_merge_prod: [
    'git checkout production',
    'git merge hotfix/auth_system',
    'git tag -a v1.4.3 -m "hotfix: implement JWT verification"',
  ],
  rebase_init: ['git checkout main', 'git pull origin main', 'git checkout -b feature/auth_system'],
  rebase_prep_track: ['git fetch origin', 'git checkout -b feature/auth_system origin/main'],
  rebase_commits: ['git add .', 'git commit -m "feat: implement JWT verification"'],
  rebase_fixup: ['git add .', 'git commit --fixup HEAD'],
  rebase_exec: ['git checkout feature/auth_system', 'git rebase main'],
  rebase_interactive: ['git rebase -i main --autosquash'],
  rebase_push_lease: ['git push origin feature/auth_system --force-with-lease'],
  rebase_push_force: ['git push origin feature/auth_system -f'],
};

for (const [value, expected] of Object.entries(VARIANT_GOLDENS)) {
  const { commands } = getOption(value);
  eq(
    replaceCommandPlaceholders(commands, BENIGN_BRANCH, BENIGN_COMMIT),
    expected,
    `${value} golden commands (benign input)`
  );
}

// Empty inputs hit the documented fallbacks; explicit goldens for the
// canonical fallback rendering of a merge and a rebase variant.
eq(
  replaceCommandPlaceholders(getOption('merge_reconcile').commands, '', ''),
  ['git checkout main', 'git merge feature/branch-name --no-ff'],
  'merge_reconcile fallback (empty branch -> branch-name)'
);
eq(
  replaceCommandPlaceholders(getOption('tag_merge_prod').commands, '  ', ''),
  ['git checkout production', 'git merge hotfix/branch-name', 'git tag -a v1.4.3 -m "hotfix: progress commit"'],
  'tag_merge_prod fallback (empty inputs -> branch-name / progress commit)'
);
eq(
  replaceCommandPlaceholders(getOption('rebase_commits').commands, '', '   '),
  ['git add .', 'git commit -m "feat: progress commit"'],
  'rebase_commits fallback (whitespace commit -> progress commit)'
);

// ---------------------------------------------------------------------------
// 3. Injection sweep over every merge/rebase variant: structural + argv +
//    live, plus the placeholder-completeness invariant for every render.
// ---------------------------------------------------------------------------
const assertRendered = (rendered, expectArgvList, label) => {
  assert(rendered.every((cmd) => !cmd.includes('{{'), `${label}: raw placeholder survived in ${JSON.stringify(rendered)}`));
  rendered.forEach((cmd, i) => {
    const { words, risks } = analyze(cmd);
    assert.deepEqual(risks, [], `${label}: risks ${JSON.stringify(risks)} in: ${cmd}`);
    assert.deepEqual(words, ['git', ...expectArgvList[i]], `${label}: golden argv mismatch in: ${cmd}`);
    runLive(cmd, expectArgvList[i]);
    passed += 3;
  });
};

for (const input of INJECTION_INPUTS) {
  for (const value of Object.keys(VARIANT_GOLDENS)) {
    const { commands } = getOption(value);
    const rendered = replaceCommandPlaceholders(commands, input, input);
    eq(rendered.length, MIRRORS[value](input, input).length, `${value}: command count`);
    assertRendered(rendered, MIRRORS[value](input, input), `${value} x ${JSON.stringify(input)}`);
  }
}

// ---------------------------------------------------------------------------
// 4. End-to-end scenario chains — one selection per step, full generated
//    sequences for the merge and rebase scenario families.
// ---------------------------------------------------------------------------
const CHAINS = [
  {
    name: 'feat flow: merge scenario',
    flow: 'feat',
    values: ['feat_branch', 'atomic_commits', 'merge_reconcile', 'standard_push'],
    golden: [
      'git checkout main',
      'git pull origin main',
      'git checkout -b feature/auth_system',
      'git add .',
      'git commit -m "feat: implement JWT verification"',
      'git checkout main',
      'git merge feature/auth_system --no-ff',
      'git push -u origin main',
    ],
  },
  {
    name: 'hotfix flow: merge scenario',
    flow: 'hotfix',
    values: ['hotfix_branch', 'patch_commit', 'hotfix_merge', 'hotfix_push'],
    golden: [
      'git checkout production',
      'git checkout -b hotfix/auth_system',
      'git add .',
      'git commit -m "fix: implement JWT verification"',
      'git checkout production',
      'git merge hotfix/auth_system --no-ff',
      'git push origin production',
    ],
  },
  {
    name: 'hotfix flow: tagged merge scenario',
    flow: 'hotfix',
    values: ['tag_hotfix', 'patch_commit', 'tag_merge_prod', 'hotfix_push_tags'],
    golden: [
      'git checkout tags/v1.4.2',
      'git checkout -b hotfix/auth_system',
      'git add .',
      'git commit -m "fix: implement JWT verification"',
      'git checkout production',
      'git merge hotfix/auth_system',
      'git tag -a v1.4.3 -m "hotfix: implement JWT verification"',
      'git push origin production --tags',
    ],
  },
  {
    name: 'rebase flow: linear rebase scenario',
    flow: 'rebase',
    values: ['rebase_init', 'rebase_commits', 'rebase_exec', 'rebase_push_lease'],
    golden: [
      'git checkout main',
      'git pull origin main',
      'git checkout -b feature/auth_system',
      'git add .',
      'git commit -m "feat: implement JWT verification"',
      'git checkout feature/auth_system',
      'git rebase main',
      'git push origin feature/auth_system --force-with-lease',
    ],
  },
  {
    name: 'rebase flow: interactive squash scenario',
    flow: 'rebase',
    values: ['rebase_prep_track', 'rebase_fixup', 'rebase_interactive', 'rebase_push_force'],
    golden: [
      'git fetch origin',
      'git checkout -b feature/auth_system origin/main',
      'git add .',
      'git commit --fixup HEAD',
      'git rebase -i main --autosquash',
      'git push origin feature/auth_system -f',
    ],
  },
];

for (const chain of CHAINS) {
  const steps = FLOW_PRESETS_DATA[chain.flow];
  assert.equal(chain.values.length, steps.length, `${chain.name}: one selection per step`);

  const chainCommands = [];
  chain.values.forEach((value, stepIdx) => {
    const opt = getOption(value);
    assert.equal(opt.flow, chain.flow, `${chain.name}: ${value} belongs to flow ${chain.flow}`);
    assert.equal(opt.stepIdx, stepIdx, `${chain.name}: ${value} sits at step ${stepIdx + 1}`);
    chainCommands.push(...opt.commands);
  });

  eq(
    replaceCommandPlaceholders(chainCommands, BENIGN_BRANCH, BENIGN_COMMIT),
    chain.golden,
    `${chain.name}: full golden sequence (benign input)`
  );

  for (const input of INJECTION_INPUTS) {
    const rendered = replaceCommandPlaceholders(chainCommands, input, input);
    const expectedArgv = chain.values.flatMap((value) => MIRRORS[value](input, input));
    eq(rendered.length, expectedArgv.length, `${chain.name}: command count for ${JSON.stringify(input)}`);
    assertRendered(rendered, expectedArgv, `${chain.name} x ${JSON.stringify(input)}`);
  }
}

rmSync(root, { recursive: true, force: true });
console.log(
  `merge/rebase scenario suite: PASS (${passed} assertions, ` +
  `${Object.keys(VARIANT_GOLDENS).length} variants, ${CHAINS.length} scenario chains, ` +
  `${INJECTION_INPUTS.length} injection inputs)`
);
