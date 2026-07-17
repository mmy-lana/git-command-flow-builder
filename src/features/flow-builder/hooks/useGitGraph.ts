import { useMemo } from 'react';
import type { VisualState } from '../components/VisualGitGraph';

interface Commit {
  id: string;
  msg: string;
  branch: string;
  isNew?: boolean;
}

interface GitOption {
  visualUpdate: VisualState;
}

export function useGitGraph(
  _currentStepIdx: number,
  currentOption: GitOption | undefined,
  customBranch: string,
  customCommit: string
): VisualState {
  return useMemo(() => {
    const defaultVisual = currentOption?.visualUpdate;
    if (!defaultVisual) {
      return { currentBranch: 'main', commits: [], isMerged: false };
    }

    const updatedCommits = defaultVisual.commits.map((c: Commit) => {
      let branch = c.branch;
      if (branch.startsWith('feature/')) branch = `feature/${customBranch}`;
      if (branch.startsWith('hotfix/')) branch = `hotfix/${customBranch}`;

      let msg = c.msg;
      if (msg.includes('verification')) msg = `feat: ${customCommit}`;

      return { ...c, branch, msg };
    });

    let activeBranch = defaultVisual.currentBranch;
    if (activeBranch.startsWith('feature/')) activeBranch = `feature/${customBranch}`;
    if (activeBranch.startsWith('hotfix/')) activeBranch = `hotfix/${customBranch}`;

    return {
      ...defaultVisual,
      currentBranch: activeBranch,
      commits: updatedCommits,
    };
  }, [currentOption, customBranch, customCommit]);
}