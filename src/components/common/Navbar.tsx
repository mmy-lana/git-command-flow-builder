import React from 'react';
import { Layers, RefreshCw } from 'lucide-react';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

interface NavbarProps {
  onReset: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onReset }) => {
  return (
    <header className="border-b border-slate-800 bg-slate-900/60 backdrop-blur-md px-6 py-4 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-emerald-600 flex items-center justify-center shadow-lg shadow-emerald-950/40">
            <Layers className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight">Git Command Flow Builder</h1>
            <p className="text-xs text-slate-400">Interactive step-by-step repository workflow visualizer</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant="success">Stable 2026 Sandbox</Badge>
          <Button variant="secondary" size="sm" onClick={onReset} className="text-slate-300">
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reset Wizard</span>
          </Button>
        </div>
      </div>
    </header>
  );
};