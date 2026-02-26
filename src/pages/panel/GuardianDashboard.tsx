import { useEffect, useState } from 'react';
import { useGrades } from '@/lib/useGrades';
import { useRoles } from '@/hooks/useRoles';

import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';

import { useToast } from '@/components/ui/use-toast';

import { Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { StatusBadge } from '@/components/StatusBadge';
import { Upload, GraduationCap, CheckCircle, AlertCircle, Clock } from 'lucide-react';
import { DataAuthorizationModal } from '@/components/DataAuthorizationModal';
import type { StudentCharge, Payment } from '@/lib/types';
import logoTamborines from '@/assets/logo-tamborines.jpg';

export default function GuardianDashboard() {
  const { toast } = useToast();
  const { user } = useAuth();
  const { isSuperAdmin } = useRoles();
  const [students, setStudents] = useState<any[]>([]);
  const [charges, setCharges] = useState<StudentCharge[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [activated, setActivated] = useState(false);
  const [showAddStudent, setShowAddStudent] = useState(false);
  const [addForm, setAddForm] = useState({ document_type: '', document_id: '', full_name: '', grade_id: '' });
  const [showConsentModal, setShowConsentModal] = useState(false);
  const [consentLoading, setConsentLoading] = useState(true);
  const { grades } = useGrades();
  const [addLoading, setAddLoading] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  // Agregar estudiante y asociar al acudiente
  const handleAddStudent = async () => {
    if (!addForm.document_type || !addForm.document_id || !addForm.full_name) {
      toast({ title: 'Completa todos los campos obligatorios', variant: 'destructive' });
      return;
    }
    setAddLoading(true);
    try {
      // 1. Crear estudiante
      const studentData: any = {
        document_type: addForm.document_type,
        document_id: addForm.document_id,
        full_name: addForm.full_name,
        grade_id: addForm.grade_id || 3, // Usar grado 3 por defecto
      };
      
      const { data: student, error: sErr } = await supabase
        .from('students')
        .insert(studentData)
        .select()
        .maybeSingle();
      if (sErr || !student) throw new Error('No se pudo crear el estudiante');
      // 2. Asociar al acudiente
      const { error: gErr } = await supabase.from('student_guardians').insert({
        student_id: student.id,
        user_id: user.id,
        relationship: 'Acudiente'
      });
      if (gErr) throw new Error('No se pudo asociar el estudiante');
      toast({ title: 'Estudiante agregado correctamente', variant: 'default' });
      setShowAddStudent(false);
      setAddForm({ document_type: '', document_id: '', full_name: '', grade_id: '' });
      loadData();
    } catch (e: any) {
      toast({ title: e.message || 'Error al agregar estudiante', variant: 'destructive' });
    } finally {
      setAddLoading(false);
    }
  };

  useEffect(() => { if (user) loadData(); }, [user]);

  const checkConsent = async () => {
    if (!user) return;
    
    try {
      const { data } = await supabase
        .from('user_consents')
        .select('id, accepted')
        .eq('user_id', user.id)
        .eq('consent_type', 'data_authorization')
        .maybeSingle();
      
      // Si no hay registro de consentimiento o no fue aceptado, mostrar modal
      if (!data || !data.accepted) {
        setShowConsentModal(true);
      }
    } catch (error) {
      console.error('Error checking consent:', error);
    } finally {
      setConsentLoading(false);
    }
  };

  useEffect(() => {
    if (user && !isSuperAdmin) {
      checkConsent();
    } else if (isSuperAdmin) {
      setConsentLoading(false);
    }
  }, [user, isSuperAdmin]);

  const loadData = async () => {
    // Super admins always have access
    if (isSuperAdmin) {
      setActivated(true);
    }
    const { data: links } = await supabase
      .from('student_guardians')
      .select('relationship, students(*, teachers(full_name))')
      .eq('user_id', user!.id);

    const studentList = links?.map((l: any) => ({ ...l.students, relationship: l.relationship })) || [];
    setStudents(studentList);

    if (studentList.length > 0) {
      const ids = studentList.map((s: any) => s.id);
      const [cRes, pRes] = await Promise.all([
        supabase.from('student_charges').select('*, payment_concepts(name, code, concept_type, month, year)').in('student_id', ids),
        supabase.from('payments').select('*, payment_concepts(name)').in('student_id', ids).order('created_at', { ascending: false }),
      ]);
      const chargeList = cRes.data || [];
      setCharges(chargeList);
      setPayments(pRes.data || []);
      // Account is activated if at least one charge has been assigned by admin
      setActivated(chargeList.length > 0);
    }
    setLoading(false);
  };

  const handleConsent = async (accepted: boolean) => {
    if (!user) return;
    
    try {
      // Verificar si ya existe un registro
      const { data: existing } = await supabase
        .from('user_consents')
        .select('id')
        .eq('user_id', user.id)
        .eq('consent_type', 'data_authorization')
        .maybeSingle();

      if (existing) {
        // Actualizar registro existente
        await supabase
          .from('user_consents')
          .update({
            accepted,
            accepted_at: new Date().toISOString(),
          })
          .eq('id', existing.id);
      } else {
        // Crear nuevo registro
        await supabase
          .from('user_consents')
          .insert({
            user_id: user.id,
            consent_type: 'data_authorization',
            accepted,
            accepted_at: new Date().toISOString(),
          });
      }

      if (accepted) {
        toast({ title: 'Consentimiento guardado exitosamente', variant: 'default' });
        setShowConsentModal(false);
      } else {
        toast({ title: 'Has rechazado los términos. No podrás usar la plataforma.', variant: 'destructive' });
      }
    } catch (error: any) {
      toast({ title: error.message || 'Error al guardar consentimiento', variant: 'destructive' });
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center p-12"><div className="h-8 w-8 border-4 border-primary border-t-transparent rounded-full animate-spin" /></div>;
  }

  // Mostrar modal de consentimiento si es necesario
  if (consentLoading) {
    return <div className="flex items-center justify-center p-12"><div className="h-8 w-8 border-4 border-primary border-t-transparent rounded-full animate-spin" /></div>;
  }

  if (showConsentModal) {
    return (
      <>
        <DataAuthorizationModal 
          open={showConsentModal} 
          userId={user!.id} 
          onConsent={handleConsent}
        />
      </>
    );
  }

  // Not activated - show waiting screen
  if (!activated) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Card className="max-w-md w-full text-center">
          <CardContent className="py-12 space-y-4">
            <img src={logoTamborines} alt="Tamborines" className="h-20 w-20 mx-auto rounded-2xl object-cover shadow" />
            <Clock className="h-12 w-12 text-warning mx-auto" />
            <h2 className="text-xl font-extrabold">Cuenta Pendiente de Activación</h2>
            <p className="text-muted-foreground text-sm">
              Tu registro fue recibido exitosamente. El administrador debe asignarte el valor de la mensualidad antes de que puedas acceder a la plataforma.
            </p>
            <p className="text-muted-foreground text-sm font-medium">
              Por favor espera a que el administrador active tu cuenta.
            </p>
            <Button variant="outline" onClick={() => loadData()} className="mt-4">
              Verificar estado
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Ordenar los cargos por mes y año
  const sortedCharges = [...charges].sort((a, b) => {
    const ay = a.payment_concepts?.year || 0;
    const by = b.payment_concepts?.year || 0;
    if (ay !== by) return ay - by;
    const am = a.payment_concepts?.month || 0;
    const bm = b.payment_concepts?.month || 0;
    return am - bm;
  });

  // Calcular el estado paz y salvo considerando pagos adelantados y el mes actual
  let totalDue = 0;
  let totalPaid = 0;
  let pazYSalvo = false;
  let nextUnpaidIndex = -1;
  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();
  for (let i = 0; i < sortedCharges.length; i++) {
    totalDue += Number(sortedCharges[i].amount_due);
    totalPaid += Number(sortedCharges[i].amount_paid);
    if (Number(sortedCharges[i].amount_paid) < Number(sortedCharges[i].amount_due) && nextUnpaidIndex === -1) {
      nextUnpaidIndex = i;
    }
  }
  // Sumar pagos aprobados (pago_revisado) que no estén reflejados en amount_paid
  const pagosAprobados = payments.filter(p => p.status === 'pago_revisado');
  let pagosAprobadosTotal = pagosAprobados.reduce((s, p) => s + Number(p.amount), 0);
  totalPaid = Math.max(totalPaid, pagosAprobadosTotal);
  const balance = totalDue - totalPaid;

  // Buscar el cargo del mes actual
  const cargoMesActual = sortedCharges.find(c => c.payment_concepts?.month === currentMonth && c.payment_concepts?.year === currentYear);
  let cubiertoMesActual = false;
  if (cargoMesActual) {
    // Sumar pagos hasta el cargo del mes actual
    let acumulado = 0;
    for (let i = 0; i < sortedCharges.length; i++) {
      acumulado += Number(sortedCharges[i].amount_due);
      if (sortedCharges[i].id === cargoMesActual.id) {
        cubiertoMesActual = totalPaid >= acumulado;
        break;
      }
    }
  }

  // Si el total pagado cubre el mes actual, paz y salvo
  pazYSalvo = cubiertoMesActual || (balance <= 0 && totalDue > 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <h1 className="text-2xl font-extrabold">Mi Panel</h1>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setShowAddStudent(true)} className="font-bold">+ Agregar Alumno</Button>
          <Link to="/panel/subir-comprobante">
            <Button className="font-bold"><Upload className="h-4 w-4 mr-2" /> Subir Comprobante</Button>
          </Link>
        </div>
      </div>

      {/* Modal para agregar alumno */}
      <Dialog open={showAddStudent} onOpenChange={setShowAddStudent}>
        <DialogContent>
          <DialogHeader><DialogTitle>Agregar Nuevo Alumno</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Tipo de documento *</Label>
              <Select value={addForm.document_type} onValueChange={v => setAddForm(f => ({ ...f, document_type: v }))}>
                <SelectTrigger className="mt-1"><SelectValue placeholder="Seleccionar tipo" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="RC">Registro Civil</SelectItem>
                  <SelectItem value="TI">Tarjeta de Identidad</SelectItem>
                  <SelectItem value="NUIP">NUIP</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Número de documento *</Label>
              <Input value={addForm.document_id} onChange={e => setAddForm(f => ({ ...f, document_id: e.target.value }))} className="mt-1" />
            </div>
            <div>
              <Label>Nombre completo *</Label>
              <Input value={addForm.full_name} onChange={e => setAddForm(f => ({ ...f, full_name: e.target.value }))} className="mt-1" />
            </div>
            <div>
              <Label>Grado</Label>
              <select
                className="border rounded px-2 py-1 text-sm mt-1 w-full"
                value={addForm.grade_id}
                onChange={e => setAddForm(f => ({ ...f, grade_id: e.target.value }))}
              >
                <option value="">Selecciona un grado...</option>
                {grades.map(g => (
                  <option key={g.id} value={g.id}>{g.name}</option>
                ))}
              </select>
            </div>
            <Button onClick={handleAddStudent} className="w-full font-bold" disabled={addLoading}>{addLoading ? 'Agregando...' : 'Agregar Alumno'}</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Selector de estudiante y botón agregar */}
      <div className="flex flex-wrap gap-2 items-center mb-2">
        {students.map((student: any) => (
          <Button
            key={student.id}
            variant={selectedStudentId === student.id ? 'default' : 'outline'}
            onClick={() => setSelectedStudentId(student.id)}
            className="font-bold"
          >
            <GraduationCap className="h-4 w-4 mr-1" /> {student.full_name}
          </Button>
        ))}
        <Button variant="outline" onClick={() => setShowAddStudent(true)} className="font-bold ml-2">+ Agregar Alumno</Button>
      </div>

      {/* Mostrar info del estudiante seleccionado */}
      {students.length > 0 && (
        <>
          {(() => {
            const student = students.find(s => s.id === selectedStudentId) || students[0];
            if (!selectedStudentId) setSelectedStudentId(student.id);
            return (
              <Card key={student.id} className="border-l-4 border-l-primary mb-4">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-3">
                      <GraduationCap className="h-7 w-7 text-primary" />
                      <div>
                        <CardTitle className="text-lg">{student.full_name}</CardTitle>
                        <p className="text-sm text-muted-foreground">Doc: {student.document_id} · Grado: {grades.find(g => g.id === student.grade_id)?.name || 'Sin asignar'}</p>
                      </div>
                    </div>
                    <StatusBadge status={student.enrollment_status} />
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    Profesora: <strong>{student.teachers?.full_name || 'Sin asignar'}</strong> · Parentesco: <strong>{student.relationship}</strong>
                  </p>
                </CardContent>
              </Card>
            );
          })()}
        </>
      )}

      {/* Financial Summary solo del estudiante seleccionado */}
      {students.length > 0 && (() => {
        const student = students.find(s => s.id === selectedStudentId) || students[0];
        // Filtrar cargos y pagos de este estudiante
        const studentCharges = sortedCharges.filter(c => c.student_id === student.id);
        const studentPayments = payments.filter(p => p.student_id === student.id);
        // Calcular totales
        let totalDue = 0;
        let totalPaid = 0;
        let pazYSalvo = false;
        let nextUnpaidIndex = -1;
        const now = new Date();
        const currentMonth = now.getMonth() + 1;
        const currentYear = now.getFullYear();
        for (let i = 0; i < studentCharges.length; i++) {
          totalDue += Number(studentCharges[i].amount_due);
          totalPaid += Number(studentCharges[i].amount_paid);
          if (Number(studentCharges[i].amount_paid) < Number(studentCharges[i].amount_due) && nextUnpaidIndex === -1) {
            nextUnpaidIndex = i;
          }
        }
        const pagosAprobados = studentPayments.filter(p => p.status === 'pago_revisado');
        let pagosAprobadosTotal = pagosAprobados.reduce((s, p) => s + Number(p.amount), 0);
        totalPaid = Math.max(totalPaid, pagosAprobadosTotal);
        const balance = totalDue - totalPaid;
        // Buscar el cargo del mes actual
        const cargoMesActual = studentCharges.find(c => c.payment_concepts?.month === currentMonth && c.payment_concepts?.year === currentYear);
        let cubiertoMesActual = false;
        if (cargoMesActual) {
          let acumulado = 0;
          for (let i = 0; i < studentCharges.length; i++) {
            acumulado += Number(studentCharges[i].amount_due);
            if (studentCharges[i].id === cargoMesActual.id) {
              cubiertoMesActual = totalPaid >= acumulado;
              break;
            }
          }
        }
        pazYSalvo = cubiertoMesActual || (balance <= 0 && totalDue > 0);
        return (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
            <Card><CardContent className="p-4 text-center">
              <p className="text-xs text-muted-foreground font-medium">Total Facturado</p>
              <p className="text-2xl font-extrabold mt-1">${totalDue.toLocaleString('es-CO')}</p>
            </CardContent></Card>
            <Card><CardContent className="p-4 text-center">
              <p className="text-xs text-muted-foreground font-medium">Total Pagado</p>
              <p className="text-2xl font-extrabold text-primary mt-1">${totalPaid.toLocaleString('es-CO')}</p>
            </CardContent></Card>
            <Card><CardContent className="p-4 text-center">
              <p className="text-xs text-muted-foreground font-medium">Saldo Pendiente</p>
              <p className="text-2xl font-extrabold mt-1">${Math.max(0, balance).toLocaleString('es-CO')}</p>
            </CardContent></Card>
            <Card><CardContent className="p-4 text-center">
              <p className="text-xs text-muted-foreground font-medium">Estado</p>
              <div className="flex items-center justify-center gap-1.5 mt-2">
                {pazYSalvo ? (
                  <><CheckCircle className="h-5 w-5 text-primary" /><span className="font-extrabold text-primary text-sm">Paz y Salvo</span></>
                ) : totalDue === 0 ? (
                  <span className="font-bold text-muted-foreground text-sm">Sin cargos</span>
                ) : (
                  <><AlertCircle className="h-5 w-5 text-destructive" /><span className="font-extrabold text-destructive text-sm">Con Deuda</span></>
                )}
              </div>
            </CardContent></Card>
          </div>
        );
      })()}

      {/* Charges solo del estudiante seleccionado */}
      {students.length > 0 && (() => {
        const student = students.find(s => s.id === selectedStudentId) || students[0];
        const studentCharges = sortedCharges.filter(c => c.student_id === student.id);
        return (
          <Card>
            <CardHeader><CardTitle>Mis Conceptos Asignados</CardTitle></CardHeader>
            <CardContent>
              {studentCharges.length === 0 ? (
                <p className="text-muted-foreground text-center py-6">No hay conceptos asignados aún.</p>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Concepto</TableHead>
                        <TableHead>Mes/Año</TableHead>
                        <TableHead>Estado</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {studentCharges.map(c => (
                        <TableRow key={c.id}>
                          <TableCell className="font-medium">{c.payment_concepts?.name || '-'}</TableCell>
                          <TableCell>
                            {c.payment_concepts?.month && c.payment_concepts?.year
                              ? `${['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'][c.payment_concepts.month - 1]} ${c.payment_concepts.year}`
                              : '-'}
                          </TableCell>
                          <TableCell><StatusBadge status={c.status} /></TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        );
      })()}

      {/* Payments solo del estudiante seleccionado */}
      {students.length > 0 && (() => {
        const student = students.find(s => s.id === selectedStudentId) || students[0];
        const studentPayments = payments.filter(p => p.student_id === student.id);
        return (
          <Card>
            <CardHeader><CardTitle>Historial de Pagos Enviados</CardTitle></CardHeader>
            <CardContent>
              {studentPayments.length === 0 ? (
                <p className="text-muted-foreground text-center py-6">No has enviado comprobantes de pago aún.</p>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Fecha</TableHead>
                        <TableHead>Concepto</TableHead>
                        <TableHead className="text-right">Monto</TableHead>
                        <TableHead>Estado</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {studentPayments.map(p => (
                        <TableRow key={p.id}>
                          <TableCell>{new Date(p.created_at).toLocaleDateString('es-CO')}</TableCell>
                          <TableCell>{p.payment_concepts?.name || p.reason}</TableCell>
                          <TableCell className="text-right">${Number(p.amount).toLocaleString('es-CO')}</TableCell>
                          <TableCell><StatusBadge status={p.status} /></TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        );
      })()}
    </div>
  );
}
