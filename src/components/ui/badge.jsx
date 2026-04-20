import React from 'react';
import { cn } from '../../lib/utils';

export function Badge({ className, variant = 'default', children, ...props }) {
  const variants = {
    default:  'bg-[--color-elevated] text-[--color-text-secondary] border-[--color-border]',
    accent:   'bg-[--color-accent-muted] text-[--color-accent-text] border-[--color-accent-soft]',
    success:  'bg-[--color-success-muted] text-[--color-success-text] border-[--color-success]/20',
    warning:  'bg-[--color-warning-muted] text-[--color-warning-text] border-[--color-warning]/20',
    danger:   'bg-[--color-danger-muted] text-[--color-danger-text] border-[--color-danger]/20',
    purple:   'bg-[--color-purple-muted] text-[--color-purple-text] border-[--color-purple]/20',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center border text-[11px] font-semibold font-mono leading-none px-2 py-0.5 rounded-full',
        variants[variant],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}
