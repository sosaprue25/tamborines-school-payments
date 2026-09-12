import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import {
  LayoutDashboard, Upload, Users, CreditCard, BookOpen,
  GraduationCap, Menu, LogOut, UserCog,
} from 'lucide-react';
import logoTamborines from '@/assets/logo-tamborines.jpg';

const guardianLinks = [
  { to: '/panel', label: 'Mi Panel', icon: LayoutDashboard },
  { to: '/panel/subir-comprobante', label: 'Subir Comprobante', icon: Upload },
];

const adminLinks = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/estudiantes', label: 'Estudiantes', icon: GraduationCap },
  { to: '/admin/pagos', label: 'Pagos', icon: CreditCard },
  { to: '/admin/conceptos', label: 'Conceptos', icon: BookOpen },
  { to: '/admin/profesores', label: 'Profesores', icon: Users },
];

const superAdminLinks = [
  { to: '/superadmin/usuarios-roles', label: 'Usuarios y Roles', icon: UserCog },
  { to: '/superadmin/grados', label: 'Grados', icon: GraduationCap },
];

function NavLink({ to, label, icon: Icon, active, onClick }: { to: string; label: string; icon: any; active: boolean; onClick?: () => void }) {
  return (
    <Link
      to={to}
      onClick={onClick}
      className={cn(
        'group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200 ease-smooth',
        active
          ? 'bg-primary text-primary-foreground shadow-soft-md'
          : 'text-foreground/75 hover:bg-accent hover:text-accent-foreground hover:translate-x-0.5'
      )}
    >
      <span
        className={cn(
          'absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-full bg-primary-foreground transition-all duration-200',
          active ? 'opacity-100' : 'opacity-0'
        )}
      />
      <Icon className={cn('h-4 w-4 shrink-0 transition-transform duration-200', !active && 'group-hover:scale-110')} />
      {label}
    </Link>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return <p className="px-3 text-[11px] font-bold text-muted-foreground uppercase tracking-widest mb-1 mt-5">{children}</p>;
}

export function Sidebar() {
  const { roles, profile, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const isAcudiente = roles.includes('acudiente');
  const isAdmin = roles.includes('admin') || roles.includes('super_admin');
  const isSuperAdmin = roles.includes('super_admin');

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  const NavContent = () => (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-3 p-4">
        <img
          src={logoTamborines}
          alt="Tamborines"
          className="h-11 w-11 rounded-xl object-cover shadow-soft-sm ring-1 ring-border/60"
        />
        <div>
          <h2 className="text-sm font-extrabold leading-tight text-foreground">Hogar Infantil</h2>
          <p className="text-xs font-semibold text-primary">Tamborines</p>
        </div>
      </div>

      <Separator />

      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-3 scroll-smooth">
        {isAcudiente && (
          <>
            <SectionLabel>Acudiente</SectionLabel>
            {guardianLinks.map(l => (
              <NavLink key={l.to} {...l} active={location.pathname === l.to} onClick={() => setOpen(false)} />
            ))}
          </>
        )}
        {isAdmin && (
          <>
            <SectionLabel>Administración</SectionLabel>
            {adminLinks.map(l => (
              <NavLink key={l.to} {...l} active={location.pathname === l.to} onClick={() => setOpen(false)} />
            ))}
          </>
        )}
        {isSuperAdmin && (
          <>
            <SectionLabel>Super Admin</SectionLabel>
            {superAdminLinks.map(l => (
              <NavLink key={l.to} {...l} active={location.pathname === l.to} onClick={() => setOpen(false)} />
            ))}
          </>
        )}
      </nav>

      <div className="p-3">
        <div className="rounded-xl border border-border/60 bg-muted/40 p-3">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-emerald-600 text-sm font-bold text-primary-foreground shadow-soft-sm">
              {(profile?.full_name || 'U').trim().charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold leading-tight">{profile?.full_name || 'Usuario'}</p>
              <p className="truncate text-xs text-muted-foreground">{profile?.email}</p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleSignOut}
            className="mt-2 w-full justify-start text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
          >
            <LogOut className="mr-2 h-4 w-4" /> Cerrar Sesión
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile top bar */}
      <div className="glass fixed left-0 right-0 top-0 z-50 flex items-center gap-3 border-b border-border/60 px-3 py-2.5 md:hidden">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="shrink-0"><Menu className="h-5 w-5" /></Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-64 p-0">
            <NavContent />
          </SheetContent>
        </Sheet>
        <img src={logoTamborines} alt="Logo" className="h-8 w-8 rounded-lg object-cover ring-1 ring-border/60" />
        <span className="text-sm font-extrabold">Tamborines</span>
      </div>

      {/* Desktop sidebar */}
      <aside className="fixed left-0 top-0 z-40 hidden h-screen w-64 shrink-0 flex-col border-r border-border/60 bg-card shadow-soft-sm md:flex">
        <NavContent />
      </aside>

      {/* Wrapper para desplazar el contenido principal en desktop */}
      <div className="md:pl-64">
        {/* El resto de la app debe ir aquí, pero este wrapper debe estar en el layout principal */}
      </div>
    </>
  );
}
