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
        'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
        active ? 'bg-primary text-primary-foreground shadow-sm' : 'text-foreground/80 hover:bg-accent hover:text-accent-foreground'
      )}
    >
      <Icon className="h-4 w-4 shrink-0" />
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
      <div className="p-4 flex items-center gap-3">
        <img src={logoTamborines} alt="Tamborines" className="h-10 w-10 rounded-lg object-cover" />
        <div>
          <h2 className="font-extrabold text-sm leading-tight text-foreground">Hogar Infantil</h2>
          <p className="text-xs text-muted-foreground font-semibold">Tamborines</p>
        </div>
      </div>

      <Separator />

      <nav className="flex-1 py-2 px-2 overflow-auto space-y-0.5">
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

      <Separator />

      <div className="p-4">
        <p className="text-sm font-bold truncate">{profile?.full_name || 'Usuario'}</p>
        <p className="text-xs text-muted-foreground truncate">{profile?.email}</p>
        <Button variant="ghost" size="sm" onClick={handleSignOut} className="w-full mt-2 justify-start text-muted-foreground hover:text-destructive">
          <LogOut className="h-4 w-4 mr-2" /> Cerrar Sesión
        </Button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile top bar */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-50 bg-card border-b px-3 py-2.5 flex items-center gap-3">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="shrink-0"><Menu className="h-5 w-5" /></Button>
          </SheetTrigger>
          <SheetContent side="left" className="p-0 w-64">
            <NavContent />
          </SheetContent>
        </Sheet>
        <img src={logoTamborines} alt="Logo" className="h-8 w-8 rounded-lg object-cover" />
        <span className="font-extrabold text-sm">Tamborines</span>
      </div>

      {/* Desktop sidebar */}
      <aside className="hidden md:flex w-64 border-r bg-card flex-col h-screen shrink-0 fixed top-0 left-0 z-40">
        <NavContent />
      </aside>

      {/* Wrapper para desplazar el contenido principal en desktop */}
      <div className="md:pl-64">
        {/* El resto de la app debe ir aquí, pero este wrapper debe estar en el layout principal */}
      </div>
    </>
  );
}
