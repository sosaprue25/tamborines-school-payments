import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { Plus, Pencil, GraduationCap } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';

export default function Grados() {
  const [grades, setGrades] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showDialog, setShowDialog] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState({ name: '', description: '' });

  useEffect(() => { load(); }, []);

  const load = async () => {
    const { data } = await supabase.from('grades').select('*').order('name');
    setGrades(data || []);
    setLoading(false);
  };

  const save = async () => {
    if (!form.name.trim()) { toast.error('El nombre es requerido'); return; }
    if (editing) {
      const { error } = await supabase.from('grades').update(form).eq('id', editing.id);
      if (error) { toast.error(error.message); return; }
    } else {
      const { error } = await supabase.from('grades').insert(form);
      if (error) { toast.error(error.message); return; }
    }
    toast.success('Guardado'); setShowDialog(false); setEditing(null); setForm({ name: '', description: '' }); load();
  };

  const openEdit = (item: any) => {
    setEditing(item);
    setForm({ name: item.name, description: item.description || '' });
    setShowDialog(true);
  };

  const openCreate = () => {
    setEditing(null);
    setForm({ name: '', description: '' });
    setShowDialog(true);
  };

  if (loading) return <div className="flex items-center justify-center p-12"><div className="h-8 w-8 border-4 border-primary border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div className="space-y-6">
      <PageHeader title="Gestión de Grados" subtitle="Organiza los grados y grupos de la institución" icon={GraduationCap}>
        <Button onClick={openCreate} className="font-bold"><Plus className="mr-2 h-4 w-4" /> Nuevo Grado</Button>
      </PageHeader>
      <Card>
        <CardContent className="pt-6">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader><TableRow>
                <TableHead>Nombre</TableHead>
                <TableHead>Descripción</TableHead>
                <TableHead>Acciones</TableHead>
              </TableRow></TableHeader>
              <TableBody>{grades.map(g => (
                <TableRow key={g.id}>
                  <TableCell>{g.name}</TableCell>
                  <TableCell>{g.description || '-'}</TableCell>
                  <TableCell>
                    <Button size="sm" variant="ghost" onClick={() => openEdit(g)} title="Editar">
                      <Pencil className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}</TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? 'Editar' : 'Nuevo'} Grado</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="block font-medium mb-1">Nombre *</label>
              <Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <label className="block font-medium mb-1">Descripción</label>
              <Input value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
            </div>
            <Button className="w-full font-bold" onClick={save}>Guardar</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
