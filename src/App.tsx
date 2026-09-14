import { lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";

// Carga diferida por ruta (code splitting): la primera carga baja solo lo
// necesario en vez de todas las páginas juntas → arranque mucho más rápido.
const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const GuardianDashboard = lazy(() => import("./pages/panel/GuardianDashboard"));
const SubirComprobante = lazy(() => import("./pages/panel/SubirComprobante"));
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));
const PagosAdmin = lazy(() => import("./pages/admin/PagosAdmin"));
const Estudiantes = lazy(() => import("./pages/admin/Estudiantes"));
const Conceptos = lazy(() => import("./pages/admin/Conceptos"));
const Profesores = lazy(() => import("./pages/admin/Profesores"));
const UsuariosRoles = lazy(() => import("./pages/superadmin/UsuariosRoles"));
const Grados = lazy(() => import("./pages/superadmin/Grados"));
const NotFound = lazy(() => import("./pages/NotFound"));

const queryClient = new QueryClient();

function PageLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
    </div>
  );
}

function AuthRedirect() {
  const { user, roles, loading } = useAuth();
  if (loading) return (
    <div className="flex items-center justify-center min-h-screen bg-background">
      <div className="h-8 w-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  );
  if (!user) return <Navigate to="/login" replace />;
  if (roles.includes('admin') || roles.includes('super_admin')) return <Navigate to="/admin" replace />;
  return <Navigate to="/panel" replace />;
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<AuthRedirect />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />

            <Route path="/panel" element={<ProtectedRoute allowedRoles={['acudiente', 'admin', 'super_admin']}><GuardianDashboard /></ProtectedRoute>} />
            <Route path="/panel/subir-comprobante" element={<ProtectedRoute allowedRoles={['acudiente', 'admin', 'super_admin']}><SubirComprobante /></ProtectedRoute>} />

            <Route path="/admin" element={<ProtectedRoute allowedRoles={['admin', 'super_admin']}><AdminDashboard /></ProtectedRoute>} />
            <Route path="/admin/estudiantes" element={<ProtectedRoute allowedRoles={['admin', 'super_admin']}><Estudiantes /></ProtectedRoute>} />
            <Route path="/admin/pagos" element={<ProtectedRoute allowedRoles={['admin', 'super_admin']}><PagosAdmin /></ProtectedRoute>} />
            <Route path="/admin/conceptos" element={<ProtectedRoute allowedRoles={['admin', 'super_admin']}><Conceptos /></ProtectedRoute>} />
            <Route path="/admin/profesores" element={<ProtectedRoute allowedRoles={['admin', 'super_admin']}><Profesores /></ProtectedRoute>} />


            <Route path="/superadmin/usuarios-roles" element={<ProtectedRoute allowedRoles={['super_admin']}><UsuariosRoles /></ProtectedRoute>} />
            <Route path="/superadmin/grados" element={<ProtectedRoute allowedRoles={['super_admin']}><Grados /></ProtectedRoute>} />

            <Route path="*" element={<NotFound />} />
          </Routes>
          </Suspense>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
