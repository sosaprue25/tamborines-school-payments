import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { Plus, Pencil, Users } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';

export default function Profesores() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showDialog, setShowDialog] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState({ full_name: '', phone: '' });

  useEffect(() => { load(); }, []);

  const load = async () => {
    const { data } = await supabase.from('teachers').select('*').order('full_name');
    setItems(data || []);
    setLoading(false);
  };

  const save = async () => {
    if (!form.full_name.trim()) { toast.error('Nombre requerido'); return; }
    if (editing) {
      await supabase.from('teachers').update(form).eq('id', editing.id);
    } else {
      await supabase.from('teachers').insert(form);
    }
    toast.success('Guardado'); setShowDialog(false); setEditing(null); setForm({ full_name: '', phone: '' }); load();
  };

  const openEdit = (item: any) => { setEditing(item); setForm({ full_name: item.full_name, phone: item.phone || '' }); setShowDialog(true); };
  const openCreate = () => { setEditing(null); setForm({ full_name: '', phone: '' }); setShowDialog(true); };

  const toggleActive = async (item: any) => {
    await supabase.from('teachers').update({ active: !item.active }).eq('id', item.id);
    toast.success(item.active ? 'Desactivado' : 'Activado'); load();
  };

  if (loading) return <div className="flex items-center justify-center p-12"><div className="h-8 w-8 border-4 border-primary border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div className="space-y-6">
      <PageHeader title="Profesores" subtitle="Gestiona el equipo docente del hogar infantil" icon={Users}>
        <Button onClick={openCreate} className="font-bold"><Plus className="mr-2 h-4 w-4" /> Nuevo Profesor</Button>
      </PageHeader>
      <Card>
        <CardContent className="pt-6">
          <Table>
            <TableHeader><TableRow>
              <TableHead>Nombre</TableHead><TableHead>Teléfono</TableHead><TableHead>Estado</TableHead><TableHead>Acciones</TableHead>
            </TableRow></TableHeader>
            <TableBody>{items.map(t => (
              <TableRow key={t.id}>
                <TableCell className="font-medium">{t.full_name}</TableCell>
                <TableCell>{t.phone || '-'}</TableCell>
                <TableCell>
                  <span className={`text-xs font-bold ${t.active ? 'text-primary' : 'text-muted-foreground'}`}>
                    {t.active ? 'Activo' : 'Inactivo'}
                  </span>
                </TableCell>
                <TableCell>
                  <div className="flex gap-1">
                    <Button size="sm" variant="ghost" onClick={() => openEdit(t)}><Pencil className="h-4 w-4" /></Button>
                    <Button size="sm" variant="ghost" onClick={() => toggleActive(t)} className="text-xs">{t.active ? 'Desactivar' : 'Activar'}</Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}</TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? 'Editar' : 'Nuevo'} Profesor</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div><Label>Nombre completo *</Label><Input value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} className="mt-1" /></div>
            <div><Label>Teléfono</Label><Input value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} className="mt-1" /></div>
            <Button className="w-full font-bold" onClick={save}>Guardar</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
