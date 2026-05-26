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
  const [editingPayment, setEditingPayment] = useState<any>(null);
  const [newAmount, setNewAmount] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterStartDate, setFilterStartDate] = useState('');
  const [filterEndDate, setFilterEndDate] = useState('');
  const [filterName, setFilterName] = useState('');
  const [filterDocId, setFilterDocId] = useState('');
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

  const handleUpdatePaymentAmount = async () => {
    if (!editingPayment || !user) return;

    const amount = Number(newAmount);

    if (!amount || amount <= 0) {
      toast.error('Ingresa un monto válido');
      return;
    }

    setActionLoading(true);

    try {
      const { error } = await supabase.rpc('admin_update_payment_amount', {
        p_payment_id: editingPayment.id,
        p_new_amount: amount,
        p_admin_id: user.id,
        p_comment: comment || 'Monto actualizado desde panel administrativo',
      });

      if (error) throw error;

      toast.success('Pago actualizado correctamente');
      setEditingPayment(null);
      setNewAmount('');
      setComment('');
      load();
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeletePayment = async () => {
    if (!editingPayment || !user) return;

    const confirmDelete = window.confirm(
      '¿Seguro que deseas eliminar este pago? Esta acción recalculará el saldo del estudiante.'
    );

    if (!confirmDelete) return;

    setActionLoading(true);

    try {
      const { error } = await supabase.rpc('admin_delete_payment', {
        p_payment_id: editingPayment.id,
        p_admin_id: user.id,
        p_comment: comment || 'Pago eliminado desde panel administrativo',
      });

      if (error) throw error;

      toast.success('Pago eliminado y saldo recalculado');
      setEditingPayment(null);
      setNewAmount('');
      setComment('');
      load();
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setActionLoading(false);
    }
  };

  const viewReceipt = async (path: string) => {
    const { data } = await supabase.storage.from('payment-receipts').createSignedUrl(path, 300);
    if (data?.signedUrl) window.open(data.signedUrl, '_blank');
    else toast.error('No se pudo obtener el comprobante');
  };

  const filtered = payments.filter((p: any) => {
    // Filtro de estado
    if (filterStatus !== 'all' && p.status !== filterStatus) return false;
    
    // Filtro de fecha inicio
    if (filterStartDate) {
      const paymentDate = new Date(p.created_at).setHours(0, 0, 0, 0);
      const startDate = new Date(filterStartDate).setHours(0, 0, 0, 0);
      if (paymentDate < startDate) return false;
    }
    
    // Filtro de fecha fin
    if (filterEndDate) {
      const paymentDate = new Date(p.created_at).setHours(0, 0, 0, 0);
      const endDate = new Date(filterEndDate).setHours(0, 0, 0, 0);
      if (paymentDate > endDate) return false;
    }
    
    // Filtro de nombre
    if (filterName && !p.students?.full_name?.toLowerCase().includes(filterName.toLowerCase())) {
      return false;
    }
    
    // Filtro de identificación
    if (filterDocId && !p.students?.document_id?.toLowerCase().includes(filterDocId.toLowerCase())) {
      return false;
    }
    
    return true;
  });

  // Selección múltiple
  const togglePayment = (id: string) => {
    setSelectedPayments(sel => sel.includes(id) ? sel.filter(x => x !== id) : [...sel, id]);
  };
  const allChecked = filtered.length > 0 && filtered.every(p => selectedPayments.includes(p.id));
  const toggleAll = () => {
    if (allChecked) setSelectedPayments([]);
    else setSelectedPayments(filtered.map(p => p.id));
  };

  if (loading) return <div className="min-h-screen sm:min-h-[60vh] flex items-center justify-center p-4"><div className="h-8 w-8 border-4 border-primary border-t-transparent rounded-full animate-spin" /></div>;


  return (
    <div className="space-y-4 sm:space-y-6 w-full px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-4 sm:gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="text-lg sm:text-2xl font-extrabold">Gestión de Pagos</h1>
          {selectedPayments.length > 0 && (
            <Button 
              variant="outline" 
              onClick={() => setBulkMode(true)}
              className="font-bold text-xs sm:text-sm py-2 sm:py-2.5 h-auto w-fit"
            >
              Revisar {selectedPayments.length} seleccionado(s)
            </Button>
          )}
        </div>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="text-sm"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos los estados</SelectItem>
              <SelectItem value="pago_guardado">Guardados</SelectItem>
              <SelectItem value="procesando_pago">Procesando</SelectItem>
              <SelectItem value="pago_revisado">Aprobados</SelectItem>
              <SelectItem value="rechazado">Rechazados</SelectItem>
            </SelectContent>
          </Select>
          
          <input
            type="date"
            value={filterStartDate}
            onChange={e => setFilterStartDate(e.target.value)}
            className="border rounded-md px-3 py-2 text-sm bg-background"
            title="Fecha de inicio"
          />
          
          <input
            type="date"
            value={filterEndDate}
            onChange={e => setFilterEndDate(e.target.value)}
            className="border rounded-md px-3 py-2 text-sm bg-background"
            title="Fecha de fin"
          />
          
          <input
            type="text"
            value={filterName}
            onChange={e => setFilterName(e.target.value)}
            className="border rounded-md px-3 py-2 text-sm bg-background"
            placeholder="Buscar por nombre..."
          />
          
          <input
            type="text"
            value={filterDocId}
            onChange={e => setFilterDocId(e.target.value)}
            className="border rounded-md px-3 py-2 text-sm bg-background"
            placeholder="Buscar por identificación..."
          />
        </div>
      </div>

      <Card>
        <CardContent className="pt-4 sm:pt-6 px-4 sm:px-6">
          {filtered.length === 0 ? <p className="text-muted-foreground text-center py-8 text-sm">No hay pagos con este filtro.</p> : (
            <div className="overflow-x-auto -mx-4 sm:mx-0">
              <Table>
                <TableHeader><TableRow>
                  <TableHead className="w-12">
                    <input type="checkbox" checked={allChecked} onChange={toggleAll} className="w-4 h-4 cursor-pointer" />
                  </TableHead>
                  <TableHead className="text-xs sm:text-sm">Fecha</TableHead><TableHead className="text-xs sm:text-sm">Estudiante</TableHead><TableHead className="text-xs sm:text-sm">Concepto</TableHead>
                  <TableHead className="text-right text-xs sm:text-sm">Monto</TableHead><TableHead className="text-xs sm:text-sm">Estado</TableHead><TableHead className="text-xs sm:text-sm">Acciones</TableHead>
                </TableRow></TableHeader>
                <TableBody>{filtered.map((p: any) => (
                  <TableRow key={p.id}>
                    <TableCell className="w-12">
                      <input
                        type="checkbox"
                        checked={selectedPayments.includes(p.id)}
                        onChange={() => togglePayment(p.id)}
                        aria-label="Seleccionar pago"
                        className="w-4 h-4 cursor-pointer"
                      />
                    </TableCell>
                    <TableCell className="text-xs sm:text-sm">{new Date(p.created_at).toLocaleDateString('es-CO')}</TableCell>
                    <TableCell className="font-medium text-xs sm:text-sm">{p.students?.full_name || '-'}</TableCell>
                    <TableCell className="text-xs sm:text-sm">{p.payment_concepts?.name || p.reason}</TableCell>
                    <TableCell className="text-right font-medium text-xs sm:text-sm">${Number(p.amount).toLocaleString('es-CO')}</TableCell>
                    <TableCell className="text-xs sm:text-sm"><StatusBadge status={p.status} /></TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button size="sm" variant="ghost" onClick={() => viewReceipt(p.receipt_path)} title="Ver comprobante" className="h-8 w-8 p-0"><Eye className="h-4 w-4" /></Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setEditingPayment(p);
                            setNewAmount(String(p.amount));
                            setComment('');
                          }}
                          className="text-xs py-1 h-8"
                        >
                          Editar
                        </Button>
                        {['pago_guardado', 'procesando_pago'].includes(p.status) && (
                          <Button size="sm" variant="outline" onClick={() => { setSelected(p); setComment(''); }} className="text-xs py-1 h-8">Revisar</Button>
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
        <DialogContent className="w-[calc(100vw-2rem)] max-w-md">
          <DialogHeader><DialogTitle className="text-base sm:text-lg">Revisar Pago</DialogTitle></DialogHeader>
          {selected && (
            <div className="space-y-4">
              <div className="bg-accent rounded-lg p-3 sm:p-4 space-y-1.5 text-xs sm:text-sm">
                <p><strong>Estudiante:</strong> {selected.students?.full_name}</p>
                <p><strong>Documento:</strong> {selected.students?.document_id}</p>
                <p><strong>Monto:</strong> ${Number(selected.amount).toLocaleString('es-CO')}</p>
                <p><strong>Razón:</strong> {selected.reason}</p>
                <p><strong>Nota del acudiente:</strong> {selected.note || 'Sin nota'}</p>
                <p><strong>Fecha:</strong> {new Date(selected.created_at).toLocaleString('es-CO')}</p>
              </div>
              <Button variant="outline" className="w-full text-sm" onClick={() => viewReceipt(selected.receipt_path)}>
                <Eye className="h-4 w-4 mr-2" /> Ver Comprobante
              </Button>
              <Textarea placeholder="Comentario de revisión (opcional)" value={comment} onChange={e => setComment(e.target.value)} className="min-h-20 sm:min-h-24 text-sm" />
              <div className="flex gap-2">
                <Button variant="destructive" className="flex-1 font-bold py-2.5 h-auto text-sm" onClick={() => handleReview(false)} disabled={actionLoading}>
                  <X className="h-4 w-4 mr-2" /> Rechazar
                </Button>
                <Button className="flex-1 font-bold py-2.5 h-auto text-sm" onClick={() => handleReview(true)} disabled={actionLoading}>
                  <Check className="h-4 w-4 mr-2" /> Aprobar
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={bulkMode} onOpenChange={o => { if (!o) { setBulkMode(false); setComment(''); } }}>
        <DialogContent className="w-[calc(100vw-2rem)] max-w-md">
          <DialogHeader><DialogTitle className="text-base sm:text-lg">Revisar {selectedPayments.length} Pago(s)</DialogTitle></DialogHeader>
          {bulkMode && (
            <div className="space-y-4">
              <div className="bg-accent rounded-lg p-3 sm:p-4 max-h-56 sm:max-h-64 overflow-y-auto">
                <div className="text-xs sm:text-sm space-y-2">
                  {payments.filter(p => selectedPayments.includes(p.id)).map(p => (
                    <div key={p.id} className="border-b pb-2 last:border-b-0 last:pb-0">
                      <p className="font-medium">{p.students?.full_name}</p>
                      <p className="text-xs text-muted-foreground">{p.payment_concepts?.name || p.reason} - ${Number(p.amount).toLocaleString('es-CO')}</p>
                    </div>
                  ))}
                </div>
              </div>
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                <p className="text-xs sm:text-sm font-medium">
                  Total a {selectedPayments.length > 1 ? 'procesar' : 'procesar'}: <strong>${payments.filter(p => selectedPayments.includes(p.id)).reduce((sum, p) => sum + Number(p.amount), 0).toLocaleString('es-CO')}</strong>
                </p>
              </div>
              <Textarea placeholder="Comentario de revisión (opcional)" value={comment} onChange={e => setComment(e.target.value)} className="min-h-20 sm:min-h-24 text-sm" />
              <div className="flex gap-2">
                <Button variant="destructive" className="flex-1 font-bold py-2.5 h-auto text-sm" onClick={() => handleBulkReview(false)} disabled={actionLoading}>
                  <X className="h-4 w-4 mr-2" /> Rechazar Todos
                </Button>
                <Button className="flex-1 font-bold py-2.5 h-auto text-sm" onClick={() => handleBulkReview(true)} disabled={actionLoading}>
                  <Check className="h-4 w-4 mr-2" /> Aprobar Todos
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!editingPayment} onOpenChange={o => { if (!o) setEditingPayment(null); }}>
        <DialogContent className="w-[calc(100vw-2rem)] max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base sm:text-lg">Editar Pago</DialogTitle>
          </DialogHeader>

          {editingPayment && (
            <div className="space-y-4">
              <div className="bg-accent rounded-lg p-3 sm:p-4 space-y-1.5 text-xs sm:text-sm">
                <p><strong>Estudiante:</strong> {editingPayment.students?.full_name}</p>
                <p><strong>Documento:</strong> {editingPayment.students?.document_id}</p>
                <p><strong>Concepto:</strong> {editingPayment.payment_concepts?.name || editingPayment.reason}</p>
                <p><strong>Monto actual:</strong> ${Number(editingPayment.amount).toLocaleString('es-CO')}</p>
                <p><strong>Estado:</strong> {editingPayment.status}</p>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Nuevo monto</label>
                <input
                  type="number"
                  value={newAmount}
                  onChange={e => setNewAmount(e.target.value)}
                  className="w-full border rounded-md px-3 py-2 text-sm bg-background"
                  placeholder="Ej: 150000"
                />
              </div>

              <Textarea
                placeholder="Comentario del ajuste"
                value={comment}
                onChange={e => setComment(e.target.value)}
                className="min-h-20 sm:min-h-24 text-sm"
              />

              <div className="flex gap-2">
                <Button
                  variant="destructive"
                  className="flex-1 font-bold py-2.5 h-auto text-sm"
                  onClick={handleDeletePayment}
                  disabled={actionLoading}
                >
                  Eliminar Pago
                </Button>

                <Button
                  className="flex-1 font-bold py-2.5 h-auto text-sm"
                  onClick={handleUpdatePaymentAmount}
                  disabled={actionLoading}
                >
                  Guardar Cambio
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
