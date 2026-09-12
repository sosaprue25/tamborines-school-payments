import { useEffect, useState } from 'react';
import { useGrades } from '@/lib/useGrades';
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
import { Plus, Pencil, Search, Eye, DollarSign, User, GraduationCap, Trash2, UserX, AlertTriangle } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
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
  const [form, setForm] = useState({
    document_type: 'RC',
    document_id: '',
    full_name: '',
    grade_id: '',
    teacher_id: '',
    enrollment_status: 'pendiente'
  });
  const { grades, loading: gradesLoading } = useGrades();
  const [pagosAprobados, setPagosAprobados] = useState<number | null>(null);
const [showGuardianDialog, setShowGuardianDialog] = useState(false);
const [guardianStudent, setGuardianStudent] = useState<any>(null);
const [guardianSearch, setGuardianSearch] = useState('');
const [guardianResults, setGuardianResults] = useState<any[]>([]);
const [guardianSearching, setGuardianSearching] = useState(false);
const [guardianRelationship, setGuardianRelationship] = useState('');
const [showDeleteDialog, setShowDeleteDialog] = useState(false);
const [deletingStudent, setDeletingStudent] = useState<any>(null);
const [deleteLoading, setDeleteLoading] = useState(false);
  // Estado financiero global para la tabla
  const [finanzas, setFinanzas] = useState<Record<string, {
    estado: 'paz' | 'deuda' | 'sin-cargos' | null;
    totales: { facturado: number; pagado: number; saldo: number };
    ultimoMesPagado?: { month: number; year: number } | null;
    siguienteMesPagar?: { month: number; year: number } | null;
    guardianName?: string;
  }>>({});

  useEffect(() => { load(); loadTeachers(); loadConcepts(); }, []);

  const load = async () => {
    const { data } = await supabase
      .from('students')
      .select('*, teachers(full_name), grades(name)')
      .order('full_name');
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

  const handleRetireStudent = async (student: any) => {
    const confirmRetire = window.confirm(
      `¿Seguro que deseas retirar a ${student.full_name}? No se eliminará su historial financiero.`
    );

    if (!confirmRetire) return;

    const { error } = await supabase
      .from('students')
      .update({ enrollment_status: 'retirado' })
      .eq('id', student.id);

    if (error) {
      toast.error(error.message);
      return;
    }

    toast.success('Estudiante retirado correctamente');
    load();
  };

  const openDeleteStudentDialog = (student: any) => {
    setDeletingStudent(student);
    setShowDeleteDialog(true);
  };

  const handleDeleteStudentFull = async () => {
    if (!deletingStudent) return;

    setDeleteLoading(true);

    try {
      const { error } = await supabase.rpc('admin_delete_student_full', {
        p_student_id: deletingStudent.id,
      });

      if (error) throw error;

      toast.success('Estudiante eliminado definitivamente');
      setShowDeleteDialog(false);
      setDeletingStudent(null);
      load();
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setDeleteLoading(false);
    }
  };

  const save = async () => {
    if (!form.document_id.trim() || !form.full_name.trim()) {
      toast.error('Documento y nombre son requeridos');
      return;
    }
    if (!form.grade_id) {
      toast.error('Selecciona un grado');
      return;
    }
    const payload = { ...form, teacher_id: form.teacher_id || null };
    if (editing) {
      const { error } = await supabase.from('students').update(payload).eq('id', editing.id);
      if (error) { toast.error(error.message); return; }
    } else {
      const { error } = await supabase.from('students').insert(payload);
      if (error) { toast.error(error.message); return; }
    }
    toast.success('Guardado');
    setShowEditDialog(false);
    setEditing(null);
    load();
  };

  const openEdit = (item: any) => {
    setEditing(item);
    setForm({
      document_type: item.document_type || 'RC',
      document_id: item.document_id,
      full_name: item.full_name,
      grade_id: item.grade_id || '',
      teacher_id: item.teacher_id || '',
      enrollment_status: item.enrollment_status
    });
    setShowEditDialog(true);
  };

  const openCreate = () => {
    setEditing(null);
    setForm({ document_type: 'RC', document_id: '', full_name: '', grade_id: '', teacher_id: '', enrollment_status: 'pendiente' });
    setShowEditDialog(true);
  };

  const openDetail = async (student: any) => {
    setDetailStudent(student);
    setShowDetailDialog(true);

    const { data: guardians } = await supabase
      .from('student_guardians')
      .select('relationship, user_id, profiles(full_name, email, phone, document_id)')
      .eq('student_id', student.id);
    setGuardianInfo(guardians || []);

    const { data: charges } = await supabase
      .from('student_charges')
      .select('*, payment_concepts(name, code, month, year)')
      .eq('student_id', student.id)
      .order('created_at', { ascending: false });
    setChargesInfo(charges || []);

    const { data: pagos } = await supabase
      .from('payments')
      .select('amount, status')
      .eq('student_id', student.id);
    const totalAprobados = (pagos || [])
      .filter(p => p.status === 'pago_revisado')
      .reduce((s, p) => s + Number(p.amount), 0);
    setPagosAprobados(totalAprobados);
  };

  const openFeeDialog = (student: any) => {
    setFeeStudent(student);
    setFeeForm({ concept_id: '', amount: '' });
    setShowFeeDialog(true);
  };
  const openGuardianDialog = (student: any) => {
  setGuardianStudent(student);
  setGuardianSearch('');
  setGuardianResults([]);
  setGuardianRelationship('');
  setShowGuardianDialog(true);
};

const searchGuardians = async (q: string) => {
  setGuardianSearch(q);
  if (q.length < 2) { setGuardianResults([]); return; }
  setGuardianSearching(true);
  const { data } = await supabase
    .from('profiles')
    .select('id, full_name, document_id, email')
    .or(`full_name.ilike.%${q}%,document_id.ilike.%${q}%`)
    .limit(10);
  setGuardianResults(data || []);
  setGuardianSearching(false);
};

const linkGuardian = async (profile: any) => {
  if (!guardianRelationship) { toast.error('Selecciona el parentesco'); return; }

  // Verificar si ya está vinculado
  const { data: existing } = await supabase
    .from('student_guardians')
    .select('id')
    .eq('student_id', guardianStudent.id)
    .eq('user_id', profile.id)
    .maybeSingle();

  if (existing) { toast.error('Este acudiente ya está vinculado'); return; }

  const { error } = await supabase.from('student_guardians').insert({
    student_id: guardianStudent.id,
    user_id: profile.id,
    relationship: guardianRelationship,
  });

  if (error) { toast.error(error.message); return; }

  toast.success(`${profile.full_name} vinculado como acudiente`);
  setShowGuardianDialog(false);

  // Refrescar detalle si está abierto
  if (detailStudent?.id === guardianStudent.id) openDetail(guardianStudent);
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
    if (error) { toast.error(error.message); return; }

    toast.success(`Mensualidad de $${amount.toLocaleString('es-CO')} asignada a ${feeStudent.full_name}`);
    setShowFeeDialog(false);
    if (detailStudent?.id === feeStudent.id) openDetail(feeStudent);
  };

  const assignAllMonths = async () => {
    if (!feeStudent || !feeForm.amount) {
      toast.error('Ingresa el monto de la mensualidad'); return;
    }
    const amount = Number(feeForm.amount);
    if (amount <= 0) { toast.error('El monto debe ser mayor a 0'); return; }

    const monthConcepts = concepts.filter(c => c.concept_type === 'mensualidad');
    if (monthConcepts.length === 0) { toast.error('No hay conceptos de mensualidad creados'); return; }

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

    if (toInsert.length === 0) { toast.info('Todos los meses ya están asignados'); return; }

    const { error } = await supabase.from('student_charges').insert(toInsert);
    if (error) { toast.error(error.message); return; }

    toast.success(`${toInsert.length} meses asignados a ${feeStudent.full_name} con $${amount.toLocaleString('es-CO')} c/u`);
    setShowFeeDialog(false);
    if (detailStudent?.id === feeStudent.id) openDetail(feeStudent);
  };

  const normalizedSearch = search.trim().toLowerCase();

  const filtered = items.filter(i => {
    const matchesSearch =
      i.full_name?.toLowerCase().includes(normalizedSearch) ||
      i.document_id?.toLowerCase().includes(normalizedSearch);

    if (!normalizedSearch) {
      return i.enrollment_status !== 'retirado';
    }

    return matchesSearch;
  });

  useEffect(() => {
    let ignore = false;
    async function fetchAllFinanzas() {
      const results: typeof finanzas = {};

      const normalizedSearch = search.trim().toLowerCase();

      for (const s of items) {
        const matchesSearch =
          s.full_name?.toLowerCase().includes(normalizedSearch) ||
          s.document_id?.toLowerCase().includes(normalizedSearch);

        if (!normalizedSearch && s.enrollment_status === 'retirado') continue;

        if (normalizedSearch && !matchesSearch) continue;

        const { data: charges } = await supabase
          .from('student_charges')
          .select('*, payment_concepts(month, year)')
          .eq('student_id', s.id);

        const { data: payments } = await supabase
          .from('payments')
          .select('amount, status')
          .eq('student_id', s.id);

        if (!charges) {
          results[s.id] = {
            estado: null,
            totales: { facturado: 0, pagado: 0, saldo: 0 },
            ultimoMesPagado: null,
            siguienteMesPagar: null,
            guardianName: '-'
          };
          continue;
        }

        // Ordenar cargos por año/mes (enero primero)
        const sortedCharges = [...charges].sort((a, b) => {
          const ay = a.payment_concepts?.year || 0;
          const by = b.payment_concepts?.year || 0;
          if (ay !== by) return ay - by;
          const am = a.payment_concepts?.month || 0;
          const bm = b.payment_concepts?.month || 0;
          return am - bm;
        });

        const totalDue = sortedCharges.reduce((sum, c) => sum + Number(c.amount_due), 0);
        const totalPaid = sortedCharges.reduce((sum, c) => sum + Number(c.amount_paid), 0);

        const pagosAprobadosTotal = (payments || [])
          .filter(p => p.status === 'pago_revisado')
          .reduce((s, p) => s + Number(p.amount), 0);

        const totalPaidFinal = Math.max(totalPaid, pagosAprobadosTotal);

        // Calcular último mes pagado y siguiente a pagar
        let acumulado = 0;
        let ultimoMesPagado: { month: number; year: number } | null = null;
        let siguienteMesPagar: { month: number; year: number } | null = null;

        for (let i = 0; i < sortedCharges.length; i++) {
          acumulado += Number(sortedCharges[i].amount_due);
          if (totalPaidFinal >= acumulado) {
            ultimoMesPagado = sortedCharges[i].payment_concepts;
          } else {
            if (siguienteMesPagar === null) {
              siguienteMesPagar = sortedCharges[i].payment_concepts;
            }
          }
        }

        // Si pagó todos los cargos, el siguiente es el mes posterior al último cargo
        if (!siguienteMesPagar && sortedCharges.length > 0 && ultimoMesPagado) {
          const last = sortedCharges[sortedCharges.length - 1].payment_concepts;
          if (last) {
            let nextMonth = last.month + 1;
            let nextYear = last.year;
            if (nextMonth > 12) { nextMonth = 1; nextYear++; }
            siguienteMesPagar = { month: nextMonth, year: nextYear };
          }
        }

        // Si no hay ningún cargo cubierto, el primero es el siguiente a pagar
        if (!siguienteMesPagar && sortedCharges.length > 0) {
          siguienteMesPagar = sortedCharges[0].payment_concepts;
        }

        const now = new Date();
        const currentMonth = now.getMonth() + 1;
        const currentYear = now.getFullYear();

        const cargoMesActual = sortedCharges.find(c =>
          c.payment_concepts?.month === currentMonth && c.payment_concepts?.year === currentYear
        );

        let cubiertoMesActual = false;
        if (cargoMesActual) {
          let acumulado2 = 0;
          for (let i = 0; i < sortedCharges.length; i++) {
            acumulado2 += Number(sortedCharges[i].amount_due);
            if (sortedCharges[i].id === cargoMesActual.id) {
              cubiertoMesActual = totalPaidFinal >= acumulado2;
              break;
            }
          }
        }

        const balance = totalDue - totalPaidFinal;
        let estado: 'paz' | 'deuda' | 'sin-cargos';
        if (totalDue === 0) estado = 'sin-cargos';
        else if (cubiertoMesActual || (balance <= 0 && totalDue > 0)) estado = 'paz';
        else estado = 'deuda';

        results[s.id] = {
          estado,
          totales: { facturado: totalDue, pagado: totalPaidFinal, saldo: Math.max(0, balance) },
          ultimoMesPagado,
          siguienteMesPagar,
          guardianName: '-'
        };
      }

      if (!ignore) setFinanzas(results);
    }

    fetchAllFinanzas();
    return () => { ignore = true; };
  }, [items, search]);

  if (loading) return (
    <div className="flex items-center justify-center p-12">
      <div className="h-8 w-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="space-y-6">

      {/* Header */}
      <PageHeader title="Estudiantes" subtitle="Administra los estudiantes y su estado financiero" icon={GraduationCap}>
        <Button onClick={openCreate} className="font-bold">
          <Plus className="mr-2 h-4 w-4" /> Nuevo Estudiante
        </Button>
      </PageHeader>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Buscar por nombre o documento..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tipo Doc</TableHead>
                  <TableHead>Documento</TableHead>
                  <TableHead>Nombre</TableHead>
                  <TableHead>Grado</TableHead>
                  <TableHead>Acudiente</TableHead>
                  <TableHead className="text-right">Facturado</TableHead>
                  <TableHead className="text-right">Pagado</TableHead>
                  <TableHead className="text-right">Pendiente</TableHead>
                  <TableHead>Último mes pagado</TableHead>
                  <TableHead>Siguiente a pagar</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead>Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map(s => {
                  const fin = finanzas[s.id] || {
                    estado: null,
                    totales: { facturado: 0, pagado: 0, saldo: 0 },
                    ultimoMesPagado: null,
                    siguienteMesPagar: null,
                    guardianName: '-'
                  };
                  return (
                    <TableRow key={s.id}>
                      <TableCell className="text-xs font-mono">{s.document_type || 'RC'}</TableCell>
                      <TableCell>{s.document_id}</TableCell>
                    <TableCell className="font-medium">
                      <div className="flex flex-col">
                        <span>{s.full_name}</span>
                        {s.enrollment_status === 'retirado' && (
                          <span className="text-xs text-destructive font-bold">Retirado</span>
                        )}
                      </div>
                    </TableCell>
                      <TableCell>{s.grades?.name || '-'}</TableCell>
                      <TableCell className="text-sm">{fin.guardianName}</TableCell>
                      <TableCell className="text-right">${fin.totales.facturado.toLocaleString('es-CO')}</TableCell>
                      <TableCell className="text-right text-primary font-medium">${fin.totales.pagado.toLocaleString('es-CO')}</TableCell>
                      <TableCell className="text-right font-medium">${fin.totales.saldo.toLocaleString('es-CO')}</TableCell>
                      <TableCell>
                        {fin.ultimoMesPagado
                          ? `${fin.ultimoMesPagado.month.toString().padStart(2, '0')}/${fin.ultimoMesPagado.year}`
                          : '-'}
                      </TableCell>
                      <TableCell>
                        {fin.siguienteMesPagar
                          ? `${fin.siguienteMesPagar.month.toString().padStart(2, '0')}/${fin.siguienteMesPagar.year}`
                          : '-'}
                      </TableCell>
                      <TableCell>
                        {fin.estado === 'paz' && <span className="font-extrabold text-primary text-sm">Paz y Salvo</span>}
                        {fin.estado === 'deuda' && <span className="font-extrabold text-destructive text-sm">Con Deuda</span>}
                        {fin.estado === 'sin-cargos' && <span className="font-bold text-muted-foreground text-sm">Sin cargos</span>}
                        {fin.estado === null && <span className="text-muted-foreground text-xs">Cargando...</span>}
                      </TableCell>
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
                          <Button size="sm" variant="outline" onClick={() => handleRetireStudent(s)} title="Retirar estudiante" className="bg-amber-50 border-amber-200 hover:bg-amber-100">
                            <UserX className="h-4 w-4" />
                          </Button>
                          <Button size="sm" variant="destructive" onClick={() => openDeleteStudentDialog(s)} title="Eliminar definitivamente">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* ── Edit / Create Dialog ─────────────────────────────── */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? 'Editar' : 'Nuevo'} Estudiante</DialogTitle>
          </DialogHeader>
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
            <div>
              <Label>Documento *</Label>
              <Input value={form.document_id} onChange={e => setForm({ ...form, document_id: e.target.value })} className="mt-1" />
            </div>
            <div>
              <Label>Nombre completo *</Label>
              <Input value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} className="mt-1" />
            </div>
            <div>
              <Label>Grado *</Label>
              <Select
                value={form.grade_id}
                onValueChange={v => setForm({ ...form, grade_id: v })}
                disabled={gradesLoading}
              >
                <SelectTrigger className="mt-1"><SelectValue placeholder="Selecciona un grado" /></SelectTrigger>
                <SelectContent>
                  {grades.map((g: any) => (
                    <SelectItem key={g.id} value={g.id}>{g.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Profesora</Label>
              <Select value={form.teacher_id || 'none'} onValueChange={v => setForm({ ...form, teacher_id: v === 'none' ? '' : v })}>
                <SelectTrigger className="mt-1"><SelectValue placeholder="Seleccionar" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Sin asignar</SelectItem>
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

      {/* ── Detail Modal ─────────────────────────────────────── */}
      <Dialog open={showDetailDialog} onOpenChange={setShowDetailDialog}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <GraduationCap className="h-5 w-5 text-primary" /> Detalle del Estudiante
            </DialogTitle>
          </DialogHeader>

          {detailStudent && (
            <div className="space-y-5">

              {/* Información del estudiante */}
              <div className="bg-accent rounded-lg p-4 space-y-2">
                <h3 className="font-bold text-accent-foreground flex items-center gap-2">
                  <GraduationCap className="h-4 w-4" /> Información del Estudiante
                </h3>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <p>Tipo Doc: <strong>{detailStudent.document_type || 'RC'}</strong></p>
                  <p>Documento: <strong>{detailStudent.document_id}</strong></p>
                  <p>Nombre: <strong>{detailStudent.full_name}</strong></p>
                  <p>Grado: <strong>{detailStudent.grades?.name || 'Sin asignar'}</strong></p>
                  <p>Profesora: <strong>{detailStudent.teachers?.full_name || 'Sin asignar'}</strong></p>
                  <p>Estado: <StatusBadge status={detailStudent.enrollment_status} /></p>
                </div>
              </div>

              <Separator />

              {/* Acudiente(s) */}
              <div>
                <h3 className="font-bold text-foreground flex items-center gap-2 mb-3">
                  <User className="h-4 w-4" /> Acudiente(s)
                </h3>
                {guardianInfo.length === 0 ? (
  <div className="bg-muted rounded-lg p-4 text-center space-y-2">
    <p className="text-muted-foreground text-sm">Sin acudiente vinculado.</p>
    <Button size="sm" variant="outline" onClick={() => openGuardianDialog(detailStudent)}>
      <User className="h-4 w-4 mr-1" /> Vincular Acudiente
    </Button>
  </div>
) : (
  <>
    {guardianInfo.map((g: any, i: number) => (
      <div key={i} className="bg-muted rounded-lg p-4 space-y-1 text-sm mb-2">
        <p>Nombre: <strong>{g.profiles?.full_name || '-'}</strong></p>
        <p>Cédula: <strong>{g.profiles?.document_id || '-'}</strong></p>
        <p>Correo: <strong>{g.profiles?.email || '-'}</strong></p>
        <p>Teléfono: <strong>{g.profiles?.phone || '-'}</strong></p>
        <p>Parentesco: <strong>{g.relationship || '-'}</strong></p>
      </div>
    ))}
    <Button size="sm" variant="outline" onClick={() => openGuardianDialog(detailStudent)} className="mt-1">
      <Plus className="h-4 w-4 mr-1" /> Agregar otro acudiente
    </Button>
  </>
)}
              </div>

              <Separator />

              {/* Resumen financiero */}
              {(() => {
                const sortedCharges = [...chargesInfo].sort((a, b) => {
                  const ay = a.payment_concepts?.year || 0;
                  const by = b.payment_concepts?.year || 0;
                  if (ay !== by) return ay - by;
                  const am = a.payment_concepts?.month || 0;
                  const bm = b.payment_concepts?.month || 0;
                  return am - bm;
                });

                const totalDue = sortedCharges.reduce((sum, c) => sum + Number(c.amount_due), 0);
                const totalPaid = sortedCharges.reduce((sum, c) => sum + Number(c.amount_paid), 0);
                const totalPaidFinal = pagosAprobados !== null ? Math.max(totalPaid, pagosAprobados) : totalPaid;

                const now = new Date();
                const currentMonth = now.getMonth() + 1;
                const currentYear = now.getFullYear();

                const cargoMesActual = sortedCharges.find(c =>
                  c.payment_concepts?.month === currentMonth && c.payment_concepts?.year === currentYear
                );

                let cubiertoMesActual = false;
                if (cargoMesActual) {
                  let acumulado = 0;
                  for (let i = 0; i < sortedCharges.length; i++) {
                    acumulado += Number(sortedCharges[i].amount_due);
                    if (sortedCharges[i].id === cargoMesActual.id) {
                      cubiertoMesActual = totalPaidFinal >= acumulado;
                      break;
                    }
                  }
                }

                const balance = totalDue - totalPaidFinal;
                let estado: 'paz' | 'deuda' | 'sin-cargos';
                if (totalDue === 0) estado = 'sin-cargos';
                else if (cubiertoMesActual || (balance <= 0 && totalDue > 0)) estado = 'paz';
                else estado = 'deuda';

                return (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <Card>
                      <CardContent className="p-4 text-center">
                        <p className="text-xs text-muted-foreground font-medium">Total Facturado</p>
                        <p className="text-2xl font-extrabold mt-1">${totalDue.toLocaleString('es-CO')}</p>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardContent className="p-4 text-center">
                        <p className="text-xs text-muted-foreground font-medium">Total Pagado</p>
                        <p className="text-2xl font-extrabold text-primary mt-1">${totalPaidFinal.toLocaleString('es-CO')}</p>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardContent className="p-4 text-center">
                        <p className="text-xs text-muted-foreground font-medium">Saldo Pendiente</p>
                        <p className="text-2xl font-extrabold mt-1">${Math.max(0, balance).toLocaleString('es-CO')}</p>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardContent className="p-4 text-center">
                        <p className="text-xs text-muted-foreground font-medium">Estado</p>
                        <div className="flex items-center justify-center mt-2">
                          {estado === 'paz' && <span className="font-extrabold text-primary text-sm">Paz y Salvo</span>}
                          {estado === 'sin-cargos' && <span className="font-bold text-muted-foreground text-sm">Sin cargos</span>}
                          {estado === 'deuda' && <span className="font-extrabold text-destructive text-sm">Con Deuda</span>}
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                );
              })()}

              <Separator />

              {/* Cargos asignados */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-bold text-foreground flex items-center gap-2">
                    <DollarSign className="h-4 w-4" /> Cargos Asignados
                  </h3>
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
                      <TableHeader>
                        <TableRow>
                          <TableHead>Concepto</TableHead>
                          <TableHead className="text-right">Debe</TableHead>
                          <TableHead className="text-right">Pagado</TableHead>
                          <TableHead>Estado</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {[...chargesInfo]
                          .sort((a, b) => {
                            const ay = a.payment_concepts?.year || 0;
                            const by = b.payment_concepts?.year || 0;
                            if (ay !== by) return ay - by;
                            const am = a.payment_concepts?.month || 0;
                            const bm = b.payment_concepts?.month || 0;
                            return am - bm;
                          })
                          .map((c: any) => (
                            <TableRow key={c.id}>
                              <TableCell className="text-sm font-medium">{c.payment_concepts?.name || c.payment_concepts?.code || '-'}</TableCell>
                              <TableCell className="text-right">${Number(c.amount_due).toLocaleString('es-CO')}</TableCell>
                              <TableCell className="text-right">${Number(c.amount_paid).toLocaleString('es-CO')}</TableCell>
                              <TableCell><StatusBadge status={c.status} /></TableCell>
                            </TableRow>
                          ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </div>

            </div>
          )}
        </DialogContent>
        
      </Dialog>

      {/* ── Link Guardian Dialog ─────────────────────────────── */}
<Dialog open={showGuardianDialog} onOpenChange={setShowGuardianDialog}>
  <DialogContent>
    <DialogHeader>
      <DialogTitle>Vincular Acudiente a {guardianStudent?.full_name}</DialogTitle>
    </DialogHeader>
    <div className="space-y-4">

      <div>
        <Label>Buscar por nombre o cédula</Label>
        <div className="relative mt-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Ej: María López o 1234567..."
            value={guardianSearch}
            onChange={e => searchGuardians(e.target.value)}
          />
        </div>
      </div>

      {guardianSearching && (
        <p className="text-sm text-muted-foreground text-center">Buscando...</p>
      )}

      {guardianResults.length > 0 && (
        <div className="border rounded-lg divide-y max-h-52 overflow-y-auto">
          {guardianResults.map(p => (
            <div
              key={p.id}
              className="flex items-center justify-between px-3 py-2.5 hover:bg-muted/50 cursor-pointer"
              onClick={() => {
                setGuardianSearch(p.full_name);
                setGuardianResults([]);
                // Guardar selección temporalmente en el search
                setGuardianResults([p]);
              }}
            >
              <div>
                <p className="text-sm font-medium">{p.full_name}</p>
                <p className="text-xs text-muted-foreground">{p.document_id} · {p.email}</p>
              </div>
              <Button
                size="sm"
                variant="outline"
                disabled={!guardianRelationship}
                onClick={e => { e.stopPropagation(); linkGuardian(p); }}
              >
                Vincular
              </Button>
            </div>
          ))}
        </div>
      )}

      {guardianSearch.length >= 2 && !guardianSearching && guardianResults.length === 0 && (
        <p className="text-sm text-muted-foreground text-center py-2">
          No se encontraron usuarios con ese nombre o cédula.
        </p>
      )}

      <div>
        <Label>Parentesco *</Label>
        <Select value={guardianRelationship} onValueChange={setGuardianRelationship}>
          <SelectTrigger className="mt-1"><SelectValue placeholder="Seleccionar parentesco" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="padre">Padre</SelectItem>
            <SelectItem value="madre">Madre</SelectItem>
            <SelectItem value="abuelo">Abuelo/a</SelectItem>
            <SelectItem value="tio">Tío/a</SelectItem>
            <SelectItem value="hermano">Hermano/a</SelectItem>
            <SelectItem value="acudiente">Acudiente</SelectItem>
            <SelectItem value="otro">Otro</SelectItem>
          </SelectContent>
        </Select>
        {!guardianRelationship && guardianResults.length > 0 && (
          <p className="text-xs text-amber-600 mt-1">Selecciona el parentesco antes de vincular.</p>
        )}
      </div>

    </div>
  </DialogContent>
</Dialog>

      {/* ── Delete Student Dialog ──────────────────────────────── */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" />
              Eliminar estudiante definitivamente
            </DialogTitle>
          </DialogHeader>

          {deletingStudent && (
            <div className="space-y-4">
              <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm space-y-2">
                <p>
                  Vas a eliminar definitivamente a:
                </p>
                <p>
                  <strong>Nombre:</strong> {deletingStudent.full_name}
                </p>
                <p>
                  <strong>Documento:</strong> {deletingStudent.document_id}
                </p>
                <p className="font-bold text-destructive">
                  Esta acción no se puede deshacer.
                </p>
                <p className="text-muted-foreground">
                  Se eliminarán pagos, cargos, vínculos con acudientes, matrículas e historial relacionado.
                </p>
              </div>

              <div className="flex gap-2 justify-end">
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowDeleteDialog(false);
                    setDeletingStudent(null);
                  }}
                  disabled={deleteLoading}
                >
                  Cancelar
                </Button>

                <Button
                  variant="destructive"
                  onClick={handleDeleteStudentFull}
                  disabled={deleteLoading}
                >
                  {deleteLoading ? 'Eliminando...' : 'Sí, eliminar definitivamente'}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ── Assign Fee Dialog ────────────────────────────────── */}
      <Dialog open={showFeeDialog} onOpenChange={setShowFeeDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Asignar Mensualidad a {feeStudent?.full_name}</DialogTitle>
          </DialogHeader>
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
              <Button
                variant="outline"
                className="flex-1 font-bold"
                onClick={assignFee}
                disabled={!feeForm.concept_id || !feeForm.amount}
              >
                Asignar 1 Concepto
              </Button>
              <Button
                className="flex-1 font-bold"
                onClick={assignAllMonths}
                disabled={!feeForm.amount}
              >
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