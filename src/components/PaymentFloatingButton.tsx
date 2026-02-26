import { useState, useEffect, useRef } from 'react';
import { DollarSign } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Loader2 } from 'lucide-react';

const PAYMENT_URL = 'https://servicios.cotrafa.com.co/pseExterno';
const PAYMENT_ROOT = 'https://servicios.cotrafa.com.co/';
const MAX_RETRIES = 10;
const RETRY_INTERVAL = 3000;
const MONITOR_TIMEOUT = 15000; // 15 segundos máximo de espera

export function PaymentFloatingButton() {
  const [isLoading, setIsLoading] = useState(false);
  const [showLoadingDialog, setShowLoadingDialog] = useState(false);
  const windowRef = useRef<Window | null>(null);
  const monitorIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const monitorTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const retryCountRef = useRef(0);
  const checkCountRef = useRef(0);

  const monitorWindow = () => {
    if (monitorIntervalRef.current) {
      clearInterval(monitorIntervalRef.current);
    }

    // Timeout de seguridad: si después de 15 segundos no se cargó, cerrar modal
    monitorTimeoutRef.current = setTimeout(() => {
      setShowLoadingDialog(false);
      setIsLoading(false);
      if (monitorIntervalRef.current) {
        clearInterval(monitorIntervalRef.current);
      }
    }, MONITOR_TIMEOUT);

    checkCountRef.current = 0;

    monitorIntervalRef.current = setInterval(() => {
      checkCountRef.current += 1;

      if (!windowRef.current || windowRef.current.closed) {
        // La ventana se cerró
        setShowLoadingDialog(false);
        setIsLoading(false);
        if (monitorIntervalRef.current) {
          clearInterval(monitorIntervalRef.current);
        }
        if (monitorTimeoutRef.current) {
          clearTimeout(monitorTimeoutRef.current);
        }
        return;
      }

      try {
        const currentUrl = windowRef.current.location.href;

        // Si llegó a la URL correcta, mostrar éxito
        if (currentUrl.includes('pseExterno')) {
          // Esperar un poco para asegurar que cargó bien
          setTimeout(() => {
            setShowLoadingDialog(false);
            setIsLoading(false);
            if (monitorIntervalRef.current) {
              clearInterval(monitorIntervalRef.current);
            }
            if (monitorTimeoutRef.current) {
              clearTimeout(monitorTimeoutRef.current);
            }
          }, 1000);
          return;
        }

        // Si está en la raíz, reintentar
        if (currentUrl === PAYMENT_ROOT || currentUrl.endsWith('.co/')) {
          if (retryCountRef.current < MAX_RETRIES) {
            retryCountRef.current += 1;
            // Cerrar la ventana y abrir una nueva
            if (windowRef.current && !windowRef.current.closed) {
              windowRef.current.close();
            }
            setTimeout(() => {
              openPaymentWindow();
            }, RETRY_INTERVAL);
            
            // Detener el monitor mientras se intenta nuevamente
            if (monitorIntervalRef.current) {
              clearInterval(monitorIntervalRef.current);
            }
          } else {
            // Máximo de reintentos, cerrar modal
            setShowLoadingDialog(false);
            setIsLoading(false);
            if (monitorIntervalRef.current) {
              clearInterval(monitorIntervalRef.current);
            }
            if (monitorTimeoutRef.current) {
              clearTimeout(monitorTimeoutRef.current);
            }
          }
        }
      } catch (error) {
        // Error CORS: probablemente esté en la página correcta
        // Después de 10 verificaciones fallidas por CORS, asumir que funcionó
        if (checkCountRef.current > 10) {
          setShowLoadingDialog(false);
          setIsLoading(false);
          if (monitorIntervalRef.current) {
            clearInterval(monitorIntervalRef.current);
          }
          if (monitorTimeoutRef.current) {
            clearTimeout(monitorTimeoutRef.current);
          }
        }
      }
    }, 500); // Verificar cada 500ms
  };

  const openPaymentWindow = () => {
    try {
      windowRef.current = window.open(PAYMENT_URL, 'payment_window', 'width=1000,height=800');
      if (windowRef.current) {
        monitorWindow();
      } else {
        setShowLoadingDialog(false);
        setIsLoading(false);
      }
    } catch (error) {
      console.error('Error opening payment window:', error);
      setShowLoadingDialog(false);
      setIsLoading(false);
    }
  };

  const handlePaymentClick = () => {
    if (isLoading) return;

    setIsLoading(true);
    setShowLoadingDialog(true);
    retryCountRef.current = 0;

    openPaymentWindow();
  };

  // Limpiar al desmontar
  useEffect(() => {
    return () => {
      if (monitorIntervalRef.current) {
        clearInterval(monitorIntervalRef.current);
      }
      if (monitorTimeoutRef.current) {
        clearTimeout(monitorTimeoutRef.current);
      }
      if (windowRef.current && !windowRef.current.closed) {
        windowRef.current.close();
      }
    };
  }, []);

  return (
    <>
      <div className="fixed bottom-8 right-8 z-50">
        <Button
          onClick={handlePaymentClick}
          disabled={isLoading}
          className="rounded-full h-14 w-14 p-0 shadow-lg hover:shadow-xl transition-shadow"
          title="Ir a página de pagos"
        >
          {isLoading ? (
            <div className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : (
            <DollarSign className="h-6 w-6" />
          )}
        </Button>
        <p className="text-xs text-muted-foreground text-center mt-1 max-w-xs hidden sm:block">
          Pagar Mensualidad
        </p>
      </div>

      {/* Modal de cargando */}
      <Dialog open={showLoadingDialog} onOpenChange={() => {}}>
        <DialogContent className="max-w-md" hideCloseButton>
          <div className="flex flex-col items-center justify-center py-8 space-y-4">
            <Loader2 className="h-12 w-12 animate-spin text-primary" />
            <div className="text-center space-y-2">
              <h2 className="text-lg font-bold">Cargando página de pago</h2>
              <p className="text-sm text-muted-foreground">
                Estamos redirigiendo a la plataforma de pagos...
              </p>
              <p className="text-xs text-muted-foreground mt-4">
                (Si la página no carga después de 15 segundos, cierre este mensaje)
              </p>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
