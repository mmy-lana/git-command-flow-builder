// Regression suite for the command template engine (CONTENT-001):
// every interpolated value must be inert when the generated command is
// pasted into a shell. Run with:  node tests/gitCommandGenerator.regression.test.mjs
//
// Part A: structural — a minimal shell tokenizer proves each generated
//         line is a single command with no unquoted operators, no
//         expansions, and the exact expected argv (golden outputs).
// Part B: live — each generated command runs under `bash -c` with a stub
//         `git` on PATH; argv and side effects are asserted (self-cleaned).

import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, rmSync, appendFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const { replaceCommandPlaceholders, generateCustomGitCommands } = await import(
  '../src/features/flow-builder/utils/gitCommandGenerator.ts'
);

// ---------------------------------------------------------------------------
// 10 crafted injection inputs (the review's suite + newline, history
// expansion, and quote-breakout variants).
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

// Independent mirrors of the intended (documented) output semantics.
const eb = (v) => v.trim().toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9._-]/g, '') || 'branch-name';
const ec = (v) => (v.trim() || 'progress commit').replace(/[\u0000-\u001f\u007f]/g, ' ');
const ebg = (v) => v.trim().toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9._-]/g, '') || 'feature-branch';
const ecg = (v) => (v ? v.replace(/[\u0000-\u001f\u007f]/g, ' ') : 'feat: progress commit');

// Real template shapes from flowPresets.ts, with golden argv builders.
const TEMPLATES = [
  { tpl: 'git checkout main', argv: () => ['checkout', 'main'] },
  { tpl: 'git pull origin main', argv: () => ['pull', 'origin', 'main'] },
  { tpl: 'git checkout -b feature/{{branch}}', argv: (v) => ['checkout', '-b', 'feature/' + eb(v)] },
  { tpl: 'git checkout --orphan feature/{{branch}}', argv: (v) => ['checkout', '--orphan', 'feature/' + eb(v)] },
  { tpl: 'git merge feature/{{branch}} --no-ff', argv: (v) => ['merge', 'feature/' + eb(v), '--no-ff'] },
  { tpl: 'git push origin feature/{{branch}} --force-with-lease', argv: (v) => ['push', 'origin', 'feature/' + eb(v), '--force-with-lease'] },
  { tpl: 'git commit -m "feat: bundle all modifications for {{branch}}"', argv: (v) => ['commit', '-m', 'feat: bundle all modifications for ' + eb(v)] },
  { tpl: 'git commit -m "feat: {{commit}}"', argv: (v) => ['commit', '-m', 'feat: ' + ec(v)] },
  { tpl: 'git commit -m "fix: {{commit}}"', argv: (v) => ['commit', '-m', 'fix: ' + ec(v)] },
  { tpl: 'git tag -a v1.4.3 -m "hotfix: {{commit}}"', argv: (v) => ['tag', '-a', 'v1.4.3', '-m', 'hotfix: ' + ec(v)] },
];

const GEN_STRATEGIES = [
  { strategy: 'feat_branch', argv: (v) => [['checkout', 'main'], ['pull', 'origin', 'main'], ['checkout', '-b', 'feature/' + ebg(v)]] },
  { strategy: 'hotfix_branch', argv: (v) => [['checkout', 'production'], ['checkout', '-b', 'hotfix/' + ebg(v)]] },
  { strategy: 'atomic_commits', argv: (v) => [['add', 'src/'], ['commit', '-m', ecg(v)]] },
];

// ---------------------------------------------------------------------------
// Part A: minimal shell tokenizer. Returns decoded words plus any
// injection risk found (operators outside quotes, expansions, unescaped
// history-expansion bangs, unterminated quotes).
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
// Part B: live shell harness — stub `git` records argv; workdir is a temp
// dir so any injected `touch pwned-by-injection` would land there.
// ---------------------------------------------------------------------------
const root = mkdtempSync(join(tmpdir(), 'gcf-regression-'));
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

// --- golden outputs: benign input stays byte-for-byte clean ---
{
  const out = replaceCommandPlaceholders(
    ['git checkout main', 'git pull origin main', 'git checkout -b feature/{{branch}}'],
    'Auth_System',
    'implement JWT verification'
  );
  assert.deepEqual(out, [
    'git checkout main',
    'git pull origin main',
    'git checkout -b feature/auth_system',
  ]);
  assert.deepEqual(
    replaceCommandPlaceholders(['git commit -m "feat: {{commit}}"'], 'x', 'implement JWT verification'),
    ['git commit -m "feat: implement JWT verification"']
  );
  assert.deepEqual(
    replaceCommandPlaceholders(['git checkout -b feature/{{branch}}'], '  ', ''),
    ['git checkout -b feature/branch-name']
  );
  passed += 3;
}

// --- 10-input injection suite: structural + live ---
for (const input of INJECTION_INPUTS) {
  for (const { tpl, argv } of TEMPLATES) {
    const [cmd] = replaceCommandPlaceholders([tpl], input, input);
    const { words, risks } = analyze(cmd);
    assert.deepEqual(risks, [], `risks ${JSON.stringify(risks)} in: ${cmd}`);
    assert.deepEqual(words, ['git', ...argv(input)], `golden argv mismatch in: ${cmd}`);
    runLive(cmd, argv(input));
    passed += 3;
  }
  for (const { strategy, argv } of GEN_STRATEGIES) {
    const cmds = generateCustomGitCommands(strategy, { branchName: input, commitMsg: input });
    const expected = argv(input);
    assert.equal(cmds.length, expected.length, `command count for ${strategy}`);
    cmds.forEach((cmd, i) => {
      const { words, risks } = analyze(cmd);
      assert.deepEqual(risks, [], `risks ${JSON.stringify(risks)} in: ${cmd}`);
      assert.deepEqual(words, ['git', ...expected[i]], `golden argv mismatch in: ${cmd}`);
      runLive(cmd, expected[i]);
      passed += 3;
    });
  }
}

rmSync(root, { recursive: true, force: true });
console.log(`gitCommandGenerator regression suite: PASS (${passed} assertions, ${INJECTION_INPUTS.length} injection inputs)`);
