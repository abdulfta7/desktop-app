import * as React from 'react';
import { cn } from '@/lib/utils';

type BadgeVariant = 'success' | 'danger' | 'warning' | 'info' | 'neutral' | 'primary' | 'purple' | 'orange';

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  dot?: boolean;
}

const variantClasses: Record<BadgeVariant, string> = {
  success: 'bg-emerald-50 text-emerald-700 border-emerald-200/70',
  danger:  'bg-rose-50    text-rose-700    border-rose-200/70',
  warning: 'bg-amber-50   text-amber-700   border-amber-200/70',
  info:    'bg-sky-50     text-sky-700     border-sky-200/70',
  neutral: 'bg-slate-100  text-slate-600   border-slate-200/70',
  primary: 'bg-blue-50    text-blue-700    border-blue-200/70',
  purple:  'bg-violet-50  text-violet-700  border-violet-200/70',
  orange:  'bg-orange-50  text-orange-700  border-orange-200/70',
};

const dotClasses: Record<BadgeVariant, string> = {
  success: 'bg-emerald-500',
  danger:  'bg-rose-500',
  warning: 'bg-amber-500',
  info:    'bg-sky-500',
  neutral: 'bg-slate-400',
  primary: 'bg-blue-500',
  purple:  'bg-violet-500',
  orange:  'bg-orange-500',
};

export function Badge({ variant = 'neutral', dot = false, className, children, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border',
        variantClasses[variant],
        className
      )}
      {...props}
    >
      {dot && <span className={cn('w-1.5 h-1.5 rounded-full shrink-0', dotClasses[variant])} />}
      {children}
    </span>
  );
}
