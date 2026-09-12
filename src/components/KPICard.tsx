import { cn } from '@/lib/utils';
import type { LucideIcon } from 'lucide-react';

interface KPICardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  description?: string;
  variant?: 'default' | 'success' | 'warning' | 'danger';
  onClick?: () => void;
}

const variants = {
  default: {
    bar: 'bg-violet-500',
    icon: 'text-violet-500',
    badge: 'bg-violet-50 text-violet-800 dark:bg-violet-950 dark:text-violet-200',
  },
  success: {
    bar: 'bg-emerald-500',
    icon: 'text-emerald-600',
    badge: 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200',
  },
  warning: {
    bar: 'bg-amber-400',
    icon: 'text-amber-600',
    badge: 'bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-200',
  },
  danger: {
    bar: 'bg-red-500',
    icon: 'text-red-500',
    badge: 'bg-red-50 text-red-800 dark:bg-red-950 dark:text-red-200',
  },
};

export function KPICard({ title, value, icon: Icon, description, variant = 'default', onClick }: KPICardProps) {
  const v = variants[variant];
  const isMoney = typeof value === 'string' && value.startsWith('$');

  return (
    <div
      onClick={onClick}
      className={cn(
        'group relative flex flex-col gap-2.5 overflow-hidden rounded-xl border border-border/50 bg-card p-3.5 shadow-soft-sm transition-all duration-300 ease-smooth',
        onClick && 'cursor-pointer hover:-translate-y-1 hover:border-border/80 hover:shadow-soft-lg'
      )}
    >
      {/* barra de color superior */}
      <div className={cn('absolute inset-x-0 top-0 h-[3px] rounded-t-xl transition-all duration-300 group-hover:h-[5px]', v.bar)} />

      <div className="flex items-start justify-between gap-2 pt-0.5">
        <p className="text-[11px] leading-tight text-muted-foreground">{title}</p>
        <Icon className={cn('h-4 w-4 flex-shrink-0 mt-0.5', v.icon)} />
      </div>

      <p className={cn(
        'font-medium leading-none tracking-tight truncate',
        isMoney ? 'text-[clamp(12px,1.5vw,17px)]' : 'text-[clamp(16px,2vw,22px)]'
      )}>
        {value}
      </p>

      {description && (
        <span className={cn('inline-flex w-fit items-center gap-1 rounded-full px-2 py-0.5 text-[10px]', v.badge)}>
          {description}
        </span>
      )}
    </div>
  );
}