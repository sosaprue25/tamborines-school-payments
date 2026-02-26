import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertCircle, FileText, Download } from 'lucide-react';
import { supabase } from '@/lib/supabase';

interface DataAuthorizationModalProps {
  open: boolean;
  userId: string;
  onConsent: (accepted: boolean) => Promise<void>;
}

export function DataAuthorizationModal({ open, userId, onConsent }: DataAuthorizationModalProps) {
  const [accepted, setAccepted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showPdf, setShowPdf] = useState(true);

  const handleAccept = async () => {
    if (!accepted) {
      return;
    }
    
    setLoading(true);
    try {
      await onConsent(true);
    } finally {
      setLoading(false);
    }
  };

  const handleReject = async () => {
    setLoading(true);
    try {
      await onConsent(false);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Autorización de Datos Personales
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto border rounded-lg bg-muted/30">
          {showPdf ? (
            <iframe
              src="/AutorizacionDatosPersonales.pdf"
              className="w-full h-full min-h-[400px]"
              style={{ border: 'none' }}
            />
          ) : (
            <div className="p-6 text-center text-muted-foreground">
              <p>No se pudo cargar el PDF. Intenta descargarlo:</p>
              <a href="/AutorizacionDatosPersonales.pdf" download className="text-primary hover:underline mt-2 inline-block">
                <Download className="h-4 w-4 inline mr-1" /> Descargar PDF
              </a>
            </div>
          )}
        </div>

        <Alert className="mt-4 bg-blue-50 border-blue-200">
          <AlertCircle className="h-4 w-4 text-blue-600" />
          <AlertDescription className="text-blue-800 text-sm">
            Debes leer y aceptar esta autorización de datos personales para continuar usando la plataforma.
          </AlertDescription>
        </Alert>

        <div className="flex items-center gap-3 p-4 bg-muted/50 rounded-lg">
          <Checkbox
            id="accept-terms"
            checked={accepted}
            onCheckedChange={(checked) => setAccepted(checked as boolean)}
            disabled={loading}
          />
          <Label htmlFor="accept-terms" className="text-sm font-medium cursor-pointer flex-1">
            Acepto la autorización de tratamiento de datos personales y los términos del servicio
          </Label>
        </div>

        <DialogFooter className="gap-2">
          <Button
            variant="outline"
            onClick={handleReject}
            disabled={loading}
            className="font-bold"
          >
            Rechazar
          </Button>
          <Button
            onClick={handleAccept}
            disabled={!accepted || loading}
            className="font-bold"
          >
            {loading ? 'Guardando...' : 'Aceptar y Continuar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
