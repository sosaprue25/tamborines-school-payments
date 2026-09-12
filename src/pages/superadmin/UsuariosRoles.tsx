import { useEffect, useState } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { supabase } from '@/lib/supabase';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { Search, Plus, Trash2, XCircle, Download, Upload, UserCog } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { downloadUserTemplate, parseUserExcel, validateUniqueEmails } from '@/lib/excelUtils';
import type { AppRole } from '@/lib/types';

export default function UsuariosRoles() {
  const [profiles, setProfiles] = useState<any[]>([]);
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [massRole, setMassRole] = useState<string>('');
  const [massRoleLoading, setMassRoleLoading] = useState(false);
  const [userRoles, setUserRoles] = useState<Record<string, string[]>>({});
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showDialog, setShowDialog] = useState(false);
  const [showAddUser, setShowAddUser] = useState(false);
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [addUserLoading, setAddUserLoading] = useState(false);
  const [importLoading, setImportLoading] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [newUser, setNewUser] = useState({ full_name: '', email: '', phone: '', document_id: '', password: '' });
  const [newUserRole, setNewUserRole] = useState('acudiente');
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [newRole, setNewRole] = useState<string>('');

  useEffect(() => { load(); }, []);

  const createUserWithAPI = async (userData: any) => {
    // Guardar tu sesión actual (admin)
    const { data: { session: adminSession } } = await supabase.auth.getSession();
    if (!adminSession) throw new Error('No estás autenticado');

    let newUserId: string = '';

    try {
      // 1. Crear usuario en auth
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: userData.email,
        password: userData.password,
        options: { 
          data: { full_name: userData.full_name },
          emailRedirectTo: undefined
        }
      });

      if (authError) throw new Error(authError.message);
      if (!authData.user?.id) throw new Error('No se pudo crear el usuario');

      newUserId = authData.user.id;

      // Esperar a que el trigger cree el perfil (si está funcionando)
      await new Promise(resolve => setTimeout(resolve, 500));

      // 2. Verificar si el perfil fue creado por el trigger

      const { data: existingProfile } = await supabaseAdmin
        .from('profiles')
        .select('id')
        .eq('id', newUserId)
        .single();

      // Si el trigger NO creó el perfil, insertarlo manualmente
      if (!existingProfile) {
        const { error: insertError } = await supabaseAdmin.from('profiles').insert([{
          id: newUserId,
          full_name: userData.full_name || '',
          email: userData.email,
          phone: userData.phone || '',
          document_id: userData.document_id || ''
        }]);

        if (insertError && !insertError.message?.includes('duplicate')) {
          throw new Error(`Perfil: ${insertError.message}`);
        }
      } else if (userData.phone || userData.document_id || userData.full_name) {
        // Si ya existe, actualizarlo
        try {
          await supabaseAdmin.from('profiles').update({
            full_name: userData.full_name || '',
            phone: userData.phone || '',
            document_id: userData.document_id || ''
          }).eq('id', newUserId);
        } catch (e) {
          console.warn(e);
        }
      }

      // 3. Asignar rol
      const { error: roleError } = await supabaseAdmin.from('user_roles').insert([{
        user_id: newUserId,
        role: userData.role || 'acudiente'
      }]);

      if (roleError && !roleError.message?.includes('duplicate')) {
        throw new Error(`Rol: ${roleError.message}`);
      }

      // 4. Vincular estudiante si es acudiente
      if (userData.role === 'acudiente' && userData.student_id) {
        try {
          await supabase.from('student_guardians').insert([{
            student_id: userData.student_id,
            user_id: newUserId,
            relationship: 'Acudiente',
            is_primary: true
          }]);
        } catch (e) {
          console.warn(e);
        }
      }

      return newUserId;
    } finally {
      // SIEMPRE restaurar tu sesión de admin
      if (adminSession) {
        await supabase.auth.setSession({
          access_token: adminSession.access_token,
          refresh_token: adminSession.refresh_token
        }).catch(console.error);
      }
    }
  };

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
    const [pRes, rRes, sRes] = await Promise.all([
      supabase.from('profiles').select('*').order('full_name'),
      supabase.from('user_roles').select('*'),
      supabase.from('students').select('id, full_name').order('full_name'),
    ]);
    setProfiles(pRes.data || []);
    setStudents(sRes.data || []);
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

  const handleImportExcel = async () => {
    if (!importFile) {
      toast.error('Selecciona un archivo Excel');
      return;
    }

    setImportLoading(true);
    try {
      const users = await parseUserExcel(importFile);
      
      const emailError = validateUniqueEmails(users);
      if (emailError) {
        toast.error(emailError);
        setImportLoading(false);
        return;
      }

      let successCount = 0;
      let errorCount = 0;
      const errors: string[] = [];

      for (const user of users) {
        try {
          await createUserWithAPI({
            full_name: user.full_name,
            email: user.email,
            phone: user.phone,
            document_id: user.document_id,
            password: user.password,
            role: user.role,
            student_id: user.student_id || null
          });
          successCount++;
        } catch (error: any) {
          errorCount++;
          errors.push(`${user.email}: ${error.message}`);
        }
      }

      if (successCount > 0 && errorCount === 0) {
        toast.success(`¡Importación exitosa! Todos los usuarios fueron creados y tienen su(s) rol(es) asignados.`);
      } else if (successCount > 0 && errorCount > 0) {
        toast.warning(`Importación parcial: ${successCount} usuarios creados correctamente. ${errorCount} fallaron: ${errors.slice(0, 3).join(', ')}`);
      } else if (errorCount > 0) {
        toast.error(`No se pudo crear ningún usuario. Errores: ${errors.slice(0, 3).join(', ')}`);
      }

      setImportFile(null);
      setShowImportDialog(false);
      await load();
    } catch (error: any) {
      toast.error(`Error al procesar Excel: ${error.message}`);
    } finally {
      setImportLoading(false);
    }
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
      <PageHeader title="Gestión de Usuarios y Roles" subtitle="Administra cuentas, roles y permisos del sistema" icon={UserCog} />
      <div className="flex items-center gap-4 mb-2">
        <Button variant="default" onClick={() => setShowAddUser(true)}>
          <Plus className="h-4 w-4 mr-1" /> Agregar usuario
        </Button>
        <Button variant="outline" onClick={() => setShowImportDialog(true)}>
          <Upload className="h-4 w-4 mr-1" /> Importar Excel
        </Button>
        <Button variant="outline" onClick={downloadUserTemplate}>
          <Download className="h-4 w-4 mr-1" /> Descargar plantilla
        </Button>
        {/* Asignar rol masivo */}
        <Select value={massRole} onValueChange={setMassRole}>
          <SelectTrigger className="w-48"><SelectValue placeholder="Rol masivo" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="acudiente">Acudiente</SelectItem>
            <SelectItem value="admin">Administrador</SelectItem>
            <SelectItem value="super_admin">Super Admin</SelectItem>
          </SelectContent>
        </Select>
        <Button
          disabled={selectedUserIds.length === 0 || !massRole || massRoleLoading}
          onClick={async () => {
            setMassRoleLoading(true);
            let success = 0, fail = 0, already = 0;
            for (const userId of selectedUserIds) {
              // Verificar si el usuario ya tiene el rol
              if (userRoles[userId]?.includes(massRole)) {
                already++;
                continue;
              }
              // Usa la misma lógica que addRole pero para varios usuarios
              const { error } = await supabase.from('user_roles').upsert({ user_id: userId, role: massRole });
              if (error) fail++; else success++;
            }
            if (success > 0 && fail === 0 && already === 0) toast.success(`Rol '${massRole}' asignado a ${success} usuarios.`);
            else if (success > 0 && fail > 0) toast.warning(`Rol asignado a ${success} usuarios, ${fail} fallaron.`);
            else if (already === selectedUserIds.length) toast.info('Todos los usuarios seleccionados ya tenían ese rol.');
            else toast.error('Asignado correctamente.');
            setMassRoleLoading(false);
            setSelectedUserIds([]);
            setMassRole('');
            await load();
          }}
        >
          {massRoleLoading ? 'Asignando...' : 'Asignar rol masivo'}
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
                    try {
                      await createUserWithAPI({
                        full_name: newUser.full_name,
                        email: newUser.email,
                        phone: newUser.phone,
                        document_id: newUser.document_id,
                        password: newUser.password,
                        role: newUserRole,
                        student_id: selectedStudentId || null
                      });
                      toast.success('Usuario creado correctamente');
                      setShowAddUser(false);
                      setNewUser({ full_name: '', email: '', phone: '', document_id: '', password: '' });
                      setNewUserRole('acudiente');
                      setSelectedStudentId('');
                      await load();
                    } catch (error: any) {
                      toast.error(error.message || 'Error al crear usuario');
                    } finally {
                      setAddUserLoading(false);
                    }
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
                  {newUserRole === 'acudiente' && (
                    <div>
                      <Label>Vincular estudiante</Label>
                      <Select value={selectedStudentId} onValueChange={setSelectedStudentId}>
                        <SelectTrigger className="mt-1"><SelectValue placeholder="Seleccionar estudiante (opcional)" /></SelectTrigger>
                        <SelectContent>
                          {students.map(s => (
                            <SelectItem key={s.id} value={s.id}>{s.full_name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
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
                <TableHead>
                  <input
                    type="checkbox"
                    checked={filtered.length > 0 && selectedUserIds.length === filtered.length}
                    onChange={e => setSelectedUserIds(e.target.checked ? filtered.map(p => p.id) : [])}
                  />
                </TableHead>
                <TableHead>Nombre</TableHead><TableHead>Correo</TableHead><TableHead>Teléfono</TableHead>
                <TableHead>Roles</TableHead><TableHead>Acciones</TableHead><TableHead>Eliminar</TableHead>
              </TableRow></TableHeader>
              <TableBody>{filtered.map(p => (
                <TableRow key={p.id}>
                  <TableCell>
                    <input
                      type="checkbox"
                      checked={selectedUserIds.includes(p.id)}
                      onChange={e => {
                        if (e.target.checked) {
                          setSelectedUserIds([...selectedUserIds, p.id]);
                        } else {
                          setSelectedUserIds(selectedUserIds.filter(id => id !== p.id));
                        }
                      }}
                    />
                  </TableCell>
                  <TableCell className="font-medium">{p.full_name}</TableCell>
                        {/* Eliminar el bloque de rol masivo debajo de la tabla */}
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

      <Dialog open={showImportDialog} onOpenChange={setShowImportDialog}>
        <DialogContent>
          <DialogHeader><DialogTitle>Importar usuarios desde Excel</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Seleccionar archivo Excel</Label>
              <Input
                type="file"
                accept=".xlsx,.xls"
                onChange={e => setImportFile(e.target.files?.[0] || null)}
                className="mt-1"
              />
            </div>
            {importFile && (
              <p className="text-sm text-muted-foreground">
                Archivo seleccionado: {importFile.name}
              </p>
            )}
            <div className="bg-blue-50 p-3 rounded-lg border border-blue-200">
              <p className="text-sm text-blue-900">
                <strong>Nota:</strong> Asegúrate de usar la plantilla descargada. El archivo debe contener los campos: Nombre Completo, Correo, Contraseña Provisional, Rol.
              </p>
            </div>
            <Button
              className="w-full font-bold"
              onClick={handleImportExcel}
              disabled={importLoading || !importFile}
            >
              {importLoading ? 'Importando...' : 'Importar usuarios'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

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
