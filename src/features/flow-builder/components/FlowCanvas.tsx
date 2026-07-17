import React from 'react';
import { VisualGitGraph, type VisualState } from './VisualGitGraph';

interface FlowCanvasProps {
  visualState: VisualState;
}

export const FlowCanvas: React.FC<FlowCanvasProps> = ({ visualState }) => {
  return (
    <div className="sticky top-24 space-y-4">
      <VisualGitGraph state={visualState} />
      <div className="text-center">
        <span className="text-[10px] text-slate-500 uppercase font-mono">
          Current State Branch: <code className="text-emerald-400">{visualState.currentBranch}</code>
        </span>
      </div>
    </div>
  );
};