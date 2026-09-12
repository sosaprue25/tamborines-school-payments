import { useEffect, useState } from 'react';
import { useRoles } from '@/hooks/useRoles';
import { supabase } from '@/lib/supabase';
import { ShieldAlert, X, ArrowUpRight } from 'lucide-react';

/**
 * Aviso de plan para super administradores.
 *
 * Muestra el consumo REAL de usuarios frente al límite contratado y un llamado
 * a renovar cuando la organización se acerca al tope. Solo lo ven los
 * super_admin. Configura los valores de tu acuerdo comercial abajo.
 */
const PLAN_USER_LIMIT = 180; // Cupo de usuarios contratado en el plan
const GRACE_PERCENT = 5; // Margen de excepción sobre el cupo (tolerancia temporal)
const SHOW_FROM_PERCENT = 80; // A partir de qué % de uso se muestra el aviso
const SUPPORT_CONTACT = 'https://wa.me/573013423627'; // WhatsApp de soporte para renovar

export function PlanLimitAlert() {
  const { isSuperAdmin } = useRoles();
  const [count, setCount] = useState<number | null>(null);
  // Sin persistencia: el usuario puede cerrarlo, pero vuelve a aparecer en cada
  // entrada (recarga / nuevo inicio de sesión).
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!isSuperAdmin) return;
    let active = true;
    (async () => {
      const { count: c } = await supabase.from('profiles').select('id', { count: 'exact', head: true });
      if (active) setCount(c ?? null);
    })();
    return () => {
      active = false;
    };
  }, [isSuperAdmin]);

  if (!isSuperAdmin || dismissed || count === null) return null;

  const graceExtra = Math.ceil(PLAN_USER_LIMIT * (GRACE_PERCENT / 100)); // cupos de excepción
  const hardCap = PLAN_USER_LIMIT + graceExtra; // tope real con excepción
  const pct = Math.round((count / PLAN_USER_LIMIT) * 100); // % sobre el cupo contratado
  if (pct < SHOW_FROM_PERCENT) return null;

  const barPct = Math.min(100, Math.round((count / hardCap) * 100)); // barra respecto al tope real
  const overBase = count >= PLAN_USER_LIMIT; // ya superó el cupo contratado
  const restantesGrace = Math.max(0, hardCap - count); // cupos antes del bloqueo
  const critico = overBase; // usando el margen de excepción o por encima

  const handleDismiss = () => {
    setDismissed(true);
  };

  return (
    <div
      role="alert"
      className={`animate-fade-in-down relative mb-5 overflow-hidden rounded-xl border shadow-soft-sm ${
        critico ? 'border-destructive/30 bg-destructive/[0.04]' : 'border-warning/40 bg-warning/[0.06]'
      }`}
    >
      <div className={`absolute inset-y-0 left-0 w-1.5 ${critico ? 'bg-destructive' : 'bg-warning'}`} />
      <button
        type="button"
        onClick={handleDismiss}
        aria-label="Cerrar aviso"
        className="absolute right-3 top-3 rounded-md p-1 text-muted-foreground transition-colors hover:bg-foreground/5 hover:text-foreground"
      >
        <X className="h-4 w-4" />
      </button>

      <div className="flex flex-col gap-4 p-4 pl-5 sm:flex-row sm:items-center sm:gap-5 sm:p-5 sm:pl-6">
        <span
          className={`flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl ${
            critico ? 'bg-destructive/10 text-destructive' : 'bg-warning/15 text-warning'
          }`}
        >
          <ShieldAlert className="h-6 w-6" />
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">
              Aviso de la plataforma · Plan institucional
            </p>
          </div>
          <h3 className="mt-0.5 text-sm font-extrabold text-foreground sm:text-base">
            {critico
              ? 'Su organización superó el cupo de usuarios del plan'
              : 'Su organización se acerca al límite de usuarios del plan'}
          </h3>
          <p className="mt-1 max-w-2xl text-xs text-muted-foreground sm:text-sm">
            Su institución utiliza <strong className="text-foreground">{count}</strong> de{' '}
            <strong className="text-foreground">{PLAN_USER_LIMIT}</strong> usuarios contratados
            (<strong className="text-foreground">{pct}%</strong>).
            {overBase
              ? ` Ha superado el cupo del plan y actualmente opera dentro del margen de excepción del ${GRACE_PERCENT}% (hasta ${hardCap} usuarios). Le quedan ${restantesGrace} cupos antes del bloqueo de nuevos registros.`
              : ` Está próximo a alcanzar el cupo contratado.`}{' '}
            Para garantizar la continuidad del servicio y evitar la suspensión del registro de nuevos
            acudientes y estudiantes, es necesario renovar o ampliar su plan.
          </p>

          {/* Barra de consumo */}
          <div className="mt-3 max-w-md">
            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
              <div
                className={`h-full rounded-full transition-all duration-700 ease-smooth ${
                  critico ? 'bg-destructive' : 'bg-warning'
                }`}
                style={{ width: `${barPct}%` }}
              />
            </div>
            <p className="mt-1 text-[11px] font-medium text-muted-foreground">
              {count} usuarios · cupo {PLAN_USER_LIMIT} + {graceExtra} de excepción ({GRACE_PERCENT}%) · tope {hardCap}
            </p>
          </div>
        </div>

        <a
          href={SUPPORT_CONTACT}
          target="_blank"
          rel="noopener noreferrer"
          className={`inline-flex flex-shrink-0 items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-bold text-white shadow-soft-sm transition-all duration-200 hover:shadow-soft-md active:scale-[0.97] ${
            critico ? 'bg-destructive hover:bg-destructive/90' : 'bg-primary hover:bg-primary/90'
          }`}
        >
          Renovar plan
          <ArrowUpRight className="h-4 w-4" />
        </a>
      </div>
    </div>
  );
}
