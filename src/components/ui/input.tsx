import * as React from 'react';
import { cn } from '@/lib/utils';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  icon?: React.ReactNode;
  iconPosition?: 'right' | 'left';
  error?: string;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, icon, iconPosition = 'right', error, ...props }, ref) => {
    if (icon) {
      return (
        <div className="relative w-full">
          <div className={cn(
            'absolute top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none',
            iconPosition === 'right' ? 'right-3' : 'left-3'
          )}>
            {icon}
          </div>
          <input
            type={type}
            ref={ref}
            className={cn(
              'flex h-9 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400',
              'transition-all duration-150',
              'focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15',
              'hover:border-slate-300',
              'disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-slate-50',
              error && 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15',
              iconPosition === 'right' ? 'pr-9' : 'pl-9',
              className
            )}
            {...props}
          />
          {error && <p className="mt-1 text-xs text-rose-500">{error}</p>}
        </div>
      );
    }

    return (
      <div className="w-full">
        <input
          type={type}
          ref={ref}
          className={cn(
            'flex h-9 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400',
            'transition-all duration-150',
            'focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15',
            'hover:border-slate-300',
            'disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-slate-50',
            error && 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15',
            className
          )}
          {...props}
        />
        {error && <p className="mt-1 text-xs text-rose-500">{error}</p>}
      </div>
    );
  }
);
Input.displayName = 'Input';

export { Input };
