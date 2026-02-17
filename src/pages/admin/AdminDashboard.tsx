import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { KPICard } from '@/components/KPICard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { StatusBadge } from '@/components/StatusBadge';
import { Users, Clock, CheckCircle, AlertTriangle, DollarSign, TrendingUp, Search } from 'lucide-react';
import logoTamborines from '@/assets/logo-tamborines.jpg';

export default function AdminDashboard() {
  const [kpis, setKpis] = useState({ 
    totalStudents: 0, pendingPayments: 0, approvedMonth: 0, overdue: 0,
    totalCollected: 0, totalPending: 0
  });
  const [recent, setRecent] = useState<any[]>([]);
  const [allStudents, setAllStudents] = useState<any[]>([]);
  const [filteredStudents, setFilteredStudents] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadData(); }, []);

  useEffect(() => {
    if (!searchTerm.trim()) {
      setFilteredStudents(allStudents);
    } else {
      const q = searchTerm.toLowerCase();
      setFilteredStudents(allStudents.filter(s => 
        s.full_name.toLowerCase().includes(q) || s.document_id.includes(q)
      ));
    }
  }, [searchTerm, allStudents]);

  const loadData = async () => {
    const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString();
    const [s, p, a, o, r, charges, approvedPayments, studentsData] = await Promise.all([
      supabase.from('students').select('id', { count: 'exact', head: true }),
      supabase.from('payments').select('id', { count: 'exact', head: true }).in('status', ['pago_guardado', 'procesando_pago']),
      supabase.from('payments').select('id', { count: 'exact', head: true }).eq('status', 'pago_revisado').gte('created_at', monthStart),
      supabase.from('student_charges').select('id', { count: 'exact', head: true }).eq('status', 'vencido'),
      supabase.from('payments').select('*, students(full_name, document_id), payment_concepts(name)').order('created_at', { ascending: false }).limit(10),
      supabase.from('student_charges').select('amount_due, amount_paid'),
      supabase.from('payments').select('amount').eq('status', 'pago_revisado'),
      supabase.from('students').select('*, teachers(full_name), student_charges(amount_due, amount_paid, status), student_guardians(profiles(full_name, phone))').order('full_name'),
    ]);

    const totalCollected = (approvedPayments.data || []).reduce((sum: number, p: any) => sum + Number(p.amount), 0);
    const totalDueAll = (charges.data || []).reduce((sum: number, c: any) => sum + Number(c.amount_due), 0);
    const totalPaidAll = (charges.data || []).reduce((sum: number, c: any) => sum + Number(c.amount_paid), 0);

    setKpis({ 
      totalStudents: s.count || 0, 
      pendingPayments: p.count || 0, 
      approvedMonth: a.count || 0, 
      overdue: o.count || 0,
      totalCollected,
      totalPending: totalDueAll - totalPaidAll
    });
    setRecent(r.data || []);

    // Process students with their financial data
    const processedStudents = (studentsData.data || []).map((st: any) => {
      const totalDue = (st.student_charges || []).reduce((sum: number, c: any) => sum + Number(c.amount_due), 0);
      const totalPaid = (st.student_charges || []).reduce((sum: number, c: any) => sum + Number(c.amount_paid), 0);
      const guardian = st.student_guardians?.[0]?.profiles;
      return {
        ...st,
        totalDue,
        totalPaid,
        balance: totalDue - totalPaid,
        guardianName: guardian?.full_name || '-',
        guardianPhone: guardian?.phone || '-',
      };
    });
    setAllStudents(processedStudents);
    setFilteredStudents(processedStudents);
    setLoading(false);
  };

  if (loading) return <div className="flex items-center justify-center p-12"><div className="h-8 w-8 border-4 border-primary border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <img src={logoTamborines} alt="Tamborines" className="h-10 w-10 rounded-lg object-cover shadow" />
        <h1 className="text-2xl font-extrabold">Panel de Administración</h1>
      </div>
      
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <KPICard title="Total Estudiantes" value={kpis.totalStudents} icon={Users} />
        <KPICard title="Pagos Pendientes" value={kpis.pendingPayments} icon={Clock} variant="warning" />
        <KPICard title="Aprobados (Mes)" value={kpis.approvedMonth} icon={CheckCircle} variant="success" />
        <KPICard title="Cargos Vencidos" value={kpis.overdue} icon={AlertTriangle} variant="danger" />
        <KPICard title="Total Recaudado" value={`$${kpis.totalCollected.toLocaleString('es-CO')}`} icon={DollarSign} variant="success" />
        <KPICard title="Total Pendiente" value={`$${Math.max(0, kpis.totalPending).toLocaleString('es-CO')}`} icon={TrendingUp} variant="warning" />
      </div>

      {/* Student search and filter */}
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <CardTitle>Estudiantes - Resumen Financiero</CardTitle>
            <div className="relative max-w-xs w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input 
                placeholder="Buscar por nombre o documento..." 
                value={searchTerm} 
                onChange={e => setSearchTerm(e.target.value)} 
                className="pl-9" 
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {filteredStudents.length === 0 ? (
            <p className="text-muted-foreground text-center py-6">No se encontraron estudiantes.</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader><TableRow>
                  <TableHead>Tipo Doc</TableHead>
                  <TableHead>Documento</TableHead>
                  <TableHead>Nombre</TableHead>
                  <TableHead>Grado</TableHead>
                  <TableHead>Acudiente</TableHead>
                  <TableHead className="text-right">Facturado</TableHead>
                  <TableHead className="text-right">Pagado</TableHead>
                  <TableHead className="text-right">Pendiente</TableHead>
                  <TableHead>Estado</TableHead>
                </TableRow></TableHeader>
                <TableBody>{filteredStudents.map((st: any) => (
                  <TableRow key={st.id}>
                    <TableCell className="text-xs font-mono">{st.document_type || 'RC'}</TableCell>
                    <TableCell>{st.document_id}</TableCell>
                    <TableCell className="font-medium">{st.full_name}</TableCell>
                    <TableCell>{st.grade || '-'}</TableCell>
                    <TableCell className="text-sm">{st.guardianName}</TableCell>
                    <TableCell className="text-right">${st.totalDue.toLocaleString('es-CO')}</TableCell>
                    <TableCell className="text-right text-primary font-medium">${st.totalPaid.toLocaleString('es-CO')}</TableCell>
                    <TableCell className="text-right font-medium">${Math.max(0, st.balance).toLocaleString('es-CO')}</TableCell>
                    <TableCell>
                      {st.balance <= 0 && st.totalDue > 0 ? (
                        <span className="text-xs font-bold text-primary">Paz y Salvo</span>
                      ) : st.totalDue === 0 ? (
                        <span className="text-xs text-muted-foreground">Sin cargos</span>
                      ) : (
                        <span className="text-xs font-bold text-destructive">Debe</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}</TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Recent payments */}
      <Card>
        <CardHeader><CardTitle>Pagos Recientes</CardTitle></CardHeader>
        <CardContent>
          {recent.length === 0 ? <p className="text-muted-foreground text-center py-6">Sin pagos registrados.</p> : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader><TableRow>
                  <TableHead>Fecha</TableHead>
                  <TableHead>Tipo Doc</TableHead>
                  <TableHead>Documento</TableHead>
                  <TableHead>Estudiante</TableHead>
                  <TableHead>Concepto</TableHead>
                  <TableHead className="text-right">Monto</TableHead>
                  <TableHead>Estado</TableHead>
                </TableRow></TableHeader>
                <TableBody>{recent.map((p: any) => (
                  <TableRow key={p.id}>
                    <TableCell>{new Date(p.created_at).toLocaleDateString('es-CO')}</TableCell>
                    <TableCell className="text-xs font-mono">{p.students?.document_type || 'RC'}</TableCell>
                    <TableCell>{p.students?.document_id || '-'}</TableCell>
                    <TableCell className="font-medium">{p.students?.full_name || '-'}</TableCell>
                    <TableCell>{p.payment_concepts?.name || p.reason}</TableCell>
                    <TableCell className="text-right">${Number(p.amount).toLocaleString('es-CO')}</TableCell>
                    <TableCell><StatusBadge status={p.status} /></TableCell>
                  </TableRow>
                ))}</TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
