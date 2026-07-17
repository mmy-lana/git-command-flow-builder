import { useMemo } from 'react';
import type { VisualState } from '../components/VisualGitGraph';

export function useGitGraph(currentStepIdx: number, currentOption: any, customBranch: string, customCommit: string): VisualState {
  return useMemo(() => {
    const defaultVisual = currentOption?.visualUpdate;
    if (!defaultVisual) {
      return { currentBranch: 'main', commits: [], isMerged: false };
    }

    // Adapt visualization on-the-fly depending on user configured strings
    const updatedCommits = defaultVisual.commits.map((c: any) => {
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
  }, [currentStepIdx, currentOption, customBranch, customCommit]);
}