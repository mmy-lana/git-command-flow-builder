import React from 'react';
import { ShieldCheck, Workflow, GitMerge, FileCode } from 'lucide-react';

interface Preset {
  id: string;
  name: string;
  icon: React.ElementType;
  desc: string;
}

interface SidebarProps {
  activePresetId: string;
  onSelectPreset: (id: string) => void;
  disabled?: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({ activePresetId, onSelectPreset, disabled = false }) => {
  const presets: Preset[] = [
    { id: 'feat', name: 'Feature Branching', icon: Workflow, desc: 'Isolate experimental code securely.' },
    { id: 'hotfix', name: 'Hotfix Pipeline', icon: ShieldCheck, desc: 'Rapid patch management for production.' },
    { id: 'rebase', name: 'Linear Rebase Flow', icon: GitMerge, desc: 'Keep a clean history without merge commits.' }
  ];

  return (
    <aside className="space-y-6">
      <div className="space-y-2">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">Workflow Templates</h2>
        <p className="text-xs text-slate-400">
          {disabled ? 'Reset progress to change templates.' : 'Select standard blueprints to scaffold your flow steps.'}
        </p>
      </div>

      <div className="space-y-3">
        {presets.map((preset) => {
          const Icon = preset.icon;
          const isActive = activePresetId === preset.id;
          return (
            <button
              key={preset.id}
              disabled={disabled}
              onClick={() => !disabled && onSelectPreset(preset.id)}
              className={`w-full text-left p-4 rounded-xl border transition-all flex gap-3 items-start ${
                isActive
                  ? 'bg-slate-900 border-emerald-500/50 shadow-md shadow-emerald-950/10'
                  : 'bg-slate-900/40 border-slate-800 hover:border-slate-700 hover:bg-slate-900/60'
              } ${disabled ? 'opacity-40 cursor-not-allowed hover:border-slate-800 hover:bg-slate-900/40' : ''}`}
            >
              <div className={`p-2 rounded-lg ${isActive ? 'bg-emerald-600/20 text-emerald-400' : 'bg-slate-800 text-slate-400'}`}>
                <Icon className="w-4 h-4" />
              </div>
              <div>
                <span className={`block font-semibold text-sm ${isActive ? 'text-white' : 'text-slate-300'}`}>
                  {preset.name}
                </span>
                <span className="block text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                  {preset.desc}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      <div className="p-4 bg-slate-900/40 border border-slate-800 rounded-xl space-y-2">
        <div className="flex items-center gap-2 text-slate-300 text-xs font-semibold">
          <FileCode className="w-4 h-4 text-emerald-500" />
          Best Practices
        </div>
        <p className="text-[11px] text-slate-400 leading-relaxed">
          Always run <code className="text-slate-400">git status</code> and check for uncommitted file blocks before switching active tracks.
        </p>
      </div>
    </aside>
  );
};