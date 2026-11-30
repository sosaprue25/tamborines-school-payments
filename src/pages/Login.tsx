import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useAuth } from '@/contexts/AuthContext';
import { loginSchema, type LoginInput } from '@/lib/validators';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { ShieldCheck, Receipt, BellRing, ArrowRight, Mail, Lock, Eye, EyeOff } from 'lucide-react';
import logoTamborines from '@/assets/logo-tamborines.jpg';

export default function Login() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginInput) => {
    setLoading(true);
    const { error } = await signIn(data.email, data.password);
    setLoading(false);

    if (error) {
      const msg = error.message?.includes('Email not confirmed')
        ? 'Tu correo aún no ha sido confirmado. Revisa tu bandeja de entrada o contacta al administrador.'
        : 'Credenciales incorrectas. Verifica tu correo y contraseña.';
      toast.error(msg);
      return;
    }

    toast.success('¡Bienvenido!');
    navigate('/');
  };

  const features = [
    { icon: Receipt, text: 'Consulta saldos y conceptos al instante' },
    { icon: ShieldCheck, text: 'Sube tus comprobantes de forma segura' },
    { icon: BellRing, text: 'Mantente al día con cada pago' },
  ];

  return (
    <div className="min-h-screen w-full lg:grid lg:grid-cols-2">
      {/* Panel de marca (solo desktop) */}
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-primary via-primary to-emerald-800 p-10 text-primary-foreground lg:flex lg:flex-col lg:justify-between xl:p-14">
        <div className="pointer-events-none absolute -left-16 -top-20 h-72 w-72 rounded-full bg-white/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -right-10 h-80 w-80 rounded-full bg-white/10 blur-3xl" />
        <div className="pointer-events-none absolute right-1/4 top-1/3 h-40 w-40 rounded-full bg-emerald-300/20 blur-2xl" />

        <div className="relative flex items-center gap-3">
          <img
            src={logoTamborines}
            alt="Tamborines"
            className="h-12 w-12 rounded-2xl object-cover shadow-soft-lg ring-2 ring-white/30"
          />
          <span className="text-lg font-extrabold tracking-tight">Hogar Infantil Tamborines</span>
        </div>

        <div className="relative">
          <p className="text-sm font-semibold uppercase tracking-widest text-primary-foreground/70">Gestión de Pagos</p>
          <h2 className="mt-3 text-4xl font-black leading-[1.1] tracking-tight xl:text-5xl">
            Todo el cole de tu hijo,<br />en un solo lugar.
          </h2>
          <p className="mt-5 max-w-md text-base text-primary-foreground/80">
            Consulta saldos, sube comprobantes y mantente al día con total tranquilidad.
          </p>
          <ul className="mt-9 space-y-4">
            {features.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3">
                <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/20 backdrop-blur">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="text-sm font-medium text-primary-foreground/90">{text}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs font-medium text-primary-foreground/60">Girardota · Colombia</p>
      </div>

      {/* Panel del formulario */}
      <div className="relative flex min-h-screen flex-col bg-background lg:min-h-full lg:items-center lg:justify-center lg:p-6">
        {/* Hero móvil con degradado y esquina curva */}
        <div className="relative overflow-hidden rounded-b-[2.5rem] bg-gradient-to-br from-primary via-primary to-emerald-800 px-6 pb-16 pt-12 text-center text-primary-foreground shadow-soft-lg lg:hidden">
          <div className="pointer-events-none absolute -right-8 -top-10 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-10 -left-6 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
          <img
            src={logoTamborines}
            alt="Hogar Infantil Tamborines"
            className="mx-auto h-20 w-20 rounded-3xl object-cover shadow-soft-lg ring-4 ring-white/25"
          />
          <h1 className="mt-4 text-2xl font-black tracking-tight">Hogar Infantil Tamborines</h1>
          <p className="mt-1 text-sm text-primary-foreground/80">Girardota · Gestión de Pagos</p>
        </div>

        <div className="animate-fade-in-up relative z-10 mx-auto -mt-8 w-full max-w-md flex-1 rounded-t-[2rem] bg-card p-6 shadow-soft-xl lg:mt-0 lg:flex-none lg:rounded-none lg:bg-transparent lg:p-0 lg:shadow-none">
          {/* Encabezado desktop */}
          <div className="mb-8 hidden lg:block">
            <h1 className="text-3xl font-extrabold tracking-tight">Bienvenido de nuevo</h1>
            <p className="mt-1.5 text-muted-foreground">Ingresa tus datos para acceder a tu cuenta.</p>
          </div>

          {/* Bienvenida móvil */}
          <div className="mb-6 text-center lg:hidden">
            <h2 className="text-xl font-extrabold tracking-tight">Bienvenido de nuevo</h2>
            <p className="mt-1 text-sm text-muted-foreground">Ingresa tus datos para continuar</p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div>
              <Label htmlFor="email" className="text-sm font-semibold">Correo electrónico</Label>
              <div className="relative mt-1.5">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
                <Input id="email" type="email" placeholder="tu@correo.com" {...register('email')} className="h-12 rounded-xl pl-11 text-base" />
              </div>
              {errors.email && <p className="mt-1 text-sm text-destructive">{errors.email.message}</p>}
            </div>
            <div>
              <Label htmlFor="password" className="text-sm font-semibold">Contraseña</Label>
              <div className="relative mt-1.5">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••"
                  {...register('password')}
                  className="h-12 rounded-xl pl-11 pr-11 text-base"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground focus:outline-none"
                  tabIndex={-1}
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
              {errors.password && <p className="mt-1 text-sm text-destructive">{errors.password.message}</p>}
            </div>
            <div className="flex justify-end">
              <Link to="/forgot-password" className="text-sm font-semibold text-primary transition-colors hover:text-primary/80">
                ¿Olvidaste tu contraseña?
              </Link>
            </div>
            <Button type="submit" size="lg" className="group h-12 w-full rounded-xl text-base font-bold" disabled={loading}>
              {loading ? 'Ingresando...' : (
                <>
                  Iniciar Sesión
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                </>
              )}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            ¿No tienes cuenta?{' '}
            <Link to="/register" className="font-bold text-primary transition-colors hover:text-primary/80">Regístrate aquí</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
