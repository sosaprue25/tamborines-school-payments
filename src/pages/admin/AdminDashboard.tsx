import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { KPICard } from '@/components/KPICard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { StatusBadge } from '@/components/StatusBadge';
import { Users, Clock, CheckCircle, AlertTriangle, DollarSign, TrendingUp, Search } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { PaymentFloatingButton } from '@/components/PaymentFloatingButton';
import logoTamborines from '@/assets/logo-tamborines.jpg';

export default function AdminDashboard() {
  const [kpis, setKpis] = useState({
    totalStudents: 0, pendingPayments: 0, approvedMonth: 0, overdue: 0,
    totalCollected: 0, totalPending: 0
  });
  const [debtorsByMonth, setDebtorsByMonth] = useState<any>({});
  const [showDebtorsModal, setShowDebtorsModal] = useState(false);
  const [recent, setRecent] = useState<any[]>([]);
  const [allStudents, setAllStudents] = useState<any[]>([]);
  const [filteredStudents, setFilteredStudents] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [gradeFilter, setGradeFilter] = useState<string>('');
  const [grades, setGrades] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadData(); }, []);

  useEffect(() => {
    // Filtrar por grado y búsqueda
    let students = allStudents;
    if (gradeFilter && gradeFilter !== 'todos') {
      students = students.filter(s => s.grades?.name === gradeFilter);
    }
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      students = students.filter(s =>
        s.full_name.toLowerCase().includes(q) || s.document_id.includes(q)
      );
    }
    // Si no hay filtro de grado, no mostrar nada
    if (!gradeFilter) {
      setFilteredStudents([]);
    } else {
      setFilteredStudents(students);
    }
  }, [searchTerm, allStudents, gradeFilter]);

  const loadData = async () => {
    const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString();

    const [s, p, a, o, r, charges, approvedPayments, studentsData] = await Promise.all([
      supabase.from('students').select('id', { count: 'exact', head: true }),
      supabase.from('payments').select('id', { count: 'exact', head: true }).in('status', ['pago_guardado', 'procesando_pago']),
      supabase.from('payments').select('id', { count: 'exact', head: true }).eq('status', 'pago_revisado').gte('created_at', monthStart),
      supabase.from('student_charges').select('id', { count: 'exact', head: true }).eq('status', 'vencido'),
      supabase.from('payments').select('*, students(full_name, document_id, document_type), payment_concepts(name)').order('created_at', { ascending: false }).limit(10),
      supabase.from('student_charges').select('amount_due, amount_paid'),
      supabase.from('payments').select('amount').eq('status', 'pago_revisado'),
      // FIX: incluir payment_concepts dentro de student_charges para tener month/year
      supabase.from('students')
        .select('*, grades(name), teachers(full_name), student_charges(id, amount_due, amount_paid, status, payment_concepts(month, year, name, code)), student_guardians(profiles(full_name, phone))')
        .order('full_name'),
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

    // Procesar cada estudiante con su estado financiero real
    const processedStudents = await Promise.all((studentsData.data || []).map(async (st: any) => {
      const rawCharges = st.student_charges || [];

      // Ordenar cargos por año/mes (enero primero)
      const sortedCharges = [...rawCharges].sort((a: any, b: any) => {
        const ay = a.payment_concepts?.year || 0;
        const by = b.payment_concepts?.year || 0;
        if (ay !== by) return ay - by;
        const am = a.payment_concepts?.month || 0;
        const bm = b.payment_concepts?.month || 0;
        return am - bm;
      });

      const totalDue = sortedCharges.reduce((sum: number, c: any) => sum + Number(c.amount_due), 0);
      const totalPaid = sortedCharges.reduce((sum: number, c: any) => sum + Number(c.amount_paid), 0);

      // Sumar pagos aprobados (pago_revisado) de la tabla payments
      const { data: pagosAprobados } = await supabase
        .from('payments')
        .select('amount, status')
        .eq('student_id', st.id);

      const pagosAprobadosTotal = (pagosAprobados || [])
        .filter((p: any) => p.status === 'pago_revisado')
        .reduce((s: number, p: any) => s + Number(p.amount), 0);

      // Usar el mayor valor entre amount_paid acumulado y pagos aprobados
      const totalPaidFinal = Math.max(totalPaid, pagosAprobadosTotal);

      // FIX: calcular último mes pagado y siguiente a pagar correctamente
      // Se recorre en orden y se acumula: mientras totalPaidFinal cubra el acumulado
      // ese cargo está pagado; el primero que no esté cubierto es el siguiente a pagar.
      let acumulado = 0;
      let ultimoMesPagado: any = null;
      let siguienteMesPagar: any = null;

      for (let i = 0; i < sortedCharges.length; i++) {
        acumulado += Number(sortedCharges[i].amount_due);
        if (totalPaidFinal >= acumulado) {
          // Este cargo está cubierto → es el último mes pagado hasta ahora
          ultimoMesPagado = sortedCharges[i].payment_concepts;
        } else {
          // Este cargo NO está cubierto → es el siguiente a pagar
          // Solo se asigna una vez (el primero no cubierto)
          if (siguienteMesPagar === null) {
            siguienteMesPagar = sortedCharges[i].payment_concepts;
          }
          // No hacemos break para que ultimoMesPagado quede en el último cargo cubierto
        }
      }

      // Si pagó todos los cargos, calcular el mes siguiente al último cargo
      if (siguienteMesPagar === null && sortedCharges.length > 0 && ultimoMesPagado) {
        const last = sortedCharges[sortedCharges.length - 1].payment_concepts;
        if (last) {
          let nextMonth = last.month + 1;
          let nextYear = last.year;
          if (nextMonth > 12) { nextMonth = 1; nextYear++; }
          siguienteMesPagar = { month: nextMonth, year: nextYear };
        }
      }

      // Si no hay ningún cargo cubierto y hay cargos, el primero es el siguiente a pagar
      if (siguienteMesPagar === null && sortedCharges.length > 0) {
        siguienteMesPagar = sortedCharges[0].payment_concepts;
      }

      // Determinar si el mes actual está cubierto
      const now = new Date();
      const currentMonth = now.getMonth() + 1;
      const currentYear = now.getFullYear();

      const cargoMesActual = sortedCharges.find((c: any) =>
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
      const guardian = st.student_guardians?.[0]?.profiles;

      // Estado financiero
      let estado = 'deuda';
      if (totalDue === 0) estado = 'sin-cargos';
      else if (cubiertoMesActual || (balance <= 0 && totalDue > 0)) estado = 'paz';

      return {
        ...st,
        totalDue,
        totalPaid: totalPaidFinal,
        balance,
        estado,
        ultimoMesPagado: ultimoMesPagado || null,
        siguienteMesPagar: siguienteMesPagar || null,
        guardianName: guardian?.full_name || '-',
        guardianPhone: guardian?.phone || '-',
      };
    }));


    setAllStudents(processedStudents);
    // Extraer grados únicos y ordenarlos
    const uniqueGrades = Array.from(new Set(processedStudents.map(s => s.grades?.name).filter(Boolean))).sort();
    setGrades(uniqueGrades);
    // No mostrar estudiantes hasta seleccionar filtro
    setFilteredStudents([]);

    // Calcular deudores por mes
    const debtors: Record<string, any[]> = {};
    processedStudents.forEach(st => {
      (st.student_charges || []).forEach((charge: any) => {
        const pc = charge.payment_concepts;
        if (!pc) return;
        const key = `${pc.year}-${pc.month}`;
        // Si el cargo no está pagado
        if (Number(charge.amount_paid) < Number(charge.amount_due)) {
          if (!debtors[key]) debtors[key] = [];
          debtors[key].push({
            student: st.full_name,
            document: st.document_id,
            grade: st.grades?.name,
            guardian: st.guardianName,
            phone: st.guardianPhone,
            amount_due: charge.amount_due,
            amount_paid: charge.amount_paid,
            concept: pc.name,
            month: pc.month,
            year: pc.year,
          });
        }
      });
    });
    setDebtorsByMonth(debtors);
    setLoading(false);
  };

  if (loading) return (
    <div className="flex items-center justify-center p-12">
      <div className="h-8 w-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <img src={logoTamborines} alt="Tamborines" className="h-10 w-10 rounded-lg object-cover shadow" />
        <h1 className="text-2xl font-extrabold">Panel de Administración</h1>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <KPICard title="Total Estudiantes" value={kpis.totalStudents} icon={Users} />
        <div onClick={() => setShowDebtorsModal(true)} className="cursor-pointer">
          <KPICard
            title="Pagos Pendientes"
            value={Object.values(debtorsByMonth).flat().filter((d: any) => {
              const now = new Date();
              // Solo cuenta deudores de mes actual o anteriores (no futuros)
              return d.year < now.getFullYear() || (d.year === now.getFullYear() && d.month <= now.getMonth() + 1);
            }).length}
            icon={Clock}
            variant="warning"
          />
        </div>
        <KPICard title="Aprobados (Mes)" value={kpis.approvedMonth} icon={CheckCircle} variant="success" />
        <KPICard title="Cargos Vencidos" value={kpis.overdue} icon={AlertTriangle} variant="danger" />
        <KPICard title="Total Recaudado" value={`$${kpis.totalCollected.toLocaleString('es-CO')}`} icon={DollarSign} variant="success" />
        <KPICard title="Total Pendiente" value={`$${Math.max(0, kpis.totalPending).toLocaleString('es-CO')}`} icon={TrendingUp} variant="warning" />
      </div>

      {/* Modal de deudores por mes */}
      <Dialog open={showDebtorsModal} onOpenChange={setShowDebtorsModal}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Deudores por Mes</DialogTitle>
          </DialogHeader>
          <div className="overflow-x-auto max-h-[70vh]">
            {(() => {
              // Solo mostrar meses actuales o anteriores
              const now = new Date();
              const filteredEntries = Object.entries(debtorsByMonth)
                .filter(([key]) => {
                  const [year, month] = key.split('-').map(Number);
                  return year < now.getFullYear() || (year === now.getFullYear() && month <= now.getMonth() + 1);
                });
              if (filteredEntries.length === 0) {
                return <p className="text-muted-foreground text-center py-6">No hay deudores.</p>;
              }
              return filteredEntries
                .sort((a, b) => {
                  // Ordenar por año/mes descendente
                  const [ay, am] = a[0].split('-').map(Number);
                  const [by, bm] = b[0].split('-').map(Number);
                  if (ay !== by) return by - ay;
                  return bm - am;
                })
                .map(([key, debtors]: any) => (
                  <div key={key} className="mb-6">
                    <h3 className="font-bold mb-2 text-primary">
                      {`Mes: ${key.split('-')[1].toString().padStart(2, '0')}/${key.split('-')[0]}`} ({debtors.length} deudores)
                    </h3>
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Estudiante</TableHead>
                            <TableHead>Documento</TableHead>
                            <TableHead>Grado</TableHead>
                            <TableHead>Acudiente</TableHead>
                            <TableHead>Teléfono</TableHead>
                            <TableHead>Concepto</TableHead>
                            <TableHead className="text-right">Debe</TableHead>
                            <TableHead className="text-right">Pagado</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {debtors.map((d: any, idx: number) => (
                            <TableRow key={d.document + '-' + d.month + '-' + d.year + '-' + idx}>
                              <TableCell>{d.student}</TableCell>
                              <TableCell>{d.document}</TableCell>
                              <TableCell>{d.grade}</TableCell>
                              <TableCell>{d.guardian}</TableCell>
                              <TableCell>{d.phone}</TableCell>
                              <TableCell>{d.concept}</TableCell>
                              <TableCell className="text-right">${Number(d.amount_due).toLocaleString('es-CO')}</TableCell>
                              <TableCell className="text-right">${Number(d.amount_paid).toLocaleString('es-CO')}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </div>
                )
              );
            })()}
          </div>
        </DialogContent>
      </Dialog>

      {/* Tabla de estudiantes con resumen financiero */}
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <CardTitle>Estudiantes - Resumen Financiero</CardTitle>
            <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto items-center">
              <select
                className="border rounded px-2 py-1 text-sm"
                value={gradeFilter}
                onChange={e => setGradeFilter(e.target.value)}
              >
                <option value="">Selecciona un grado...</option>
                <option value="todos">Todos</option>
                {grades.map(g => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
              <div className="relative max-w-xs w-full">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar por nombre o documento..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className="pl-9"
                  disabled={!gradeFilter}
                />
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {!gradeFilter ? (
            <p className="text-muted-foreground text-center py-6">Selecciona un grado para ver estudiantes.</p>
          ) : filteredStudents.length === 0 ? (
            <p className="text-muted-foreground text-center py-6">No se encontraron estudiantes.</p>
          ) : (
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
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredStudents.map((st: any) => (
                    <TableRow key={st.id}>
                      <TableCell className="text-xs font-mono">{st.document_type || 'RC'}</TableCell>
                      <TableCell>{st.document_id}</TableCell>
                      <TableCell className="font-medium">{st.full_name}</TableCell>
                      <TableCell>{st.grades?.name || '-'}</TableCell>
                      <TableCell className="text-sm">{st.guardianName}</TableCell>
                      <TableCell className="text-right">${st.totalDue.toLocaleString('es-CO')}</TableCell>
                      <TableCell className="text-right text-primary font-medium">${st.totalPaid.toLocaleString('es-CO')}</TableCell>
                      <TableCell className="text-right font-medium">${Math.max(0, st.balance).toLocaleString('es-CO')}</TableCell>
                      <TableCell>
                        {st.ultimoMesPagado
                          ? `${st.ultimoMesPagado.month.toString().padStart(2, '0')}/${st.ultimoMesPagado.year}`
                          : '-'}
                      </TableCell>
                      <TableCell>
                        {st.siguienteMesPagar
                          ? `${st.siguienteMesPagar.month.toString().padStart(2, '0')}/${st.siguienteMesPagar.year}`
                          : '-'}
                      </TableCell>
                      <TableCell>
                        {st.estado === 'paz' && (
                          <span className="text-xs font-bold text-primary">Paz y Salvo</span>
                        )}
                        {st.estado === 'sin-cargos' && (
                          <span className="text-xs text-muted-foreground">Sin cargos</span>
                        )}
                        {st.estado === 'deuda' && (
                          <span className="text-xs font-bold text-destructive">Debe</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Pagos recientes */}
      <Card>
        <CardHeader><CardTitle>Pagos Recientes</CardTitle></CardHeader>
        <CardContent>
          {recent.length === 0 ? (
            <p className="text-muted-foreground text-center py-6">Sin pagos registrados.</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Fecha</TableHead>
                    <TableHead>Tipo Doc</TableHead>
                    <TableHead>Documento</TableHead>
                    <TableHead>Estudiante</TableHead>
                    <TableHead>Concepto</TableHead>
                    <TableHead className="text-right">Monto</TableHead>
                    <TableHead>Estado</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recent.map((p: any) => (
                    <TableRow key={p.id}>
                      <TableCell>{new Date(p.created_at).toLocaleDateString('es-CO')}</TableCell>
                      <TableCell className="text-xs font-mono">{p.students?.document_type || 'RC'}</TableCell>
                      <TableCell>{p.students?.document_id || '-'}</TableCell>
                      <TableCell className="font-medium">{p.students?.full_name || '-'}</TableCell>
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

      <PaymentFloatingButton />
    </div>
  );
}