import React from 'react';

interface Option {
  label: string;
  value: string;
  explanation: string;
}

interface CommandPanelProps {
  options: Option[];
  selectedValue: string;
  onSelect: (value: string) => void;
}

export const CommandPanel: React.FC<CommandPanelProps> = ({ options, selectedValue, onSelect }) => {
  return (
    <div className="space-y-3">
      <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Choose action strategy:</span>
      <div className="grid grid-cols-1 gap-3">
        {options.map((opt) => (
          <button
            key={opt.value}
            onClick={() => onSelect(opt.value)}
            className={`text-left p-4 rounded-xl border transition-all ${
              selectedValue === opt.value
                ? 'bg-slate-800/80 border-emerald-500/80 shadow-md'
                : 'bg-slate-900/40 border-slate-800 hover:border-slate-700 hover:bg-slate-900/60'
            }`}
          >
            <div className="flex justify-between items-center mb-1">
              <span className="font-semibold text-slate-200 text-sm">{opt.label}</span>
              {selectedValue === opt.value && (
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              )}
            </div>
            <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
              {opt.explanation}
            </p>
          </button>
        ))}
      </div>
    </div>
  );
};