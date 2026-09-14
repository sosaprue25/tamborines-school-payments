import { useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { PlanLimitAlert } from '@/components/PlanLimitAlert';

export function AppLayout({ children }: { children: React.ReactNode }) {
  const location = useLocation();

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main className="flex-1 overflow-auto scroll-smooth p-4 mt-14 md:mt-0 md:p-6 lg:p-8">
        <div className="mx-auto max-w-7xl">
          <PlanLimitAlert />
        </div>
        {/* Solo opacidad (sin transform): un transform en el contenedor rompería
            el position:fixed de elementos internos como el botón flotante. */}
        <div key={location.pathname} className="animate-fade-in">
          {children}
        </div>
      </main>
    </div>
  );
}
