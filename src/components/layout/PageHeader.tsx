import type { LucideIcon } from 'lucide-react';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  icon?: LucideIcon;
  children?: React.ReactNode;
}

/**
 * Encabezado de página compacto y moderno: badge de icono con degradado de
 * marca como acento, título y subtítulo, y acciones alineadas a la derecha.
 * Ligero (no roba espacio vertical) y consistente en toda la app.
 */
export function PageHeader({ title, subtitle, icon: Icon, children }: PageHeaderProps) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-border/60 bg-gradient-to-br from-primary/[0.09] via-card to-card p-4 shadow-soft-sm sm:p-5">
      {/* Resplandor decorativo de marca (sin cambiar la paleta) */}
      <div className="pointer-events-none absolute -right-10 -top-12 h-36 w-36 rounded-full bg-primary/10 blur-3xl" />
      <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3 sm:gap-4">
          {Icon && (
            <span className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-emerald-600 text-primary-foreground shadow-soft-md ring-1 ring-primary/20 sm:h-14 sm:w-14">
              <Icon className="h-6 w-6 sm:h-7 sm:w-7" />
            </span>
          )}
          <div className="min-w-0">
            <h1 className="truncate text-xl font-extrabold tracking-tight sm:text-2xl lg:text-3xl">{title}</h1>
            {subtitle && <p className="mt-0.5 truncate text-xs text-muted-foreground sm:text-sm">{subtitle}</p>}
          </div>
        </div>
        {children && <div className="relative flex flex-wrap items-center gap-2">{children}</div>}
      </div>
    </div>
  );
}
