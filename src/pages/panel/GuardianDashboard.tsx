import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { StatusBadge } from '@/components/StatusBadge';
import { Upload, GraduationCap, CheckCircle, AlertCircle, Clock } from 'lucide-react';
import type { StudentCharge, Payment } from '@/lib/types';
import logoTamborines from '@/assets/logo-tamborines.jpg';

export default function GuardianDashboard() {
  const { user } = useAuth();
  const [students, setStudents] = useState<any[]>([]);
  const [charges, setCharges] = useState<StudentCharge[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [activated, setActivated] = useState(false);

  useEffect(() => { if (user) loadData(); }, [user]);

  const loadData = async () => {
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

  if (loading) {
    return <div className="flex items-center justify-center p-12"><div className="h-8 w-8 border-4 border-primary border-t-transparent rounded-full animate-spin" /></div>;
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

  const totalDue = charges.reduce((s, c) => s + Number(c.amount_due), 0);
  const totalPaidCharges = charges.reduce((s, c) => s + Number(c.amount_paid), 0);
  // Total paid from approved payments
  const totalPaidPayments = payments
    .filter(p => p.status === 'pago_revisado')
    .reduce((s, p) => s + Number(p.amount), 0);
  const totalPaid = Math.max(totalPaidCharges, totalPaidPayments);
  const balance = totalDue - totalPaid;
  const pazYSalvo = balance <= 0 && totalDue > 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <h1 className="text-2xl font-extrabold">Mi Panel</h1>
        <Link to="/panel/subir-comprobante">
          <Button className="font-bold"><Upload className="h-4 w-4 mr-2" /> Subir Comprobante</Button>
        </Link>
      </div>

      {students.map((student: any) => (
        <Card key={student.id} className="border-l-4 border-l-primary">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-3">
                <GraduationCap className="h-7 w-7 text-primary" />
                <div>
                  <CardTitle className="text-lg">{student.full_name}</CardTitle>
                  <p className="text-sm text-muted-foreground">Doc: {student.document_id} · Grado: {student.grade || 'Sin asignar'}</p>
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
      ))}

      {/* Financial Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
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

      {/* Charges - hide monetary values */}
      <Card>
        <CardHeader><CardTitle>Mis Conceptos Asignados</CardTitle></CardHeader>
        <CardContent>
          {charges.length === 0 ? (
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
                  {charges.map(c => (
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

      {/* Payments */}
      <Card>
        <CardHeader><CardTitle>Historial de Pagos Enviados</CardTitle></CardHeader>
        <CardContent>
          {payments.length === 0 ? (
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
                  {payments.map(p => (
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
    </div>
  );
}
