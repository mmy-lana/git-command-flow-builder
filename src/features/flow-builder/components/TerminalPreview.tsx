import React, { useState } from 'react';
import { Terminal, Copy, Check } from 'lucide-react';
import { Button } from '../../../components/ui/Button';

interface TerminalPreviewProps {
  commands: string[];
  explanation: string;
}

export const TerminalPreview: React.FC<TerminalPreviewProps> = ({
  commands,
  explanation,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(commands.join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy', err);
    }
  };

  return (
    <div className="flex flex-col bg-slate-950 rounded-xl border border-slate-800 overflow-hidden shadow-2xl">
      <div className="flex items-center justify-between px-4 py-3 bg-slate-900/80 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <Terminal className="w-4 h-4 text-emerald-400" />
          <span className="font-mono text-xs text-slate-300 font-semibold">Command Console</span>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={handleCopy}
          className="h-7 text-xs border-slate-800 bg-slate-950 text-slate-400 hover:text-white"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span>Copied!</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span>Copy Commands</span>
            </>
          )}
        </Button>
      </div>

      <div className="p-4 font-mono text-sm space-y-2 select-all overflow-x-auto min-h-[100px]">
        {commands.map((cmd, idx) => (
          <div key={idx} className="flex gap-2 text-emerald-400 items-start">
            <span className="text-slate-400 select-none">$</span>
            <span className="whitespace-pre">{cmd}</span>
          </div>
        ))}
      </div>

      <div className="bg-slate-900/40 p-4 border-t border-slate-800/60">
        <p className="text-xs text-slate-400 leading-relaxed font-sans">
          <strong className="text-slate-200">Execution Breakdown:</strong> {explanation}
        </p>
      </div>
    </div>
  );
};