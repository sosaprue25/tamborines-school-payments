import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  throw new Error('Missing Supabase credentials');
}

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

interface CreateUserRequest {
  full_name: string;
  email: string;
  password: string;
  phone?: string;
  document_id?: string;
  role: string;
  student_id?: string;
}

export default async function handler(req: any, res: any) {
  // Solo POST
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // Verificar que sea una solicitud autenticada (puedes agregar más seguridad)
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const userData: CreateUserRequest = req.body;

  try {
    // 1. Crear usuario en auth
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email: userData.email,
      password: userData.password,
      email_confirm: true,
      user_metadata: { full_name: userData.full_name }
    });

    if (authError) {
      return res.status(400).json({ error: authError.message });
    }

    const userId = authData.user.id;

    // 2. Crear perfil
    const { error: profileError } = await supabaseAdmin.from('profiles').insert([{
      id: userId,
      full_name: userData.full_name,
      email: userData.email,
      phone: userData.phone || '',
      document_id: userData.document_id || ''
    }]);

    if (profileError) {
      return res.status(400).json({ error: profileError.message });
    }

    // 3. Asignar rol
    const { error: roleError } = await supabaseAdmin.from('user_roles').insert([{
      user_id: userId,
      role: userData.role
    }]);

    if (roleError) {
      return res.status(400).json({ error: roleError.message });
    }

    // 4. Vincular estudiante si aplica
    if (userData.role === 'acudiente' && userData.student_id) {
      const { error: guardianError } = await supabaseAdmin.from('student_guardians').insert([{
        student_id: userData.student_id,
        user_id: userId,
        relationship: 'Acudiente',
        is_primary: true
      }]);

      if (guardianError) {
        console.warn('User created but failed to link student:', guardianError);
      }
    }

    return res.status(200).json({ success: true, user_id: userId });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
}
