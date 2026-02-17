import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { paymentUploadSchema, type PaymentUploadInput } from '@/lib/validators';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { Upload, ArrowLeft, Clock } from 'lucide-react';
import type { Student, PaymentConcept } from '@/lib/types';
import logoTamborines from '@/assets/logo-tamborines.jpg';

// Componente Combobox editable para conceptos

// Multi-select para conceptos/meses
interface MultiSelectConceptoProps {
  concepts: PaymentConcept[];
  selected: string[];
  onChange: (values: string[]) => void;
  error?: string;
}

function MultiSelectConcepto({ concepts, selected, onChange, error }: MultiSelectConceptoProps) {
  const [input, setInput] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const filtered = input
    ? concepts.filter(c => c.name.toLowerCase().includes(input.toLowerCase()))
    : concepts;
  return (
    <div className="relative mt-1">
      <input
        className={`w-full border rounded px-3 py-2 focus:outline-none focus:ring ${error ? 'border-destructive' : 'border-input'}`}
        placeholder="Buscar o escribir concepto(s)"
        value={input}
        onChange={e => {
          setInput(e.target.value);
          setShowDropdown(true);
        }}
        onFocus={() => setShowDropdown(true)}
        onBlur={() => setTimeout(() => setShowDropdown(false), 200)}
        autoComplete="off"
      />
      {showDropdown && filtered.length > 0 && (
        <ul className="absolute z-10 bg-white border w-full mt-1 rounded shadow max-h-48 overflow-auto">
          {filtered.map(c => (
            <li
              key={c.id}
              className={`px-3 py-2 cursor-pointer hover:bg-primary/10 ${selected.includes(c.id) ? 'bg-primary/10 font-bold' : ''}`}
              onMouseDown={() => {
                if (selected.includes(c.id)) {
                  onChange(selected.filter(id => id !== c.id));
                } else {
                  onChange([...selected, c.id]);
                }
                setInput('');
              }}
            >
              {c.name}
            </li>
          ))}
        </ul>
      )}
      {selected.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-2">
          {selected.map(id => {
            const c = concepts.find(x => x.id === id);
            return c ? (
              <span key={id} className="bg-primary/10 px-2 py-1 rounded text-xs flex items-center gap-1">
                {c.name}
                <button type="button" onClick={() => onChange(selected.filter(x => x !== id))} className="ml-1 text-destructive">×</button>
              </span>
            ) : null;
          })}
        </div>
      )}
      {error && <p className="text-sm text-destructive mt-1">{error}</p>}
    </div>
  );
}

export default function SubirComprobante() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [students, setStudents] = useState<Student[]>([]);
  const [concepts, setConcepts] = useState<PaymentConcept[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const [activated, setActivated] = useState(false);
  const [charges, setCharges] = useState<any[]>([]);
  const [assignedAmount, setAssignedAmount] = useState<number | null>(null);
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [selectedConceptIds, setSelectedConceptIds] = useState<string[]>([]);

  const { register, handleSubmit, setValue, formState: { errors } } = useForm<PaymentUploadInput>({
    resolver: zodResolver(paymentUploadSchema),
  });

  useEffect(() => {
    if (user) {
      checkActivation();
    }
  }, [user]);

  const checkActivation = async () => {
    setChecking(true);
    try {
      // Get student IDs linked to this guardian
      const { data: links } = await supabase
        .from('student_guardians')
        .select('student_id')
        .eq('user_id', user!.id);
      
      if (links && links.length > 0) {
        const ids = links.map(l => l.student_id);
        const { count } = await supabase
          .from('student_charges')
          .select('id', { count: 'exact', head: true })
          .in('student_id', ids);
        
        if (count && count > 0) {
          setActivated(true);
          loadStudents();
          loadConcepts();
        }
      }
    } catch (error) {
      console.error('Error checking activation:', error);
    } finally {
      setChecking(false);
    }
  };

  const loadStudents = async () => {
    try {
      const { data } = await supabase
        .from('student_guardians')
        .select('students(id, full_name, document_id)')
        .eq('user_id', user!.id);
      
      setStudents(data?.map((d: any) => d.students).filter(Boolean) || []);
    } catch (error) {
      console.error('Error loading students:', error);
    }
  };

  const loadConcepts = async () => {
    try {
      const { data } = await supabase
        .from('payment_concepts')
        .select('*')
        .eq('active', true);
      
      // Ordenar por año y mes si existen, si no por nombre
      const sorted = (data || []).sort((a, b) => {
        if (a.year && b.year && a.month && b.month) {
          if (a.year !== b.year) return a.year - b.year;
          return a.month - b.month;
        }
        if (a.month && b.month) return a.month - b.month;
        if (a.month) return -1;
        if (b.month) return 1;
        return a.name.localeCompare(b.name);
      });
      
      setConcepts(sorted);
    } catch (error) {
      console.error('Error loading concepts:', error);
    }
  };

  const handleStudentChange = async (studentId: string) => {
    setValue('student_id', studentId);
    setSelectedStudentId(studentId);
    setAssignedAmount(null);
    
    // Load charges for this student
    try {
      const { data } = await supabase
        .from('student_charges')
        .select('*, payment_concepts(name)')
        .eq('student_id', studentId);
      
      setCharges(data || []);
    } catch (error) {
      console.error('Error loading charges:', error);
    }
  };


  // Cuando cambia la selección de conceptos/meses
  const handleConceptsChange = (conceptIds: string[]) => {
    setSelectedConceptIds(conceptIds);
    // Suma los montos de los cargos seleccionados
    const selectedCharges = charges.filter(c => conceptIds.includes(c.concept_id));
    const total = selectedCharges.reduce((sum, c) => sum + Number(c.amount_due), 0);
    setAssignedAmount(conceptIds.length > 0 ? total : null);
    setValue('concept_id', conceptIds.join(',')); // Para validación, aunque el backend espera uno, lo ajustamos en el submit
    setValue('amount', total);
  };


  const onSubmit = async (data: PaymentUploadInput) => {
    if (!file) {
      toast.error('Selecciona un comprobante');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      toast.error('El archivo no puede superar 8MB');
      return;
    }
    const allowed = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
    if (!allowed.includes(file.type)) {
      toast.error('Solo se permiten archivos PDF, JPG o PNG');
      return;
    }

    if (selectedConceptIds.length === 0) {
      toast.error('Selecciona al menos un mes/concepto');
      return;
    }

    setLoading(true);
    try {
      const now = new Date();
      const ext = file.name.split('.').pop();
      const filePath = `${data.student_id}/${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}/${crypto.randomUUID()}.${ext}`;

      const { error: upErr } = await supabase.storage
        .from('payment-receipts')
        .upload(filePath, file);
      if (upErr) throw upErr;

      // Para cada concepto seleccionado, buscar el cargo y crear un pago
      for (const conceptId of selectedConceptIds) {
        const { data: charge } = await supabase
          .from('student_charges')
          .select('id')
          .eq('student_id', data.student_id)
          .eq('concept_id', conceptId)
          .maybeSingle();

        const chargeAmount = charges.find(c => c.concept_id === conceptId)?.amount_due || 0;

        const { error: pErr } = await supabase.from('payments').insert({
          student_id: data.student_id,
          guardian_user_id: user!.id,
          concept_id: conceptId,
          charge_id: charge?.id || null,
          reason: data.reason,
          amount: chargeAmount,
          receipt_path: filePath,
          receipt_mime: file.type,
          status: 'pago_guardado',
          note: data.note || null,
        });
        if (pErr) throw pErr;
      }

      toast.success('¡Comprobante enviado exitosamente! Será revisado pronto.');
      navigate('/panel');
    } catch (error: any) {
      toast.error(error.message || 'Error al subir comprobante');
    } finally {
      setLoading(false);
    }
  };

  if (checking) {
    return (
      <div className="flex items-center justify-center p-12">
        <div className="h-8 w-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!activated) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Card className="max-w-md w-full text-center">
          <CardContent className="py-12 space-y-4">
            <img 
              src={logoTamborines} 
              alt="Tamborines" 
              className="h-20 w-20 mx-auto rounded-2xl object-cover shadow" 
            />
            <Clock className="h-12 w-12 text-warning mx-auto" />
            <h2 className="text-xl font-extrabold">Cuenta Pendiente de Activación</h2>
            <p className="text-muted-foreground text-sm">
              Tu cuenta aún no ha sido activada. El administrador debe asignarte el valor de la mensualidad antes de que puedas subir comprobantes.
            </p>
            <Link to="/panel">
              <Button variant="outline" className="mt-4">
                <ArrowLeft className="h-4 w-4 mr-2" /> Volver al panel
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <Link 
        to="/panel" 
        className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground font-medium"
      >
        <ArrowLeft className="h-4 w-4 mr-1" /> Volver al panel
      </Link>
      
      <h1 className="text-2xl font-extrabold">Subir Comprobante de Pago</h1>
      
      <Card>
        <CardContent className="pt-6">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            {/* Estudiante */}
            <div>
              <Label>Estudiante *</Label>
              <Select onValueChange={handleStudentChange}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Seleccionar estudiante" />
                </SelectTrigger>
                <SelectContent>
                  {students.map(s => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.full_name} ({s.document_id})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.student_id && (
                <p className="text-sm text-destructive mt-1">{errors.student_id.message}</p>
              )}
            </div>

            {/* Conceptos/Meses */}
            <div>
              <Label>Conceptos/Meses *</Label>
              <MultiSelectConcepto
                concepts={concepts}
                selected={selectedConceptIds}
                onChange={handleConceptsChange}
                error={errors.concept_id?.message}
              />
            </div>

            {/* Razón del pago */}
            <div>
              <Label>Razón del pago *</Label>
              <Select onValueChange={v => setValue('reason', v as any)}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Seleccionar razón" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="mensualidad">Mensualidad</SelectItem>
                  <SelectItem value="inscripcion">Inscripción</SelectItem>
                  <SelectItem value="otro">Otro</SelectItem>
                </SelectContent>
              </Select>
              {errors.reason && (
                <p className="text-sm text-destructive mt-1">{errors.reason.message}</p>
              )}
            </div>

            {/* Monto pagado */}
            <div>
              <Label>
                Monto total pagado ($) *
                {assignedAmount !== null && (
                  <span className="text-muted-foreground font-normal ml-2">
                    — Sugerido por meses: ${assignedAmount.toLocaleString('es-CO')}
                  </span>
                )}
              </Label>
              <Input 
                type="number" 
                step="any" 
                {...register('amount', { valueAsNumber: true })}
                className="mt-1"
                placeholder="Ingresa el monto a pagar" 
                defaultValue={assignedAmount ?? ''}
              />
              {errors.amount && (
                <p className="text-sm text-destructive mt-1">{errors.amount.message}</p>
              )}
            </div>

            {/* Comprobante */}
            <div>
              <Label>Comprobante (PDF, JPG, PNG - máx 8MB) *</Label>
              <Input 
                type="file" 
                accept=".pdf,.jpg,.jpeg,.png" 
                onChange={e => setFile(e.target.files?.[0] || null)} 
                className="mt-1" 
              />
            </div>

            {/* Observaciones */}
            <div>
              <Label>Observaciones (opcional)</Label>
              <Textarea 
                {...register('note')} 
                placeholder="Alguna nota adicional..." 
                className="mt-1" 
              />
            </div>

            {/* Botón de envío */}
            <Button type="submit" className="w-full font-bold" disabled={loading}>
              <Upload className="h-4 w-4 mr-2" />
              {loading ? 'Enviando...' : 'Enviar Comprobante'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}