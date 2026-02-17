import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { StatusBadge } from '@/components/StatusBadge';
import { toast } from 'sonner';
import { Plus, Pencil, Search, Eye, DollarSign, User, GraduationCap } from 'lucide-react';
import type { Teacher } from '@/lib/types';

export default function Estudiantes() {
  const [items, setItems] = useState<any[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [loading, setLoading] = useState(true);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showDetailDialog, setShowDetailDialog] = useState(false);
  const [showFeeDialog, setShowFeeDialog] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [detailStudent, setDetailStudent] = useState<any>(null);
  const [guardianInfo, setGuardianInfo] = useState<any[]>([]);
  const [chargesInfo, setChargesInfo] = useState<any[]>([]);
  const [feeStudent, setFeeStudent] = useState<any>(null);
  const [concepts, setConcepts] = useState<any[]>([]);
  const [feeForm, setFeeForm] = useState({ concept_id: '', amount: '' });
  const [search, setSearch] = useState('');
  const [form, setForm] = useState({ document_type: 'RC', document_id: '', full_name: '', grade: '', teacher_id: '', enrollment_status: 'pendiente' });

  useEffect(() => { load(); loadTeachers(); loadConcepts(); }, []);

  const load = async () => {
    const { data } = await supabase.from('students').select('*, teachers(full_name)').order('full_name');
    setItems(data || []);
    setLoading(false);
  };

  const loadTeachers = async () => {
    const { data } = await supabase.from('teachers').select('*').eq('active', true);
    setTeachers(data || []);
  };

  const loadConcepts = async () => {
    const { data } = await supabase.from('payment_concepts').select('*').eq('active', true).order('name');
    setConcepts(data || []);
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
    toast.success('Guardado'); setShowEditDialog(false); setEditing(null); load();
  };

  const openEdit = (item: any) => {
    setEditing(item);
    setForm({ document_type: item.document_type || 'RC', document_id: item.document_id, full_name: item.full_name, grade: item.grade || '', teacher_id: item.teacher_id || '', enrollment_status: item.enrollment_status });
    setShowEditDialog(true);
  };

  const openCreate = () => {
    setEditing(null);
    setForm({ document_type: 'RC', document_id: '', full_name: '', grade: '', teacher_id: '', enrollment_status: 'pendiente' });
    setShowEditDialog(true);
  };

  const openDetail = async (student: any) => {
    setDetailStudent(student);
    setShowDetailDialog(true);

    // Load guardian info
    const { data: guardians } = await supabase
      .from('student_guardians')
      .select('relationship, user_id, profiles(full_name, email, phone, document_id)')
      .eq('student_id', student.id);
    setGuardianInfo(guardians || []);

    // Load charges
    const { data: charges } = await supabase
      .from('student_charges')
      .select('*, payment_concepts(name, code)')
      .eq('student_id', student.id)
      .order('created_at', { ascending: false });
    setChargesInfo(charges || []);
  };

  const openFeeDialog = (student: any) => {
    setFeeStudent(student);
    setFeeForm({ concept_id: '', amount: '' });
    setShowFeeDialog(true);
  };

  const assignFee = async () => {
    if (!feeStudent || !feeForm.concept_id || !feeForm.amount) {
      toast.error('Selecciona un concepto y un monto'); return;
    }
    const amount = Number(feeForm.amount);
    if (amount <= 0) { toast.error('El monto debe ser mayor a 0'); return; }

    const { error } = await supabase.from('student_charges').insert({
      student_id: feeStudent.id,
      concept_id: feeForm.concept_id,
      amount_due: amount,
      amount_paid: 0,
      status: 'pendiente',
    });

    if (error) {
      toast.error(error.message); return;
    }
    toast.success(`Mensualidad de $${amount.toLocaleString('es-CO')} asignada a ${feeStudent.full_name}`);
    setShowFeeDialog(false);
    // Refresh detail if open
    if (detailStudent?.id === feeStudent.id) {
      openDetail(feeStudent);
    }
  };

  const assignAllMonths = async () => {
    if (!feeStudent || !feeForm.amount) {
      toast.error('Ingresa el monto de la mensualidad'); return;
    }
    const amount = Number(feeForm.amount);
    if (amount <= 0) { toast.error('El monto debe ser mayor a 0'); return; }

    // Get all mensualidad concepts
    const monthConcepts = concepts.filter(c => c.concept_type === 'mensualidad');
    if (monthConcepts.length === 0) { toast.error('No hay conceptos de mensualidad creados'); return; }

    // Check existing charges to avoid duplicates
    const { data: existing } = await supabase
      .from('student_charges')
      .select('concept_id')
      .eq('student_id', feeStudent.id);
    const existingIds = new Set((existing || []).map((e: any) => e.concept_id));

    const toInsert = monthConcepts
      .filter(c => !existingIds.has(c.id))
      .map(c => ({
        student_id: feeStudent.id,
        concept_id: c.id,
        amount_due: amount,
        amount_paid: 0,
        status: 'pendiente' as const,
      }));

    if (toInsert.length === 0) {
      toast.info('Todos los meses ya están asignados'); return;
    }

    const { error } = await supabase.from('student_charges').insert(toInsert);
    if (error) { toast.error(error.message); return; }

    toast.success(`${toInsert.length} meses asignados a ${feeStudent.full_name} con $${amount.toLocaleString('es-CO')} c/u`);
    setShowFeeDialog(false);
    if (detailStudent?.id === feeStudent.id) {
      openDetail(feeStudent);
    }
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
                  <TableCell>
                    <div className="flex gap-1">
                      <Button size="sm" variant="ghost" onClick={() => openDetail(s)} title="Ver detalle">
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => openEdit(s)} title="Editar">
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => openFeeDialog(s)} title="Asignar mensualidad" className="text-xs gap-1">
                        <DollarSign className="h-3.5 w-3.5" /> Asignar
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}</TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Edit/Create Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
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

      {/* Detail Modal - Student + Guardian Info */}
      <Dialog open={showDetailDialog} onOpenChange={setShowDetailDialog}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle className="flex items-center gap-2"><GraduationCap className="h-5 w-5 text-primary" /> Detalle del Estudiante</DialogTitle></DialogHeader>
          {detailStudent && (
            <div className="space-y-5">
              {/* Student info */}
              <div className="bg-accent rounded-lg p-4 space-y-2">
                <h3 className="font-bold text-accent-foreground flex items-center gap-2"><GraduationCap className="h-4 w-4" /> Información del Estudiante</h3>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <p>Tipo Doc: <strong>{detailStudent.document_type || 'RC'}</strong></p>
                  <p>Documento: <strong>{detailStudent.document_id}</strong></p>
                  <p>Nombre: <strong>{detailStudent.full_name}</strong></p>
                  <p>Grado: <strong>{detailStudent.grade || 'Sin asignar'}</strong></p>
                  <p>Profesora: <strong>{detailStudent.teachers?.full_name || 'Sin asignar'}</strong></p>
                  <p>Estado: <StatusBadge status={detailStudent.enrollment_status} /></p>
                </div>
              </div>

              <Separator />

              {/* Guardian info */}
              <div>
                <h3 className="font-bold text-foreground flex items-center gap-2 mb-3"><User className="h-4 w-4" /> Acudiente(s)</h3>
                {guardianInfo.length === 0 ? (
                  <p className="text-muted-foreground text-sm">Sin acudiente vinculado.</p>
                ) : (
                  guardianInfo.map((g: any, i: number) => (
                    <div key={i} className="bg-muted rounded-lg p-4 space-y-1 text-sm mb-2">
                      <p>Nombre: <strong>{g.profiles?.full_name || '-'}</strong></p>
                      <p>Cédula: <strong>{g.profiles?.document_id || '-'}</strong></p>
                      <p>Correo: <strong>{g.profiles?.email || '-'}</strong></p>
                      <p>Teléfono: <strong>{g.profiles?.phone || '-'}</strong></p>
                      <p>Parentesco: <strong>{g.relationship || '-'}</strong></p>
                    </div>
                  ))
                )}
              </div>

              <Separator />

              {/* Charges / fees */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-bold text-foreground flex items-center gap-2"><DollarSign className="h-4 w-4" /> Cargos Asignados</h3>
                  <Button size="sm" variant="outline" onClick={() => openFeeDialog(detailStudent)} className="text-xs gap-1">
                    <DollarSign className="h-3.5 w-3.5" /> Asignar Mensualidad
                  </Button>
                </div>
                {chargesInfo.length === 0 ? (
                  <div className="bg-destructive/10 rounded-lg p-4 text-center">
                    <p className="text-sm font-medium text-destructive">Sin cargos asignados — La cuenta del acudiente está inactiva.</p>
                    <Button size="sm" className="mt-2 font-bold" onClick={() => openFeeDialog(detailStudent)}>
                      <DollarSign className="h-4 w-4 mr-1" /> Asignar Ahora
                    </Button>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader><TableRow>
                        <TableHead>Concepto</TableHead>
                        <TableHead className="text-right">Debe</TableHead>
                        <TableHead className="text-right">Pagado</TableHead>
                        <TableHead>Estado</TableHead>
                      </TableRow></TableHeader>
                      <TableBody>{chargesInfo.map((c: any) => (
                        <TableRow key={c.id}>
                          <TableCell className="text-sm font-medium">{c.payment_concepts?.name || c.payment_concepts?.code || '-'}</TableCell>
                          <TableCell className="text-right">${Number(c.amount_due).toLocaleString('es-CO')}</TableCell>
                          <TableCell className="text-right">${Number(c.amount_paid).toLocaleString('es-CO')}</TableCell>
                          <TableCell><StatusBadge status={c.status} /></TableCell>
                        </TableRow>
                      ))}</TableBody>
                    </Table>
                  </div>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Assign Fee Dialog */}
      <Dialog open={showFeeDialog} onOpenChange={setShowFeeDialog}>
        <DialogContent>
          <DialogHeader><DialogTitle>Asignar Mensualidad a {feeStudent?.full_name}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="bg-accent rounded-lg p-3 text-sm">
              <p>Estudiante: <strong>{feeStudent?.full_name}</strong></p>
              <p>Documento: <strong>{feeStudent?.document_id}</strong></p>
            </div>

            <div>
              <Label>Monto de mensualidad ($) *</Label>
              <Input
                type="number"
                step="1000"
                min="1"
                value={feeForm.amount}
                onChange={e => setFeeForm({ ...feeForm, amount: e.target.value })}
                className="mt-1"
                placeholder="Ej: 120000"
              />
            </div>

            <div>
              <Label>Concepto específico (individual)</Label>
              <Select value={feeForm.concept_id} onValueChange={v => setFeeForm({ ...feeForm, concept_id: v })}>
                <SelectTrigger className="mt-1"><SelectValue placeholder="Seleccionar concepto" /></SelectTrigger>
                <SelectContent>
                  {concepts.map(c => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex gap-2">
              <Button variant="outline" className="flex-1 font-bold" onClick={assignFee} disabled={!feeForm.concept_id || !feeForm.amount}>
                Asignar 1 Concepto
              </Button>
              <Button className="flex-1 font-bold" onClick={assignAllMonths} disabled={!feeForm.amount}>
                <DollarSign className="h-4 w-4 mr-1" /> Asignar Todos los Meses
              </Button>
            </div>

            <p className="text-xs text-muted-foreground text-center">
              "Asignar Todos los Meses" creará cargos para cada mes del año con el monto indicado. Esto activa la cuenta del acudiente.
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
