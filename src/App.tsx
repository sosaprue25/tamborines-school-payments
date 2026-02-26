import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import GuardianDashboard from "./pages/panel/GuardianDashboard";
import SubirComprobante from "./pages/panel/SubirComprobante";
import AdminDashboard from "./pages/admin/AdminDashboard";
import PagosAdmin from "./pages/admin/PagosAdmin";
import Estudiantes from "./pages/admin/Estudiantes";
import Conceptos from "./pages/admin/Conceptos";
import Profesores from "./pages/admin/Profesores";
import UsuariosRoles from "./pages/superadmin/UsuariosRoles";
import Grados from "./pages/superadmin/Grados";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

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
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
