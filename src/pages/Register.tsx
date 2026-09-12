import { useState } from 'react';
import { useGrades } from '@/lib/useGrades';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { supabase } from '@/lib/supabase';
import { studentStepSchema, guardianStepSchema, type StudentStepInput, type GuardianStepInput } from '@/lib/validators';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { Check } from 'lucide-react';
import logoTamborines from '@/assets/logo-tamborines.jpg';

export default function Register() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [students, setStudents] = useState<StudentStepInput[]>([]);
  const [currentStudent, setCurrentStudent] = useState<StudentStepInput | null>(null);
  const [guardianData, setGuardianData] = useState<GuardianStepInput | null>(null);


  const { grades } = useGrades();
  const studentForm = useForm<StudentStepInput>({
    resolver: zodResolver(studentStepSchema),
    defaultValues: currentStudent || { document_type: '', document_id: '', full_name: '', grade_id: '' },
  });

  const guardianForm = useForm<GuardianStepInput>({
    resolver: zodResolver(guardianStepSchema),
    defaultValues: guardianData || { email: '', password: '', full_name: '', document_id: '', phone: '', relationship: '' },
  });


  // Agregar estudiante a la lista y limpiar el form
  const handleAddStudent = (data: StudentStepInput) => {
    // Si no selecciona grado, asignar grado 3 por defecto
    const studentData = {
      ...data,
      grade_id: data.grade_id || '3'
    };
    setStudents(prev => [...prev, studentData]);
    setCurrentStudent(null);
    studentForm.reset({ document_type: '', document_id: '', full_name: '', grade_id: '' });
  };

  // Continuar al siguiente paso solo si hay al menos un estudiante
  const handleStep1 = () => {
    if (students.length === 0) {
      toast.error('Agrega al menos un estudiante');
      return;
    }
    setStep(2);
  };
  const handleStep2 = (data: GuardianStepInput) => { setGuardianData(data); setStep(3); };


  const handleSubmit = async () => {
    if (students.length === 0 || !guardianData) return;
    setLoading(true);
    try {
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: guardianData.email,
        password: guardianData.password,
        options: { emailRedirectTo: window.location.origin, data: { full_name: guardianData.full_name } },
      });
      if (authError) {
        if (authError.message.includes('already registered')) throw new Error('Este correo ya está registrado. Intenta iniciar sesión.');
        throw new Error(authError.message);
      }
      const userId = authData.user!.id;

      // Llama un RPC que acepte varios estudiantes, o inserta cada uno
      for (const student of students) {
        const rpcPayload = {
          _user_id: userId,
          _full_name: guardianData.full_name,
          _email: guardianData.email,
          _phone: guardianData.phone,
          _guardian_document_id: guardianData.document_id,
          _student_doc_type: student.document_type,
          _student_doc: student.document_id,
          _student_name: student.full_name,
          _student_grade: student.grade_id ? Number(student.grade_id) : 3,
          _relationship: guardianData.relationship,
        };
        // Mostrar los datos enviados para depuración
        toast("Enviando al RPC:", { description: JSON.stringify(rpcPayload) });
        console.log("Enviando al RPC fn_complete_registration:", rpcPayload);
        const { data: regData, error: regError } = await supabase.rpc('fn_complete_registration', rpcPayload);
        if (regError) throw new Error(regError.message);
        if (regData && regData.ok === false && regData.error) throw new Error(regData.error);
      }

      toast.success('¡Registro exitoso! Tu cuenta será activada cuando el administrador asigne tu mensualidad.');
      navigate('/login');
    } catch (error: any) {
      toast.error(error.message || 'Ocurrió un error al registrarse. Intenta de nuevo.');
    } finally { setLoading(false); }
  };

  const StepIndicator = () => (
    <div className="flex items-center justify-center gap-1.5 sm:gap-3 mt-3 sm:mt-4 flex-wrap">
      {[
        { n: 1, label: 'Menor' },
        { n: 2, label: 'Acudiente' },
        { n: 3, label: 'Confirmar' },
      ].map(({ n, label }) => (
        <div key={n} className="flex items-center gap-1">
          <div className={`flex items-center justify-center w-6 sm:w-7 h-6 sm:h-7 rounded-full text-xs font-bold flex-shrink-0 ${
            n < step ? 'bg-primary text-primary-foreground' :
            n === step ? 'bg-primary text-primary-foreground' :
            'bg-muted text-muted-foreground'
          }`}>
            {n < step ? <Check className="h-3 sm:h-3.5 w-3 sm:w-3.5" /> : n}
          </div>
          <span className="text-xs text-muted-foreground hidden sm:inline">{label}</span>
        </div>
      ))}
    </div>
  );

  return (
    <div className="bg-auth-gradient flex min-h-screen items-center justify-center p-4">
      <Card className="w-full max-w-lg animate-scale-in border-border/60 shadow-soft-xl">
        <CardHeader className="text-center pb-3 sm:pb-4">
          <img src={logoTamborines} alt="Hogar Infantil Tamborines" className="h-14 sm:h-16 w-14 sm:w-16 mx-auto rounded-xl object-cover shadow-soft-lg ring-4 ring-primary/10 transition-transform duration-300 hover:scale-105" />
          <h1 className="text-lg sm:text-xl font-extrabold mt-2">Registro de Acudiente</h1>
          <StepIndicator />
        </CardHeader>
        <CardContent className="pt-4 sm:pt-6">
          {step === 1 && (
            <div className="space-y-4 sm:space-y-5">
              <h2 className="font-bold text-base sm:text-lg text-foreground">Paso 1: Datos de los menores</h2>
              <form onSubmit={studentForm.handleSubmit(handleAddStudent)} className="space-y-4 border-b pb-4 mb-4">
                <div>
                  <Label className="text-sm sm:text-base">Tipo de documento</Label>
                  <Select 
                    value={studentForm.watch('document_type')} 
                    onValueChange={v => studentForm.setValue('document_type', v, { shouldValidate: true })}
                  >
                    <SelectTrigger className="mt-1.5 text-sm"><SelectValue placeholder="Seleccionar tipo" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="RC">Registro Civil</SelectItem>
                      <SelectItem value="TI">Tarjeta de Identidad</SelectItem>
                      <SelectItem value="NUIP">NUIP</SelectItem>
                    </SelectContent>
                  </Select>
                  {studentForm.formState.errors.document_type && <p className="text-xs sm:text-sm text-destructive mt-1">{studentForm.formState.errors.document_type.message}</p>}
                </div>
                <div>
                  <Label className="text-sm sm:text-base">Número de documento</Label>
                  <Input {...studentForm.register('document_id')} placeholder="Número de documento" className="mt-1.5 text-sm" />
                  {studentForm.formState.errors.document_id && <p className="text-xs sm:text-sm text-destructive mt-1">{studentForm.formState.errors.document_id.message}</p>}
                </div>
                <div>
                  <Label className="text-sm sm:text-base">Nombre completo del menor</Label>
                  <Input {...studentForm.register('full_name')} className="mt-1.5 text-sm" />
                  {studentForm.formState.errors.full_name && <p className="text-xs sm:text-sm text-destructive mt-1">{studentForm.formState.errors.full_name.message}</p>}
                </div>
                <div>
                  <Label className="text-sm sm:text-base">Grado (opcional)</Label>
                  <select
                    className="h-10 rounded-md border border-input bg-background px-3 text-sm shadow-soft-xs transition-colors hover:border-primary/40 mt-1.5 w-full focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/60"
                    {...studentForm.register('grade_id')}
                    value={studentForm.watch('grade_id')}
                    onChange={e => studentForm.setValue('grade_id', e.target.value, { shouldValidate: true })}
                  >
                    <option value="">Usa el grado predeterminado</option>
                    {grades.map(g => (
                      <option key={g.id} value={g.id}>{g.name}</option>
                    ))}
                  </select>
                </div>
                <Button type="submit" className="w-full font-bold py-2.5 h-auto text-sm">Agregar estudiante</Button>
              </form>
              {students.length > 0 && (
                <div className="mb-4">
                  <h3 className="font-bold mb-2 text-sm sm:text-base">Estudiantes agregados:</h3>
                  <ul className="space-y-2">
                    {students.map((s, i) => (
                      <li key={i} className="text-xs sm:text-sm flex items-center justify-between bg-accent p-2.5 sm:p-3 rounded gap-2">
                        <span className="truncate">{s.full_name} — {s.document_type} {s.document_id} — {grades.find(g => String(g.id) === String(s.grade_id))?.name || 'Sin asignar'}</span>
                        <button
                          type="button"
                          onClick={() => setStudents(students.filter((_, idx) => idx !== i))}
                          className="text-destructive hover:text-destructive/80 font-bold flex-shrink-0 text-base"
                        >
                          ✕
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <Button onClick={handleStep1} className="w-full font-bold py-2.5 h-auto text-sm">Siguiente →</Button>
            </div>
          )}

          {step === 2 && (
            <form onSubmit={guardianForm.handleSubmit(handleStep2)} className="space-y-4 sm:space-y-5">
              <h2 className="font-bold text-base sm:text-lg text-foreground">Paso 2: Datos del acudiente</h2>
              <div>
                <Label className="text-sm sm:text-base">Nombre completo</Label>
                <Input {...guardianForm.register('full_name')} className="mt-1.5 text-sm" />
                {guardianForm.formState.errors.full_name && <p className="text-xs sm:text-sm text-destructive mt-1">{guardianForm.formState.errors.full_name.message}</p>}
              </div>
              <div>
                <Label className="text-sm sm:text-base">Cédula</Label>
                <Input {...guardianForm.register('document_id')} placeholder="Número de cédula" className="mt-1.5 text-sm" />
                {guardianForm.formState.errors.document_id && <p className="text-xs sm:text-sm text-destructive mt-1">{guardianForm.formState.errors.document_id.message}</p>}
              </div>
              <div>
                <Label className="text-sm sm:text-base">Teléfono</Label>
                <Input {...guardianForm.register('phone')} placeholder="3001234567" className="mt-1.5 text-sm" />
                {guardianForm.formState.errors.phone && <p className="text-xs sm:text-sm text-destructive mt-1">{guardianForm.formState.errors.phone.message}</p>}
              </div>
              <div>
                <Label className="text-sm sm:text-base">Parentesco con el menor</Label>
                <Input {...guardianForm.register('relationship')} placeholder="Ej: Madre, Padre, Tío" className="mt-1.5 text-sm" />
                {guardianForm.formState.errors.relationship && <p className="text-xs sm:text-sm text-destructive mt-1">{guardianForm.formState.errors.relationship.message}</p>}
              </div>
              <div>
                <Label className="text-sm sm:text-base">Correo electrónico</Label>
                <Input type="email" {...guardianForm.register('email')} className="mt-1.5 text-sm" />
                {guardianForm.formState.errors.email && <p className="text-xs sm:text-sm text-destructive mt-1">{guardianForm.formState.errors.email.message}</p>}
              </div>
              <div>
                <Label className="text-sm sm:text-base">Contraseña</Label>
                <Input type="password" {...guardianForm.register('password')} placeholder="Mínimo 6 caracteres" className="mt-1.5 text-sm" />
                {guardianForm.formState.errors.password && <p className="text-xs sm:text-sm text-destructive mt-1">{guardianForm.formState.errors.password.message}</p>}
              </div>
              <div className="flex gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setStep(1)} className="flex-1 py-2.5 h-auto text-sm">← Atrás</Button>
                <Button type="submit" className="flex-1 font-bold py-2.5 h-auto text-sm">Siguiente →</Button>
              </div>
            </form>
          )}

          {step === 3 && (
            <div className="space-y-4 sm:space-y-5">
              <h2 className="font-bold text-base sm:text-lg text-foreground">Paso 3: Confirmación</h2>
              <div className="bg-accent rounded-lg p-3 sm:p-4 space-y-1.5 text-xs sm:text-sm">
                <h3 className="font-bold text-accent-foreground text-sm sm:text-base">Estudiantes</h3>
                <ul className="list-disc pl-5 space-y-1">
                  {students.map((s, i) => (
                    <li key={i} className="break-words">
                      {s.full_name} — {s.document_type} {s.document_id} — {grades.find(g => String(g.id) === String(s.grade_id))?.name || 'Sin asignar'}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="bg-accent rounded-lg p-3 sm:p-4 space-y-1.5 text-xs sm:text-sm">
                <h3 className="font-bold text-accent-foreground text-sm sm:text-base">Datos del acudiente</h3>
                <p>Nombre: <strong className="break-words">{guardianData?.full_name}</strong></p>
                <p>Cédula: <strong>{guardianData?.document_id}</strong></p>
                <p>Teléfono: <strong>{guardianData?.phone}</strong></p>
                <p>Parentesco: <strong>{guardianData?.relationship}</strong></p>
                <p>Correo: <strong className="break-all">{guardianData?.email}</strong></p>
              </div>
              <div className="flex gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setStep(2)} className="flex-1 py-2.5 h-auto text-sm">← Atrás</Button>
                <Button onClick={handleSubmit} disabled={loading} className="flex-1 font-bold py-2.5 h-auto text-sm">
                  {loading ? 'Registrando...' : '✓ Confirmar'}
                </Button>
              </div>
            </div>
          )}

          <p className="text-center text-xs sm:text-sm text-muted-foreground mt-6 sm:mt-8">
            ¿Ya tienes cuenta?{' '}
            <Link to="/login" className="text-primary hover:underline font-bold">Inicia sesión</Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
