export interface GenerationOptions {
  branchName?: string;
  commitMsg?: string;
  squashCount?: number;
}

/**
 * Whitelist sanitizer for identifier-like interpolation (branch names).
 * Keeps only `[a-z0-9._-]` (space -> hyphen is presentation only), so the
 * result cannot introduce shell metacharacters in bare OR quoted positions.
 * CONTENT-001: `$( )`, backticks, `;`, `|`, quotes, newlines are all stripped.
 */
export function sanitizeIdentifier(value: string, fallback: string): string {
  const cleaned = value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9._-]/g, '');
  return cleaned || fallback;
}

/**
 * Collapse control characters (NUL..US, DEL) to spaces so a multi-line
 * paste can never smuggle in raw separators. Computed by code point to
 * keep control characters out of regex literals (eslint no-control-regex).
 */
function normalizeControlChars(value: string): string {
  let out = '';
  for (const ch of value) {
    const code = ch.codePointAt(0) ?? 0;
    out += code < 0x20 || code === 0x7f ? ' ' : ch;
  }
  return out;
}

/**
 * Shell-escape free text (commit messages) for a DOUBLE-QUOTED template
 * region. The returned fragment MUST be inserted inside `"..."` (that is
 * where every `{{commit}}` placeholder lives). It neutralizes quote
 * breakout (`"`), parameter/command expansion (`$`, backticks), backslash
 * escapes, and interactive history expansion (`!`), while benign text
 * passes through byte-for-byte. CONTENT-001.
 */
export function escapeForDoubleQuoted(value: string): string {
  return normalizeControlChars(value)
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\$/g, '\\$')
    .replace(/`/g, '\\`')
    // History expansion is not neutralized by backslashes inside double
    // quotes (bash/zsh). Ride out of the quoted region to deliver a
    // literal '!': `"'!'"` concatenates to the same single word.
    .replace(/!/g, `"'!'"`);
}

export function generateCustomGitCommands(strategy: string, options: GenerationOptions): string[] {
  const branch = sanitizeIdentifier(options.branchName || '', 'feature-branch');
  const message = escapeForDoubleQuoted(options.commitMsg || 'feat: progress commit');

  switch (strategy) {
    case 'feat_branch':
      return [
        `git checkout main`,
        `git pull origin main`,
        `git checkout -b feature/${branch}`
      ];
    case 'hotfix_branch':
      return [
        `git checkout production`,
        `git checkout -b hotfix/${branch}`
      ];
    case 'atomic_commits':
      return [
        `git add src/`,
        `git commit -m "${message}"`
      ];
    default:
      return [];
  }
}

export function replaceCommandPlaceholders(
  commands: string[],
  branch: string,
  commit: string
): string[] {
  const safeBranch = sanitizeIdentifier(branch, 'branch-name');
  const safeCommit = escapeForDoubleQuoted(commit.trim() || 'progress commit');

  // Function replacement: literal substitution, so `$` patterns in the
  // escaped values can never be re-interpreted by String.replace.
  return commands.map(cmd =>
    cmd
      .replace(/{{branch}}/g, () => safeBranch)
      .replace(/{{commit}}/g, () => safeCommit)
  );
}
