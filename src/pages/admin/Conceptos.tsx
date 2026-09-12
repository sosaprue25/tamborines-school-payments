import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';

import { Plus, Pencil, BookOpen } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';

export default function Conceptos() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showDialog, setShowDialog] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState({ code: '', name: '', concept_type: 'mensualidad', month: '', year: '', amount: '', due_date: '' });

  useEffect(() => { load(); }, []);

  // Ordenar por año y mes (primero año, luego mes)
  const load = async () => {
    const { data } = await supabase.from('payment_concepts').select('*').order('year', { ascending: true }).order('month', { ascending: true });
    setItems(data || []);
    setLoading(false);
  };

  const save = async () => {
    if (!form.code.trim() || !form.name.trim() || !form.amount) { toast.error('Código, nombre y monto son requeridos'); return; }
    const payload = {
      code: form.code, name: form.name, concept_type: form.concept_type,
      month: form.month ? Number(form.month) : null,
      year: form.year ? Number(form.year) : null,
      amount: Number(form.amount),
      due_date: form.due_date || null,
    };
    if (editing) {
      const { error } = await supabase.from('payment_concepts').update(payload).eq('id', editing.id);
      if (error) { toast.error(error.message); return; }
    } else {
      const { error } = await supabase.from('payment_concepts').insert(payload);
      if (error) { toast.error(error.message); return; }
    }
    toast.success('Guardado'); setShowDialog(false); setEditing(null); load();
  };

  const openEdit = (item: any) => {
    setEditing(item);
    setForm({ code: item.code, name: item.name, concept_type: item.concept_type, month: item.month?.toString() || '', year: item.year?.toString() || '', amount: item.amount.toString(), due_date: item.due_date || '' });
    setShowDialog(true);
  };

  const openCreate = () => {
    setEditing(null);
    setForm({ code: '', name: '', concept_type: 'mensualidad', month: '', year: String(new Date().getFullYear()), amount: '', due_date: '' });
    setShowDialog(true);
  };

  const monthNames = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];

  if (loading) return <div className="flex items-center justify-center p-12"><div className="h-8 w-8 border-4 border-primary border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div className="space-y-6">
      <PageHeader title="Conceptos de Cobro" subtitle="Define mensualidades, inscripciones y otros cobros" icon={BookOpen}>
        <Button onClick={openCreate} className="font-bold"><Plus className="mr-2 h-4 w-4" /> Nuevo Concepto</Button>
      </PageHeader>
      <Card>
        <CardContent className="pt-6">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader><TableRow>
                <TableHead>Código</TableHead><TableHead>Nombre</TableHead><TableHead>Tipo</TableHead>
                <TableHead>Mes</TableHead><TableHead className="text-right">Monto</TableHead><TableHead>Acciones</TableHead>
              </TableRow></TableHeader>
              <TableBody>{items
                .sort((a, b) => {
                  // Si ambos tienen mes y año, ordenar por año y luego mes
                  if (a.year && b.year && a.month && b.month) {
                    if (a.year !== b.year) return a.year - b.year;
                    return a.month - b.month;
                  }
                  // Si solo uno tiene mes/año, ese va después
                  if (a.year && a.month) return -1;
                  if (b.year && b.month) return 1;
                  // Si ninguno tiene, mantener orden
                  return 0;
                })
                .map(c => (
                  <TableRow key={c.id}>
                    <TableCell className="font-mono text-xs">{c.code}</TableCell>
                    <TableCell className="font-medium">{c.name}</TableCell>
                    <TableCell className="capitalize">{c.concept_type}</TableCell>
                    <TableCell>{c.month ? `${monthNames[c.month - 1]} ${c.year || ''}` : '-'}</TableCell>
                    <TableCell className="text-right font-medium">${Number(c.amount).toLocaleString('es-CO')}</TableCell>
                    <TableCell><Button size="sm" variant="ghost" onClick={() => openEdit(c)}><Pencil className="h-4 w-4" /></Button></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? 'Editar' : 'Nuevo'} Concepto</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div><Label>Código *</Label><Input value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} className="mt-1" placeholder="Ej: MENS-ENE-2026" /></div>
            <div><Label>Nombre *</Label><Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="mt-1" placeholder="Ej: Mensualidad Enero" /></div>
            <div>
              <Label>Tipo</Label>
              <Select value={form.concept_type} onValueChange={v => setForm({ ...form, concept_type: v })}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="inscripcion">Inscripción</SelectItem>
                  <SelectItem value="mensualidad">Mensualidad</SelectItem>
                  <SelectItem value="otro">Otro</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Mes</Label><Input type="number" min="1" max="12" value={form.month} onChange={e => setForm({ ...form, month: e.target.value })} className="mt-1" /></div>
              <div><Label>Año</Label><Input type="number" value={form.year} onChange={e => setForm({ ...form, year: e.target.value })} className="mt-1" /></div>
            </div>
            <div><Label>Monto ($) *</Label><Input type="number" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} className="mt-1" /></div>
            <div><Label>Fecha límite</Label><Input type="date" value={form.due_date} onChange={e => setForm({ ...form, due_date: e.target.value })} className="mt-1" /></div>
            <Button className="w-full font-bold text-center" onClick={save}>Guardar</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
