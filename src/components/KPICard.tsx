import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import type { LucideIcon } from 'lucide-react';

interface KPICardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  description?: string;
  variant?: 'default' | 'success' | 'warning' | 'danger';
}

const iconVariants = {
  default: 'text-primary',
  success: 'text-primary',
  warning: 'text-warning',
  danger: 'text-destructive',
};

export function KPICard({ title, value, icon: Icon, description, variant = 'default' }: KPICardProps) {
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">{title}</p>
            <p className="text-3xl font-extrabold mt-1">{value}</p>
            {description && <p className="text-xs text-muted-foreground mt-1">{description}</p>}
          </div>
          <Icon className={cn('h-10 w-10 opacity-80', iconVariants[variant])} />
        </div>
      </CardContent>
    </Card>
  );
}
