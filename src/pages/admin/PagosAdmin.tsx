import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { StatusBadge } from '@/components/StatusBadge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { Eye, Check, X } from 'lucide-react';

export default function PagosAdmin() {
  const { user } = useAuth();
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<any>(null);
  const [comment, setComment] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [actionLoading, setActionLoading] = useState(false);
  const [selectedPayments, setSelectedPayments] = useState<string[]>([]);
  const [bulkMode, setBulkMode] = useState(false);

  useEffect(() => { load(); }, []);

  const load = async () => {
    const { data } = await supabase
      .from('payments')
      .select('*, students(full_name, document_id), payment_concepts(name)')
      .order('created_at', { ascending: false });
    setPayments(data || []);
    setLoading(false);
  };

  const handleReview = async (approve: boolean) => {
    if (!selected || !user) return;
    setActionLoading(true);
    try {
      const newStatus = approve ? 'pago_revisado' : 'rechazado';
      const { error } = await supabase.from('payments').update({
        status: newStatus, reviewed_by: user.id, reviewed_at: new Date().toISOString(),
      }).eq('id', selected.id);
      if (error) throw error;

      await supabase.from('payment_status_logs').insert({
        payment_id: selected.id, old_status: selected.status, new_status: newStatus,
        changed_by: user.id, comment: comment || null,
      });

      if (approve && selected.charge_id) {
        const { data: charge } = await supabase.from('student_charges').select('amount_due, amount_paid').eq('id', selected.charge_id).single();
        if (charge) {
          const newPaid = Number(charge.amount_paid) + Number(selected.amount);
          await supabase.from('student_charges').update({
            amount_paid: newPaid,
            status: newPaid >= Number(charge.amount_due) ? 'pagado' : 'parcial',
          }).eq('id', selected.charge_id);
        }
      }
      toast.success(approve ? 'Pago aprobado ✓' : 'Pago rechazado');
      setSelected(null); setComment(''); load();
    } catch (e: any) { toast.error(e.message); }
    finally { setActionLoading(false); }
  };

  const handleBulkReview = async (approve: boolean) => {
    if (selectedPayments.length === 0 || !user) return;
    setActionLoading(true);
    try {
      const newStatus = approve ? 'pago_revisado' : 'rechazado';
      const paymentsToUpdate = payments.filter(p => selectedPayments.includes(p.id));

      for (const payment of paymentsToUpdate) {
        // Actualizar estado del pago
        const { error } = await supabase.from('payments').update({
          status: newStatus,
          reviewed_by: user.id,
          reviewed_at: new Date().toISOString(),
        }).eq('id', payment.id);
        if (error) throw error;

        // Registrar en el log
        await supabase.from('payment_status_logs').insert({
          payment_id: payment.id,
          old_status: payment.status,
          new_status: newStatus,
          changed_by: user.id,
          comment: comment || null,
        });

        // Si se aprueba y tiene cargo asociado, actualizar el cargo
        if (approve && payment.charge_id) {
          const { data: charge } = await supabase
            .from('student_charges')
            .select('amount_due, amount_paid')
            .eq('id', payment.charge_id)
            .single();
          if (charge) {
            const newPaid = Number(charge.amount_paid) + Number(payment.amount);
            await supabase.from('student_charges').update({
              amount_paid: newPaid,
              status: newPaid >= Number(charge.amount_due) ? 'pagado' : 'parcial',
            }).eq('id', payment.charge_id);
          }
        }
      }

      toast.success(approve ? `${paymentsToUpdate.length} pago(s) aprobado(s) ✓` : `${paymentsToUpdate.length} pago(s) rechazado(s)`);
      setSelectedPayments([]);
      setBulkMode(false);
      setComment('');
      load();
    } catch (e: any) { toast.error(e.message); }
    finally { setActionLoading(false); }
  };

  const viewReceipt = async (path: string) => {
    const { data } = await supabase.storage.from('payment-receipts').createSignedUrl(path, 300);
    if (data?.signedUrl) window.open(data.signedUrl, '_blank');
    else toast.error('No se pudo obtener el comprobante');
  };

  const filtered = filterStatus === 'all' ? payments : payments.filter((p: any) => p.status === filterStatus);

  // Selección múltiple
  const togglePayment = (id: string) => {
    setSelectedPayments(sel => sel.includes(id) ? sel.filter(x => x !== id) : [...sel, id]);
  };
  const allChecked = filtered.length > 0 && filtered.every(p => selectedPayments.includes(p.id));
  const toggleAll = () => {
    if (allChecked) setSelectedPayments([]);
    else setSelectedPayments(filtered.map(p => p.id));
  };

  if (loading) return <div className="flex items-center justify-center p-12"><div className="h-8 w-8 border-4 border-primary border-t-transparent rounded-full animate-spin" /></div>;


  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <h1 className="text-2xl font-extrabold">Gestión de Pagos</h1>
        <div className="flex gap-2 flex-wrap">
          {selectedPayments.length > 0 && (
            <Button 
              variant="outline" 
              onClick={() => setBulkMode(true)}
              className="font-bold"
            >
              Revisar {selectedPayments.length} seleccionado(s)
            </Button>
          )}
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos los estados</SelectItem>
              <SelectItem value="pago_guardado">Guardados</SelectItem>
              <SelectItem value="procesando_pago">Procesando</SelectItem>
              <SelectItem value="pago_revisado">Aprobados</SelectItem>
              <SelectItem value="rechazado">Rechazados</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <Card>
        <CardContent className="pt-6">
          {filtered.length === 0 ? <p className="text-muted-foreground text-center py-8">No hay pagos con este filtro.</p> : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader><TableRow>
                  <TableHead>
                    <input type="checkbox" checked={allChecked} onChange={toggleAll} />
                  </TableHead>
                  <TableHead>Fecha</TableHead><TableHead>Estudiante</TableHead><TableHead>Concepto</TableHead>
                  <TableHead className="text-right">Monto</TableHead><TableHead>Estado</TableHead><TableHead>Acciones</TableHead>
                </TableRow></TableHeader>
                <TableBody>{filtered.map((p: any) => (
                  <TableRow key={p.id}>
                    <TableCell>
                      <input
                        type="checkbox"
                        checked={selectedPayments.includes(p.id)}
                        onChange={() => togglePayment(p.id)}
                        aria-label="Seleccionar pago"
                      />
                    </TableCell>
                    <TableCell>{new Date(p.created_at).toLocaleDateString('es-CO')}</TableCell>
                    <TableCell className="font-medium">{p.students?.full_name || '-'}</TableCell>
                    <TableCell>{p.payment_concepts?.name || p.reason}</TableCell>
                    <TableCell className="text-right font-medium">${Number(p.amount).toLocaleString('es-CO')}</TableCell>
                    <TableCell><StatusBadge status={p.status} /></TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button size="sm" variant="ghost" onClick={() => viewReceipt(p.receipt_path)} title="Ver comprobante"><Eye className="h-4 w-4" /></Button>
                        {['pago_guardado', 'procesando_pago'].includes(p.status) && (
                          <Button size="sm" variant="outline" onClick={() => { setSelected(p); setComment(''); }}>Revisar</Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}</TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!selected} onOpenChange={o => { if (!o) setSelected(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Revisar Pago</DialogTitle></DialogHeader>
          {selected && (
            <div className="space-y-4">
              <div className="bg-accent rounded-lg p-4 space-y-1.5 text-sm">
                <p><strong>Estudiante:</strong> {selected.students?.full_name}</p>
                <p><strong>Documento:</strong> {selected.students?.document_id}</p>
                <p><strong>Monto:</strong> ${Number(selected.amount).toLocaleString('es-CO')}</p>
                <p><strong>Razón:</strong> {selected.reason}</p>
                <p><strong>Nota del acudiente:</strong> {selected.note || 'Sin nota'}</p>
                <p><strong>Fecha:</strong> {new Date(selected.created_at).toLocaleString('es-CO')}</p>
              </div>
              <Button variant="outline" className="w-full" onClick={() => viewReceipt(selected.receipt_path)}>
                <Eye className="h-4 w-4 mr-2" /> Ver Comprobante
              </Button>
              <Textarea placeholder="Comentario de revisión (opcional)" value={comment} onChange={e => setComment(e.target.value)} />
              <div className="flex gap-2">
                <Button variant="destructive" className="flex-1 font-bold" onClick={() => handleReview(false)} disabled={actionLoading}>
                  <X className="h-4 w-4 mr-2" /> Rechazar
                </Button>
                <Button className="flex-1 font-bold" onClick={() => handleReview(true)} disabled={actionLoading}>
                  <Check className="h-4 w-4 mr-2" /> Aprobar
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={bulkMode} onOpenChange={o => { if (!o) { setBulkMode(false); setComment(''); } }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Revisar {selectedPayments.length} Pago(s)</DialogTitle></DialogHeader>
          {bulkMode && (
            <div className="space-y-4">
              <div className="bg-accent rounded-lg p-4 max-h-64 overflow-y-auto">
                <div className="text-sm space-y-2">
                  {payments.filter(p => selectedPayments.includes(p.id)).map(p => (
                    <div key={p.id} className="border-b pb-2 last:border-b-0 last:pb-0">
                      <p className="font-medium">{p.students?.full_name}</p>
                      <p className="text-xs text-muted-foreground">{p.payment_concepts?.name || p.reason} - ${Number(p.amount).toLocaleString('es-CO')}</p>
                    </div>
                  ))}
                </div>
              </div>
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                <p className="text-sm font-medium">
                  Total a {selectedPayments.length > 1 ? 'procesar' : 'procesar'}: <strong>${payments.filter(p => selectedPayments.includes(p.id)).reduce((sum, p) => sum + Number(p.amount), 0).toLocaleString('es-CO')}</strong>
                </p>
              </div>
              <Textarea placeholder="Comentario de revisión (opcional)" value={comment} onChange={e => setComment(e.target.value)} />
              <div className="flex gap-2">
                <Button variant="destructive" className="flex-1 font-bold" onClick={() => handleBulkReview(false)} disabled={actionLoading}>
                  <X className="h-4 w-4 mr-2" /> Rechazar Todos
                </Button>
                <Button className="flex-1 font-bold" onClick={() => handleBulkReview(true)} disabled={actionLoading}>
                  <Check className="h-4 w-4 mr-2" /> Aprobar Todos
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
