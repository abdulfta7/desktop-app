import * as React from 'react';
import { cn } from '@/lib/utils';

interface PageHeaderProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  iconBg?: string;
  actions?: React.ReactNode;
  className?: string;
}

export function PageHeader({ title, description, icon, iconBg = 'bg-blue-100', actions, className }: PageHeaderProps) {
  return (
    <div className={cn(
      'flex flex-wrap items-center justify-between gap-4 bg-white rounded-2xl px-6 py-4 border border-slate-100 shadow-xs',
      className
    )}>
      <div className="flex items-center gap-4 min-w-0">
        {icon && (
          <div className={cn('flex items-center justify-center w-11 h-11 rounded-xl shrink-0', iconBg)}>
            {icon}
          </div>
        )}
        <div className="min-w-0">
          <h1 className="text-lg font-bold text-slate-800 leading-tight">{title}</h1>
          {description && <p className="text-sm text-slate-500 mt-0.5 leading-tight">{description}</p>}
        </div>
      </div>
      {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}
