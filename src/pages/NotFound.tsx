import { useLocation } from "react-router-dom";
import { useEffect } from "react";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="bg-auth-gradient flex min-h-screen items-center justify-center p-4">
      <div className="animate-scale-in text-center">
        <p className="bg-gradient-to-br from-primary to-emerald-600 bg-clip-text text-7xl font-black tracking-tight text-transparent sm:text-8xl">404</p>
        <h1 className="mt-4 text-2xl font-extrabold">Página no encontrada</h1>
        <p className="mt-2 text-muted-foreground">La página que buscas no existe o fue movida.</p>
        <a
          href="/"
          className="mt-6 inline-flex items-center justify-center rounded-md bg-primary px-6 py-2.5 font-bold text-primary-foreground shadow-soft-sm transition-all duration-200 hover:bg-primary/90 hover:shadow-soft-md active:scale-[0.97]"
        >
          Volver al inicio
        </a>
      </div>
    </div>
  );
};

export default NotFound;
