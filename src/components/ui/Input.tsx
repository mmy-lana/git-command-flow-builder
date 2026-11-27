import React from 'react';
import { cn } from '../../utils/cn';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const Input: React.FC<InputProps> = ({ label, error, className, id, ...props }) => {
  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label htmlFor={id} className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">
          {label}
        </label>
      )}
      <input
        id={id}
        className={cn(
          'w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus:border-emerald-500 transition-colors disabled:opacity-50',
          error && 'border-rose-500 focus-visible:ring-rose-500 focus:border-rose-500',
          className
        )}
        {...props}
      />
      {error && <span className="text-[11px] text-rose-500 font-medium">{error}</span>}
    </div>
  );
};