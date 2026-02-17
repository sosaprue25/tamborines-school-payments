import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { StatusBadge } from '@/components/StatusBadge';
import { toast } from 'sonner';
import { Plus, Pencil, Search } from 'lucide-react';
import type { Teacher } from '@/lib/types';

export default function Estudiantes() {
  const [items, setItems] = useState<any[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [loading, setLoading] = useState(true);
  const [showDialog, setShowDialog] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState({ document_type: 'RC', document_id: '', full_name: '', grade: '', teacher_id: '', enrollment_status: 'pendiente' });

  useEffect(() => { load(); loadTeachers(); }, []);

  const load = async () => {
    const { data } = await supabase.from('students').select('*, teachers(full_name)').order('full_name');
    setItems(data || []);
    setLoading(false);
  };

  const loadTeachers = async () => {
    const { data } = await supabase.from('teachers').select('*').eq('active', true);
    setTeachers(data || []);
  };

  const save = async () => {
    if (!form.document_id.trim() || !form.full_name.trim()) { toast.error('Documento y nombre son requeridos'); return; }
    const payload = { ...form, teacher_id: form.teacher_id || null };
    if (editing) {
      const { error } = await supabase.from('students').update(payload).eq('id', editing.id);
      if (error) { toast.error(error.message); return; }
    } else {
      const { error } = await supabase.from('students').insert(payload);
      if (error) { toast.error(error.message); return; }
    }
    toast.success('Guardado'); setShowDialog(false); setEditing(null); load();
  };

  const openEdit = (item: any) => {
    setEditing(item);
    setForm({ document_type: item.document_type || 'RC', document_id: item.document_id, full_name: item.full_name, grade: item.grade || '', teacher_id: item.teacher_id || '', enrollment_status: item.enrollment_status });
    setShowDialog(true);
  };

  const openCreate = () => {
    setEditing(null);
    setForm({ document_type: 'RC', document_id: '', full_name: '', grade: '', teacher_id: '', enrollment_status: 'pendiente' });
    setShowDialog(true);
  };

  const filtered = items.filter(i => i.full_name.toLowerCase().includes(search.toLowerCase()) || i.document_id.includes(search));

  if (loading) return <div className="flex items-center justify-center p-12"><div className="h-8 w-8 border-4 border-primary border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <h1 className="text-2xl font-extrabold">Estudiantes</h1>
        <Button onClick={openCreate} className="font-bold"><Plus className="h-4 w-4 mr-2" /> Nuevo Estudiante</Button>
      </div>
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input placeholder="Buscar por nombre o documento..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
      </div>
      <Card>
        <CardContent className="pt-6">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader><TableRow>
                <TableHead>Tipo Doc</TableHead>
                <TableHead>Documento</TableHead>
                <TableHead>Nombre</TableHead>
                <TableHead>Grado</TableHead>
                <TableHead>Profesora</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Acciones</TableHead>
              </TableRow></TableHeader>
              <TableBody>{filtered.map(s => (
                <TableRow key={s.id}>
                  <TableCell className="text-xs font-mono">{s.document_type || 'RC'}</TableCell>
                  <TableCell>{s.document_id}</TableCell>
                  <TableCell className="font-medium">{s.full_name}</TableCell>
                  <TableCell>{s.grade || '-'}</TableCell>
                  <TableCell>{s.teachers?.full_name || 'Sin asignar'}</TableCell>
                  <TableCell><StatusBadge status={s.enrollment_status} /></TableCell>
                  <TableCell><Button size="sm" variant="ghost" onClick={() => openEdit(s)}><Pencil className="h-4 w-4" /></Button></TableCell>
                </TableRow>
              ))}</TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? 'Editar' : 'Nuevo'} Estudiante</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Tipo de documento</Label>
              <Select value={form.document_type} onValueChange={v => setForm({ ...form, document_type: v })}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="RC">Registro Civil</SelectItem>
                  <SelectItem value="TI">Tarjeta de Identidad</SelectItem>
                  <SelectItem value="NUIP">NUIP</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div><Label>Documento *</Label><Input value={form.document_id} onChange={e => setForm({ ...form, document_id: e.target.value })} className="mt-1" /></div>
            <div><Label>Nombre completo *</Label><Input value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} className="mt-1" /></div>
            <div><Label>Grado</Label><Input value={form.grade} onChange={e => setForm({ ...form, grade: e.target.value })} className="mt-1" placeholder="Ej: Jardín" /></div>
            <div>
              <Label>Profesora</Label>
              <Select value={form.teacher_id} onValueChange={v => setForm({ ...form, teacher_id: v })}>
                <SelectTrigger className="mt-1"><SelectValue placeholder="Seleccionar" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="">Sin asignar</SelectItem>
                  {teachers.map(t => <SelectItem key={t.id} value={t.id}>{t.full_name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Estado de matrícula</Label>
              <Select value={form.enrollment_status} onValueChange={v => setForm({ ...form, enrollment_status: v })}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="pendiente">Pendiente</SelectItem>
                  <SelectItem value="matriculado">Matriculado</SelectItem>
                  <SelectItem value="retirado">Retirado</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button className="w-full font-bold" onClick={save}>Guardar</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
