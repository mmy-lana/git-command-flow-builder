export interface GenerationOptions {
  branchName?: string;
  commitMsg?: string;
  squashCount?: number;
}

export function generateCustomGitCommands(strategy: string, options: GenerationOptions): string[] {
  const branch = options.branchName?.trim().toLowerCase().replace(/\s+/g, '-') || 'feature-branch';
  const message = options.commitMsg || 'feat: progress commit';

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