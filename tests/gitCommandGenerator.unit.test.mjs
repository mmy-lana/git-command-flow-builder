// Unit tests for the command template engine (BATCH-03 / QA-001):
// golden command strings + escaping semantics. Complements the injection
// regression suite (gitCommandGenerator.regression.test.mjs) with exact
// expected outputs for every public function of the module.
// Run with:  node tests/gitCommandGenerator.unit.test.mjs

import assert from 'node:assert/strict';

const { sanitizeIdentifier, escapeForDoubleQuoted, generateCustomGitCommands, replaceCommandPlaceholders } = await import(
  '../src/features/flow-builder/utils/gitCommandGenerator.ts'
);

let passed = 0;
const eq = (actual, expected, msg) => {
  assert.deepEqual(actual, expected, msg);
  passed += 1;
};

// ---------------------------------------------------------------------------
// 1. Golden command strings — generateCustomGitCommands
// ---------------------------------------------------------------------------
eq(
  generateCustomGitCommands('feat_branch', { branchName: 'Auth_System' }),
  ['git checkout main', 'git pull origin main', 'git checkout -b feature/auth_system'],
  'feat_branch golden (normalized branch)'
);
eq(
  generateCustomGitCommands('feat_branch', {}),
  ['git checkout main', 'git pull origin main', 'git checkout -b feature/feature-branch'],
  'feat_branch golden (empty input falls back to feature-branch)'
);
eq(
  generateCustomGitCommands('hotfix_branch', { branchName: 'login fix' }),
  ['git checkout production', 'git checkout -b hotfix/login-fix'],
  'hotfix_branch golden (spaces become hyphens)'
);
eq(
  generateCustomGitCommands('atomic_commits', { commitMsg: 'implement JWT verification' }),
  ['git add src/', 'git commit -m "implement JWT verification"'],
  'atomic_commits golden (benign message passes through byte-for-byte)'
);
eq(
  generateCustomGitCommands('atomic_commits', {}),
  ['git add src/', 'git commit -m "feat: progress commit"'],
  'atomic_commits golden (empty message falls back)'
);
eq(generateCustomGitCommands('nope', {}), [], 'unknown strategy yields no commands');

// ---------------------------------------------------------------------------
// 2. Golden command strings — replaceCommandPlaceholders on real templates
// ---------------------------------------------------------------------------
eq(
  replaceCommandPlaceholders(
    ['git checkout main', 'git pull origin main', 'git checkout -b feature/{{branch}}'],
    'Auth_System',
    'x'
  ),
  ['git checkout main', 'git pull origin main', 'git checkout -b feature/auth_system'],
  'branch placeholder golden (case + underscore normalization)'
);
eq(
  replaceCommandPlaceholders(['git commit -m "feat: {{commit}}"'], 'x', 'implement JWT verification'),
  ['git commit -m "feat: implement JWT verification"'],
  'commit placeholder golden (benign message byte-for-byte)'
);
eq(
  replaceCommandPlaceholders(['git checkout -b feature/{{branch}}'], '   ', ''),
  ['git checkout -b feature/branch-name'],
  'whitespace branch falls back to branch-name'
);
eq(
  replaceCommandPlaceholders(['git commit -m "feat: {{commit}}"'], 'x', ''),
  ['git commit -m "feat: progress commit"'],
  'empty commit falls back to progress commit'
);
eq(
  replaceCommandPlaceholders(['git commit -m "feat: {{commit}} on {{branch}}"'], 'my-feature', 'hello'),
  ['git commit -m "feat: hello on my-feature"'],
  'both placeholder kinds substituted in one line'
);
eq(
  replaceCommandPlaceholders(
    ['git checkout -b feature/{{branch}} && git push origin feature/{{branch}}'],
    'x',
    'c'
  ),
  ['git checkout -b feature/x && git push origin feature/x'],
  'repeated placeholder substituted globally'
);
eq(
  replaceCommandPlaceholders(['git checkout main'], 'b', 'c'),
  ['git checkout main'],
  'commands without placeholders pass through unchanged'
);
eq(
  replaceCommandPlaceholders(['git commit -m "{{commit}} {{branch}}"'], 'x', '{{branch}}'),
  ['git commit -m "{{branch}} x"'],
  'substitution is not recursive (values are never re-scanned)'
);
eq(
  replaceCommandPlaceholders(['git merge feature/{{branch}} --no-ff'], 'feat/x', 'c'),
  ['git merge feature/featx --no-ff'],
  'unsafe branch characters are stripped, not escaped'
);

// ---------------------------------------------------------------------------
// 3. Escaping — sanitizeIdentifier (identifier whitelist)
// ---------------------------------------------------------------------------
eq(sanitizeIdentifier('$(id); rm -rf /', 'FB'), 'id-rm--rf-', 'metacharacters stripped from identifier');
eq(sanitizeIdentifier('   ', 'FB'), 'FB', 'blank identifier falls back');
eq(sanitizeIdentifier('My Feature!', 'FB'), 'my-feature', 'lowercase + spaces-to-hyphens + ! stripped');
eq(sanitizeIdentifier('Auth_System', 'FB'), 'auth_system', 'underscores and case preserved shape');

// ---------------------------------------------------------------------------
// 4. Escaping — escapeForDoubleQuoted (free text inside "...")
// ---------------------------------------------------------------------------
eq(
  escapeForDoubleQuoted('implement JWT verification'),
  'implement JWT verification',
  'benign text passes through byte-for-byte'
);
eq(escapeForDoubleQuoted('  spaced  '), '  spaced  ', 'escaping does not trim');
eq(escapeForDoubleQuoted('say "hi"'), 'say \\"hi\\"', 'double quotes escaped');
eq(
  escapeForDoubleQuoted('cost $5 and `cmd`'),
  'cost \\$5 and \\`cmd\\`',
  'parameter and command expansion characters escaped'
);
eq(escapeForDoubleQuoted('a\\b'), 'a\\\\b', 'backslashes doubled');
eq(
  escapeForDoubleQuoted('"; rm -rf .; echo "'),
  '\\"; rm -rf .; echo \\"',
  'quote-breakout neutralized'
);
eq(
  escapeForDoubleQuoted('\\"'),
  '\\\\\\' + '"',
  'backslash + quote: both escaped, order preserved'
);
eq(escapeForDoubleQuoted('wow!'), 'wow"\'!\'"', 'history expansion rides out of the quoted region');
eq(escapeForDoubleQuoted("it's a ! test"), "it's a \"'!'\" test", 'apostrophes untouched, bang handled');
eq(escapeForDoubleQuoted('a\nb\tc'), 'a b c', 'control characters collapsed to spaces');
eq(escapeForDoubleQuoted('a\u0000b\u007fc'), 'a b c', 'NUL and DEL collapsed to spaces');

// ---------------------------------------------------------------------------
// 5. End-to-end inertness goldens (template + escaping combined)
// ---------------------------------------------------------------------------
eq(
  replaceCommandPlaceholders(['git commit -m "feat: {{commit}}"'], 'x', '"; rm -rf .; echo "'),
  ['git commit -m "feat: \\"; rm -rf .; echo \\""'],
  'quote-breakout commit stays one inert word'
);
eq(
  replaceCommandPlaceholders(['git commit -m "feat: {{commit}}"'], 'x', 'wow!'),
  ['git commit -m "feat: wow"\'!\'""'],
  'bang commit stays one inert word'
);
eq(
  replaceCommandPlaceholders(['git commit -m "feat: {{commit}}"'], 'x', 'say "hi" $HOME'),
  ['git commit -m "feat: say \\"hi\\" \\$HOME"'],
  'quotes and expansion escaped inside one command'
);
eq(
  replaceCommandPlaceholders(['git commit -m "feat: {{commit}}"'], 'x', 'cost $5 and `cmd`'),
  ['git commit -m "feat: cost \\$5 and \\`cmd\\`"'],
  'expansion commit stays one inert word'
);
eq(
  replaceCommandPlaceholders(['git commit -m "feat: {{commit}}"'], 'x', 'a\\b'),
  ['git commit -m "feat: a\\\\b"'],
  'backslash commit stays one inert word'
);
eq(
  replaceCommandPlaceholders(['git checkout -b feature/{{branch}}'], '$(id); rm -rf /', 'c'),
  ['git checkout -b feature/id-rm--rf-'],
  'injection branch becomes an inert identifier'
);
eq(
  replaceCommandPlaceholders(['git commit -m "feat: {{commit}}"'], 'x', 'a\nb\tc'),
  ['git commit -m "feat: a b c"'],
  'control characters in commit collapsed'
);
eq(
  generateCustomGitCommands('atomic_commits', { commitMsg: '"; rm -rf .; echo "' }),
  ['git add src/', 'git commit -m "\\"; rm -rf .; echo \\""'],
  'generator escapes injected commit messages'
);

console.log(`gitCommandGenerator unit suite: PASS (${passed} assertions)`);
