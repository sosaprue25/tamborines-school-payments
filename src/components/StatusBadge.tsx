import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

const statusConfig: Record<string, { label: string; className: string }> = {
  pago_guardado: { label: 'Guardado', className: 'bg-muted text-muted-foreground' },
  procesando_pago: { label: 'Procesando', className: 'bg-warning text-warning-foreground' },
  pago_revisado: { label: 'Aprobado', className: 'bg-primary text-primary-foreground' },
  rechazado: { label: 'Rechazado', className: 'bg-destructive text-destructive-foreground' },
  pendiente: { label: 'Pendiente', className: 'bg-muted text-muted-foreground' },
  parcial: { label: 'Parcial', className: 'bg-warning text-warning-foreground' },
  pagado: { label: 'Pagado', className: 'bg-primary text-primary-foreground' },
  vencido: { label: 'Vencido', className: 'bg-destructive text-destructive-foreground' },
  matriculado: { label: 'Matriculado', className: 'bg-primary text-primary-foreground' },
  retirado: { label: 'Retirado', className: 'bg-destructive text-destructive-foreground' },
};

export function StatusBadge({ status }: { status: string }) {
  const config = statusConfig[status] || { label: status, className: 'bg-muted text-muted-foreground' };
  return <Badge className={cn('font-semibold border-0', config.className)}>{config.label}</Badge>;
}
