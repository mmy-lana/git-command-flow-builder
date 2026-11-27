import React from 'react';
import { GitCommit, GitBranch, GitMerge } from 'lucide-react';

export interface VisualState {
  currentBranch: string;
  commits: Array<{ id: string; msg: string; branch: string; isNew?: boolean }>;
  isMerged: boolean;
  mergeTarget?: string;
}

interface VisualGitGraphProps {
  state: VisualState;
}

export const VisualGitGraph: React.FC<VisualGitGraphProps> = ({ state }) => {
  const uniqueBranches = Array.from(new Set(state.commits.map((c) => c.branch)));
  if (state.isMerged && state.mergeTarget && !uniqueBranches.includes(state.mergeTarget)) {
    uniqueBranches.push(state.mergeTarget);
  }

  return (
    <div className="flex flex-col h-full bg-slate-950 rounded-xl border border-slate-800 p-6 font-mono text-xs text-slate-300 relative overflow-hidden">
      <div className="absolute top-3 right-4 flex items-center gap-2 text-slate-400 font-sans mb-4">
        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
        Live Repository Visualizer
      </div>

      <div className="flex gap-6 mt-2 mb-6 pb-4 border-b border-slate-800/60">
        {uniqueBranches.map((branch) => (
          <div
            key={branch}
            className={`flex items-center gap-1.5 px-2 py-1 rounded-md border ${
              state.currentBranch === branch
                ? 'bg-emerald-950/30 border-emerald-600/50 text-emerald-400'
                : 'bg-slate-900/50 border-slate-800 text-slate-400'
            }`}
          >
            <GitBranch className="w-3.5 h-3.5" />
            <span>{branch}</span>
            {state.currentBranch === branch && (
              <span className="text-[10px] bg-emerald-700 text-white font-sans px-1 py-0.2 rounded font-semibold uppercase">HEAD</span>
            )}
          </div>
        ))}
      </div>

      <div className="flex-1 flex flex-col justify-end space-y-4 min-h-[160px]">
        {state.commits.map((commit, index) => {
          const isMainBranch = commit.branch === 'main' || commit.branch === 'master';
          return (
            <div
              key={commit.id}
              className={`flex items-center gap-4 transition-all duration-300 ${
                commit.isNew ? 'animate-bounce' : ''
              }`}
            >
              <div className="w-16 text-slate-400 font-semibold">{commit.id}</div>
              <div className="relative flex items-center justify-center">
                {index < state.commits.length - 1 && (
                  <div className="absolute top-5 bottom-[-24px] w-0.5 bg-slate-700" />
                )}
                <div
                  className={`w-5 h-5 rounded-full flex items-center justify-center z-10 ${
                    isMainBranch
                      ? 'bg-blue-600 border-2 border-blue-400'
                      : 'bg-emerald-600 border-2 border-emerald-400'
                  }`}
                >
                  <GitCommit className="w-3 h-3 text-white" />
                </div>
              </div>
              <div className="flex-1 bg-slate-900/80 hover:bg-slate-900 border border-slate-800 rounded-lg p-2 flex justify-between items-center">
                <span>{commit.msg}</span>
                <span className="text-[10px] text-slate-400 bg-slate-950 px-2 py-0.5 rounded border border-slate-800/80">
                  {commit.branch}
                </span>
              </div>
            </div>
          );
        })}

        {state.isMerged && (
          <div className="flex items-center gap-4 transition-all duration-300 animate-pulse">
            <div className="w-16 text-purple-400 font-semibold">Merge</div>
            <div className="relative flex items-center justify-center">
              <div className="w-5 h-5 rounded-full bg-purple-600 border-2 border-purple-400 flex items-center justify-center z-10">
                <GitMerge className="w-3 h-3 text-white" />
              </div>
            </div>
            <div className="flex-1 bg-purple-950/30 border border-purple-800/50 rounded-lg p-2">
              Merge branch <span className="font-bold text-purple-300">{state.currentBranch}</span> into {state.mergeTarget}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};