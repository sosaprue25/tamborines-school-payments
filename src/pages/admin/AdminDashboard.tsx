import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { KPICard } from '@/components/KPICard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { StatusBadge } from '@/components/StatusBadge';
import { Users, Clock, CheckCircle, AlertTriangle } from 'lucide-react';
import type { Payment } from '@/lib/types';

export default function AdminDashboard() {
  const [kpis, setKpis] = useState({ totalStudents: 0, pendingPayments: 0, approvedMonth: 0, overdue: 0 });
  const [recent, setRecent] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString();
    const [s, p, a, o, r] = await Promise.all([
      supabase.from('students').select('id', { count: 'exact', head: true }),
      supabase.from('payments').select('id', { count: 'exact', head: true }).in('status', ['pago_guardado', 'procesando_pago']),
      supabase.from('payments').select('id', { count: 'exact', head: true }).eq('status', 'pago_revisado').gte('created_at', monthStart),
      supabase.from('student_charges').select('id', { count: 'exact', head: true }).eq('status', 'vencido'),
      supabase.from('payments').select('*, students(full_name), payment_concepts(name)').order('created_at', { ascending: false }).limit(10),
    ]);
    setKpis({ totalStudents: s.count || 0, pendingPayments: p.count || 0, approvedMonth: a.count || 0, overdue: o.count || 0 });
    setRecent(r.data || []);
    setLoading(false);
  };

  if (loading) return <div className="flex items-center justify-center p-12"><div className="h-8 w-8 border-4 border-primary border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold">Panel de Administración</h1>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard title="Total Estudiantes" value={kpis.totalStudents} icon={Users} />
        <KPICard title="Pagos Pendientes" value={kpis.pendingPayments} icon={Clock} variant="warning" />
        <KPICard title="Aprobados (Mes)" value={kpis.approvedMonth} icon={CheckCircle} variant="success" />
        <KPICard title="Cargos Vencidos" value={kpis.overdue} icon={AlertTriangle} variant="danger" />
      </div>
      <Card>
        <CardHeader><CardTitle>Pagos Recientes</CardTitle></CardHeader>
        <CardContent>
          {recent.length === 0 ? <p className="text-muted-foreground text-center py-6">Sin pagos registrados.</p> : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader><TableRow>
                  <TableHead>Fecha</TableHead><TableHead>Estudiante</TableHead><TableHead>Concepto</TableHead>
                  <TableHead className="text-right">Monto</TableHead><TableHead>Estado</TableHead>
                </TableRow></TableHeader>
                <TableBody>{recent.map((p: any) => (
                  <TableRow key={p.id}>
                    <TableCell>{new Date(p.created_at).toLocaleDateString('es-CO')}</TableCell>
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
