import { useEffect, useState } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { supabase } from '@/lib/supabase';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { Search, Plus, Trash2, XCircle } from 'lucide-react';
  // Eliminar usuario completamente (roles, perfil y auth)
  
import type { AppRole } from '@/lib/types';

export default function UsuariosRoles() {
  const [profiles, setProfiles] = useState<any[]>([]);
  const [userRoles, setUserRoles] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showDialog, setShowDialog] = useState(false);
  const [showAddUser, setShowAddUser] = useState(false);
  const [addUserLoading, setAddUserLoading] = useState(false);
  const [newUser, setNewUser] = useState({ full_name: '', email: '', phone: '', document_id: '', password: '' });
  const [newUserRole, setNewUserRole] = useState('acudiente');
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [newRole, setNewRole] = useState<string>('');

  useEffect(() => { load(); }, []);

  const deleteUser = async (userId: string) => {
    if (!window.confirm('¿Seguro que deseas eliminar este usuario? Esta acción no se puede deshacer.')) return;
    try {
      const { error: roleError } = await supabase.from('user_roles').delete().eq('user_id', userId);
      const { error: profileError } = await supabase.from('profiles').delete().eq('id', userId);
      if (roleError || profileError) {
        toast.error('Error al eliminar usuario');
        return;
      }
      toast.success('Usuario eliminado');
      await load();
    } catch (err) {
      toast.error('Error al eliminar usuario');
    }
  };

  const load = async () => {
    const [pRes, rRes] = await Promise.all([
      supabase.from('profiles').select('*').order('full_name'),
      supabase.from('user_roles').select('*'),
    ]);
    setProfiles(pRes.data || []);
    const rolesMap: Record<string, string[]> = {};
    (rRes.data || []).forEach((r: any) => {
      if (!rolesMap[r.user_id]) rolesMap[r.user_id] = [];
      rolesMap[r.user_id].push(r.role);
    });
    setUserRoles(rolesMap);
    setLoading(false);
  };

  const addRole = async () => {
    if (!selectedUser || !newRole) return;
    const { error } = await supabase.from('user_roles').upsert({ user_id: selectedUser.id, role: newRole });
    if (error) { toast.error(error.message); return; }
    toast.success(`Rol ${newRole} asignado`); setShowDialog(false); load();
  };

  const removeRole = async (userId: string, role: string) => {
    const { error } = await supabase.from('user_roles').delete().eq('user_id', userId).eq('role', role);
    if (error) { toast.error(error.message); return; }
    toast.success(`Rol ${role} removido`); load();
  };

  const filtered = profiles.filter(p =>
    p.full_name?.toLowerCase().includes(search.toLowerCase()) ||
    p.email?.toLowerCase().includes(search.toLowerCase())
  );

  const roleColors: Record<string, string> = {
    super_admin: 'bg-destructive text-destructive-foreground',
    admin: 'bg-primary text-primary-foreground',
    acudiente: 'bg-secondary text-secondary-foreground',
  };

  if (loading) return <div className="flex items-center justify-center p-12"><div className="h-8 w-8 border-4 border-primary border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold">Gestión de Usuarios y Roles</h1>
      <div className="flex items-center gap-4 mb-2">
        <Button variant="default" onClick={() => setShowAddUser(true)}>
          <Plus className="h-4 w-4 mr-1" /> Agregar usuario
        </Button>
        <div className="relative max-w-sm flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Buscar por nombre o correo..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
        </div>
      </div>
            {/* Dialog para agregar usuario */}
            <Dialog open={showAddUser} onOpenChange={setShowAddUser}>
              <DialogContent>
                <DialogHeader><DialogTitle>Agregar nuevo usuario</DialogTitle></DialogHeader>
                <form
                  className="space-y-4"
                  onSubmit={async e => {
                    e.preventDefault();
                    setAddUserLoading(true);
                    // Crear usuario en Supabase Auth
                    const { data: authData, error: authError } = await supabase.auth.signUp({
                      email: newUser.email,
                      password: newUser.password,
                      options: { data: { full_name: newUser.full_name } }
                    });
                    if (authError) { setAddUserLoading(false); toast.error(authError.message); return; }
                    const newId = authData.user?.id;
                    if (!newId) { setAddUserLoading(false); toast.error('No se pudo crear el usuario'); return; }
                    // Insert profile con id (sin password)
                    const { password, ...profileData } = newUser;
                    const { error } = await supabase.from('profiles').insert([{ id: newId, ...profileData }]);
                    if (error) { setAddUserLoading(false); toast.error(error.message); return; }
                    // Insert role
                    const { error: roleError } = await supabase.from('user_roles').insert([{ user_id: newId, role: newUserRole }]);
                    if (roleError) {
                      setAddUserLoading(false);
                      toast.error('Usuario creado, pero error al asignar rol: ' + roleError.message);
                      load();
                      return;
                    }
                    setAddUserLoading(false);
                    toast.success('Usuario y rol asignados');
                    setShowAddUser(false);
                    setNewUser({ full_name: '', email: '', phone: '', document_id: '', password: '' });
                    setNewUserRole('acudiente');
                    load();
                  }}
                >
                  <div>
                    <Label>Nombre completo</Label>
                    <Input value={newUser.full_name} onChange={e => setNewUser({ ...newUser, full_name: e.target.value })} required className="mt-1" />
                  </div>
                  <div>
                    <Label>Correo</Label>
                    <Input type="email" value={newUser.email} onChange={e => setNewUser({ ...newUser, email: e.target.value })} required className="mt-1" />
                  </div>
                  <div>
                    <Label>Contraseña</Label>
                    <Input type="password" value={newUser.password} onChange={e => setNewUser({ ...newUser, password: e.target.value })} required className="mt-1" />
                  </div>
                  <div>
                    <Label>Teléfono</Label>
                    <Input value={newUser.phone} onChange={e => setNewUser({ ...newUser, phone: e.target.value })} className="mt-1" />
                  </div>
                  <div>
                    <Label>Documento</Label>
                    <Input value={newUser.document_id} onChange={e => setNewUser({ ...newUser, document_id: e.target.value })} className="mt-1" />
                  </div>
                  <div>
                    <Label>Rol</Label>
                    <Select value={newUserRole} onValueChange={setNewUserRole}>
                      <SelectTrigger className="mt-1"><SelectValue placeholder="Elegir rol" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="acudiente">Acudiente</SelectItem>
                        <SelectItem value="admin">Administrador</SelectItem>
                        <SelectItem value="super_admin">Super Admin</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <Button type="submit" className="w-full font-bold" disabled={addUserLoading}>
                    {addUserLoading ? 'Agregando...' : 'Agregar usuario'}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
      <Card>
        <CardContent className="pt-6">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader><TableRow>
                <TableHead>Nombre</TableHead><TableHead>Correo</TableHead><TableHead>Teléfono</TableHead>
                <TableHead>Roles</TableHead><TableHead>Acciones</TableHead><TableHead>Eliminar</TableHead>
              </TableRow></TableHeader>
              <TableBody>{filtered.map(p => (
                <TableRow key={p.id}>
                  <TableCell className="font-medium">{p.full_name}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{p.email}</TableCell>
                  <TableCell>{p.phone || '-'}</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {(userRoles[p.id] || []).map(role => (
                        <Badge key={role} className={`${roleColors[role] || ''} border-0 text-xs font-bold`}>
                          {role}
                          <button onClick={() => removeRole(p.id, role)} className="ml-1 opacity-70 hover:opacity-100">
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </Badge>
                      ))}
                      {(!userRoles[p.id] || userRoles[p.id].length === 0) && <span className="text-xs text-muted-foreground">Sin roles</span>}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Button size="sm" variant="outline" onClick={() => { setSelectedUser(p); setNewRole(''); setShowDialog(true); }}>
                      <Plus className="h-3 w-3 mr-1" /> Rol
                    </Button>
                  </TableCell>
                  <TableCell>
                    <Button size="sm" variant="destructive" onClick={() => deleteUser(p.id)} title="Eliminar usuario">
                      <XCircle className="h-4 w-4" />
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
          <DialogHeader><DialogTitle>Asignar Rol a {selectedUser?.full_name}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Seleccionar rol</Label>
              <Select value={newRole} onValueChange={setNewRole}>
                <SelectTrigger className="mt-1"><SelectValue placeholder="Elegir rol" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="acudiente">Acudiente</SelectItem>
                  <SelectItem value="admin">Administrador</SelectItem>
                  <SelectItem value="super_admin">Super Admin</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button className="w-full font-bold" onClick={addRole} disabled={!newRole}>Asignar Rol</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
