import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { toast } from 'sonner';
import { AlertCircle, CheckCircle } from 'lucide-react';

export default function ResetPassword() {
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    // Verificar si el usuario está en sesión (con token válido)
    checkSession();
  }, []);

  const checkSession = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      // Si no hay sesión o el tipo no es password recovery, no es válido
      if (!session) {
        setError('El enlace de recuperación es inválido o ha expirado.');
      }
    } catch (err) {
      console.error('Error checking session:', err);
      setError('Error al verificar tu sesión.');
    } finally {
      setChecking(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Validaciones
    if (!password.trim()) {
      setError('Ingresa una nueva contraseña');
      return;
    }

    if (password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres');
      return;
    }

    if (password !== confirmPassword) {
      setError('Las contraseñas no coinciden');
      return;
    }

    setLoading(true);
    try {
      const { error: updateError } = await supabase.auth.updateUser({
        password: password,
      });

      if (updateError) {
        throw updateError;
      }

      setSuccess(true);
      toast.success('¡Contraseña actualizada correctamente!');
      
      // Redirigir al login después de 2 segundos
      setTimeout(() => {
        navigate('/login');
      }, 2000);
    } catch (err: any) {
      console.error('Error resetting password:', err);
      setError(err.message || 'Error al actualizar la contraseña. Intenta de nuevo.');
      toast.error(err.message || 'Error al actualizar la contraseña');
    } finally {
      setLoading(false);
    }
  };

  if (checking) {
    return (
      <div className="bg-auth-gradient flex min-h-screen items-center justify-center p-4">
        <Card className="w-full max-w-md animate-scale-in border-border/60 shadow-soft-xl">
          <CardContent className="pt-12 text-center">
            <div className="h-8 w-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-muted-foreground mt-4">Verificando enlace de recuperación...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error && !success) {
    return (
      <div className="bg-auth-gradient flex min-h-screen items-center justify-center p-4">
        <Card className="w-full max-w-md animate-scale-in border-border/60 shadow-soft-xl">
          <CardHeader className="text-center">
            <AlertCircle className="h-12 w-12 text-destructive mx-auto" />
            <h1 className="text-xl font-extrabold mt-2">Enlace inválido</h1>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-muted-foreground text-center">{error}</p>
            <Button variant="outline" onClick={() => navigate('/login')} className="w-full">
              Volver al inicio de sesión
            </Button>
            <Button onClick={() => navigate('/forgot-password')} className="w-full font-bold">
              Solicitar nuevo enlace
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (success) {
    return (
      <div className="bg-auth-gradient flex min-h-screen items-center justify-center p-4">
        <Card className="w-full max-w-md animate-scale-in border-border/60 shadow-soft-xl">
          <CardHeader className="text-center">
            <CheckCircle className="h-12 w-12 text-primary mx-auto" />
            <h1 className="text-xl font-extrabold mt-2">¡Éxito!</h1>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-muted-foreground text-center">Tu contraseña ha sido actualizada correctamente.</p>
            <p className="text-sm text-muted-foreground text-center">Serás redirigido al inicio de sesión...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="bg-auth-gradient flex min-h-screen items-center justify-center p-4">
      <Card className="w-full max-w-md animate-scale-in border-border/60 shadow-soft-xl">
        <CardHeader className="text-center space-y-2">
          <h1 className="text-xl font-extrabold">Establecer Nueva Contraseña</h1>
          <p className="text-muted-foreground text-sm">Ingresa tu nueva contraseña</p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div>
              <Label htmlFor="password">Nueva contraseña</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••"
                className="mt-1"
                disabled={loading}
              />
            </div>
            <div>
              <Label htmlFor="confirm-password">Confirmar contraseña</Label>
              <Input
                id="confirm-password"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••"
                className="mt-1"
                disabled={loading}
              />
            </div>
            {error && (
              <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-lg flex items-start gap-2">
                <AlertCircle className="h-4 w-4 text-destructive mt-0.5 flex-shrink-0" />
                <p className="text-sm text-destructive">{error}</p>
              </div>
            )}
            <Button type="submit" className="w-full font-bold" disabled={loading}>
              {loading ? 'Actualizando...' : 'Actualizar Contraseña'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
