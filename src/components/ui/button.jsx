import React from 'react';
import { cn } from '../../lib/utils';

export const Button = React.forwardRef(({
  className,
  variant = 'default',
  size = 'default',
  children,
  ...props
}, ref) => {
  const base = 'inline-flex items-center justify-center font-medium transition-all duration-150 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-40 select-none';

  const variants = {
    default:   'bg-[--color-accent] text-white hover:bg-[--color-accent-hover] shadow-sm',
    secondary: 'bg-[--color-overlay] text-[--color-text-primary] border border-[--color-border] hover:bg-[--color-elevated] hover:border-[--color-border-strong]',
    ghost:     'bg-transparent text-[--color-text-secondary] hover:bg-[--color-overlay] hover:text-[--color-text-primary]',
    danger:    'bg-[--color-danger-muted] text-[--color-danger-text] border border-[--color-danger]/20 hover:bg-[--color-danger]/20',
    success:   'bg-[--color-success-muted] text-[--color-success-text] border border-[--color-success]/20 hover:bg-[--color-success]/20',
  };

  const sizes = {
    sm:   'h-7 px-3 text-xs rounded-[--radius-sm]',
    default: 'h-8 px-4 text-sm rounded-[--radius]',
    lg:   'h-10 px-6 text-sm rounded-[--radius-md]',
    icon: 'h-8 w-8 rounded-[--radius]',
    'icon-sm': 'h-7 w-7 rounded-[--radius-sm]',
  };

  return (
    <button
      ref={ref}
      className={cn(base, variants[variant], sizes[size], className)}
      {...props}
    />
  );
});
Button.displayName = 'Button';
