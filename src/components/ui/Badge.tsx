import React from 'react';
import { cn } from '../../utils/cn';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'success' | 'info' | 'warning' | 'default';
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'default',
  className,
}) => {
  const variants = {
    success: 'bg-emerald-950/40 text-emerald-400 border-emerald-800/60',
    info: 'bg-sky-950/40 text-sky-400 border-sky-800/60',
    warning: 'bg-amber-950/40 text-amber-400 border-amber-800/60',
    default: 'bg-slate-800/40 text-slate-400 border-slate-700/60',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center text-xs font-semibold px-2.5 py-0.5 rounded-full border',
        variants[variant],
        className
      )}
    >
      {children}
    </span>
  );
};