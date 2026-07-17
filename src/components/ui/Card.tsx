import React from 'react';
import { cn } from '../../utils/cn';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

export const Card: React.FC<CardProps> = ({ children, className, ...props }) => {
  return (
    <div
      className={cn(
        'bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl shadow-slate-950/40',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};