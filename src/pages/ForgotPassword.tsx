import { useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { toast } from 'sonner';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) { toast.error('Ingresa tu correo'); return; }
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setLoading(false);
    if (error) { toast.error(error.message); return; }
    setSent(true);
    toast.success('Revisa tu correo electrónico');
  };

  return (
    <div className="bg-auth-gradient flex min-h-screen items-center justify-center p-4">
      <Card className="w-full max-w-md animate-scale-in border-border/60 shadow-soft-xl">
        <CardHeader className="text-center">
          <img src="/logo-tamborines.jpg" alt="Logo" className="h-16 w-16 mx-auto rounded-xl object-cover shadow-soft-lg ring-4 ring-primary/10 transition-transform duration-300 hover:scale-105" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
          <h1 className="text-xl font-extrabold mt-2">Recuperar Contraseña</h1>
        </CardHeader>
        <CardContent>
          {sent ? (
            <div className="text-center space-y-4">
              <p className="text-muted-foreground">Hemos enviado un enlace de recuperación a <strong>{email}</strong>. Revisa tu bandeja de entrada.</p>
              <Link to="/login"><Button variant="outline" className="w-full">Volver al inicio de sesión</Button></Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label>Correo electrónico</Label>
                <Input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="tu@correo.com" className="mt-1" />
              </div>
              <Button type="submit" className="w-full font-bold" disabled={loading}>
                {loading ? 'Enviando...' : 'Enviar enlace de recuperación'}
              </Button>
              <Link to="/login" className="block text-center text-sm text-primary hover:underline font-medium">
                Volver al inicio de sesión
              </Link>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
