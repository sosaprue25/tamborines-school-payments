import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useRoles } from '@/hooks/useRoles';
import { supabase } from '@/lib/supabase';
import { useForm, type FieldErrors } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { paymentUploadSchema, type PaymentUploadInput } from '@/lib/validators';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { ArrowLeft, Clock, CheckCircle2, GraduationCap, Camera, Calendar, Check, Search, X } from 'lucide-react';
import { DataAuthorizationModal } from '@/components/DataAuthorizationModal';
import type { Student, PaymentConcept } from '@/lib/types';
import logoTamborines from '@/assets/logo-tamborines.jpg';
import { PaymentFloatingButton } from '@/components/PaymentFloatingButton';


// Multi-select para estudiantes
interface MultiSelectEstudianteProps {
  students: Student[];
  selected: string[];
  onChange: (values: string[]) => void;
  error?: string;
}

function MultiSelectEstudiante({ students, selected, onChange, error }: MultiSelectEstudianteProps) {
  const [input, setInput] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const filtered = input
    ? students.filter(s => s.full_name.toLowerCase().includes(input.toLowerCase()) || s.document_id.includes(input))
    : students;
  return (
    <div className="relative mt-1">
      <input
        className={`w-full border rounded px-3 py-2.5 text-sm focus:outline-none focus:ring ${error ? 'border-destructive' : 'border-input'}`}
        placeholder="Buscar o seleccionar estudiante(s)"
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
        <ul className="absolute z-10 bg-white border w-full mt-1 rounded shadow max-h-48 overflow-auto left-0 right-0 sm:max-h-64">
          {filtered.map(s => (
            <li
              key={s.id}
              className={`px-3 py-2.5 text-sm cursor-pointer hover:bg-primary/10 ${selected.includes(s.id) ? 'bg-primary/10 font-bold' : ''}`}
              onMouseDown={() => {
                if (selected.includes(s.id)) {
                  onChange(selected.filter(id => id !== s.id));
                } else {
                  onChange([...selected, s.id]);
                }
                setInput('');
              }}
            >
              {s.full_name} ({s.document_id})
            </li>
          ))}
        </ul>
      )}
      {selected.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-2">
          {selected.map(id => {
            const s = students.find(x => x.id === id);
            return s ? (
              <span key={id} className="bg-primary/10 px-2 py-1 rounded text-xs flex items-center gap-1">
                <span className="truncate max-w-[120px] sm:max-w-none">{s.full_name}</span>
                <button type="button" onClick={() => onChange(selected.filter(x => x !== id))} className="ml-1 text-destructive flex-shrink-0">×</button>
              </span>
            ) : null;
          })}
        </div>
      )}
      {error && <p className="text-xs sm:text-sm text-destructive mt-1">{error}</p>}
    </div>
  );
}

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
        className={`w-full border rounded px-3 py-2.5 text-sm focus:outline-none focus:ring ${error ? 'border-destructive' : 'border-input'}`}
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
        <ul className="absolute z-10 bg-white border w-full mt-1 rounded shadow max-h-48 overflow-auto left-0 right-0 sm:max-h-64">
          {filtered.map(c => (
            <li
              key={c.id}
              className={`px-3 py-2.5 text-sm cursor-pointer hover:bg-primary/10 ${selected.includes(c.id) ? 'bg-primary/10 font-bold' : ''}`}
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
        <div className="flex flex-wrap gap-2 mt-2">
          {selected.map(id => {
            const c = concepts.find(x => x.id === id);
            return c ? (
              <span key={id} className="bg-primary/10 px-2 py-1 rounded text-xs flex items-center gap-1">
                <span className="truncate max-w-[120px] sm:max-w-none">{c.name}</span>
                <button type="button" onClick={() => onChange(selected.filter(x => x !== id))} className="ml-1 text-destructive flex-shrink-0">×</button>
              </span>
            ) : null;
          })}
        </div>
      )}
      {error && <p className="text-xs sm:text-sm text-destructive mt-1">{error}</p>}
    </div>
  );
}

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// Detecta el tipo REAL del archivo por su firma (magic bytes), sin depender del
// nombre ni del MIME que reporte el celular. Es la forma más confiable: algunos
// teléfonos (p. ej. Xiaomi/Redmi, Samsung) entregan la foto sin extensión y sin
// tipo, y así igual la reconocemos y la dejamos subir.
async function sniffFileType(file: File): Promise<{ ext: string; contentType: string } | null> {
  try {
    const buf = new Uint8Array(await file.slice(0, 16).arrayBuffer());
    // PDF  -> "%PDF"
    if (buf[0] === 0x25 && buf[1] === 0x50 && buf[2] === 0x44 && buf[3] === 0x46)
      return { ext: 'pdf', contentType: 'application/pdf' };
    // JPEG -> FF D8 FF
    if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff)
      return { ext: 'jpg', contentType: 'image/jpeg' };
    // PNG  -> 89 50 4E 47
    if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47)
      return { ext: 'png', contentType: 'image/png' };
    // GIF  -> "GIF"
    if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46)
      return { ext: 'gif', contentType: 'image/gif' };
    // WEBP -> "RIFF"...."WEBP"
    if (buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46 &&
        buf[8] === 0x57 && buf[9] === 0x45 && buf[10] === 0x42 && buf[11] === 0x50)
      return { ext: 'webp', contentType: 'image/webp' };
    // HEIC/HEIF (iPhone) -> en los bytes 4-7 "ftyp" y marca heic/heif/mif1/msf1
    if (buf[4] === 0x66 && buf[5] === 0x74 && buf[6] === 0x79 && buf[7] === 0x70) {
      const brand = String.fromCharCode(buf[8], buf[9], buf[10], buf[11]).toLowerCase();
      if (brand.startsWith('hei') || brand.startsWith('mif') || brand.startsWith('msf'))
        return { ext: 'heic', contentType: 'image/heic' };
    }
    return null;
  } catch {
    return null;
  }
}

export default function SubirComprobante() {
  const { user } = useAuth();
  const { isSuperAdmin, roles } = useRoles();
  const navigate = useNavigate();
  const [students, setStudents] = useState<Student[]>([]);
  const [concepts, setConcepts] = useState<PaymentConcept[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const [activated, setActivated] = useState(false);
  const [charges, setCharges] = useState<any[]>([]);
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [selectedConceptIds, setSelectedConceptIds] = useState<string[]>([]);
  const [studentPaymentAmounts, setStudentPaymentAmounts] = useState<Record<string, number>>({});
  const [showConsentModal, setShowConsentModal] = useState(false);
  const [studentQuery, setStudentQuery] = useState('');
  const [studentPayments, setStudentPayments] = useState<any[]>([]);

  const { register, handleSubmit, setValue, formState: { errors } } = useForm<PaymentUploadInput>({
    resolver: zodResolver(paymentUploadSchema),
    defaultValues: { reason: 'mensualidad' },
  });

  const getMissingSubmissionIssues = (formErrors?: FieldErrors<PaymentUploadInput>) => {
    const issues: string[] = [];

    if (!selectedStudentIds.length) {
      issues.push('selecciona al menos un estudiante');
    }

    if (!selectedConceptIds.length) {
      issues.push('selecciona al menos un concepto o mes');
    }

    if (!file) {
      issues.push('adjunta el comprobante');
    }

    if (selectedStudentIds.some(studentId => !studentPaymentAmounts[studentId] || studentPaymentAmounts[studentId] <= 0)) {
      issues.push('ingresa un monto válido para cada estudiante');
    }

    if (formErrors?.student_id?.message) {
      issues.push(String(formErrors.student_id.message));
    }

    if (formErrors?.concept_id?.message) {
      issues.push(String(formErrors.concept_id.message));
    }

    if (formErrors?.reason?.message) {
      issues.push(String(formErrors.reason.message));
    }

    if (formErrors?.amount?.message) {
      issues.push(String(formErrors.amount.message));
    }

    return issues;
  };

  useEffect(() => {
    if (user) {
      checkActivation();
    }
  }, [user]);

  const checkConsent = async () => {
    if (!user) return;
    
    try {
      const { data } = await supabase
        .from('user_consents')
        .select('id, accepted')
        .eq('user_id', user.id)
        .eq('consent_type', 'data_authorization')
        .maybeSingle();
      
      // Si no hay registro de consentimiento o no fue aceptado, mostrar modal
      if (!data || !data.accepted) {
        setShowConsentModal(true);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error checking consent:', error);
      return false;
    }
  };

  const handleConsent = async (accepted: boolean) => {
    if (!user) return;
    
    try {
      // Verificar si ya existe un registro
      const { data: existing } = await supabase
        .from('user_consents')
        .select('id')
        .eq('user_id', user.id)
        .eq('consent_type', 'data_authorization')
        .maybeSingle();

      if (existing) {
        // Actualizar registro existente
        await supabase
          .from('user_consents')
          .update({
            accepted,
            accepted_at: new Date().toISOString(),
          })
          .eq('id', existing.id);
      } else {
        // Crear nuevo registro
        await supabase
          .from('user_consents')
          .insert({
            user_id: user.id,
            consent_type: 'data_authorization',
            accepted,
            accepted_at: new Date().toISOString(),
          });
      }

      if (accepted) {
        setShowConsentModal(false);
      }
    } catch (error: any) {
      console.error('Error saving consent:', error);
    }
  };

  const checkActivation = async () => {
    setChecking(true);
    try {
      // Super admins always have access
      if (isSuperAdmin) {
        setActivated(true);
        loadStudents();
        loadConcepts();
        return;
      }

      // Verificar consentimiento primero para no-super admins
      const needsConsent = await checkConsent();
      if (needsConsent) {
        setChecking(false);
        return;
      }
      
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
    // Super admins y admins ven todos los estudiantes
    if (isSuperAdmin || roles.includes('admin')) {
      const { data } = await supabase
        .from('students')
        .select('id, full_name, document_id')
        .order('full_name');
      
      setStudents(data || []);
    } else {
      // Acudientes solo ven sus estudiantes vinculados
      const { data } = await supabase
        .from('student_guardians')
        .select('students(id, full_name, document_id)')
        .eq('user_id', user!.id);
      
      setStudents(data?.map((d: any) => d.students).filter(Boolean) || []);
    }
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

  const handleStudentChange = async (studentIds: string[]) => {
    setSelectedStudentIds(studentIds);
    setValue('student_id', studentIds.length > 0 ? studentIds[0] : '');
    // Al cambiar de estudiante, reiniciamos los meses elegidos y los montos para
    // que el "inteligente" (ya pagados / falta pagar) se recalcule desde cero.
    setStudentPaymentAmounts({});
    setSelectedConceptIds([]);
    setValue('concept_id', '');
    setValue('amount', 0);

    if (studentIds.length === 0) {
      setCharges([]);
      setStudentPayments([]);
      return;
    }

    // Cargar cargos (lo que deben) y pagos (lo que ya enviaron / les aprobaron)
    // de todos los estudiantes seleccionados, para saber qué meses ya están al día.
    try {
      const [{ data: chargeData }, { data: payData }] = await Promise.all([
        supabase
          .from('student_charges')
          .select('*, payment_concepts(name)')
          .in('student_id', studentIds),
        supabase
          .from('payments')
          .select('concept_id, student_id, amount, status')
          .in('student_id', studentIds),
      ]);

      setCharges(chargeData || []);
      setStudentPayments(payData || []);
    } catch (error) {
      console.error('Error loading charges:', error);
    }
  };

  // Si el papá tiene UN SOLO hijo, lo elegimos automáticamente para que no tenga
  // que tocar nada en el Paso 1 (los papás del test no sabían que debían tocar).
  useEffect(() => {
    if (students.length === 1 && selectedStudentIds.length === 0) {
      handleStudentChange([students[0].id]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [students]);


  // Cuando cambia la selección de conceptos/meses
  const handleConceptsChange = (conceptIds: string[]) => {
    setSelectedConceptIds(conceptIds);
    
    // Calcular monto sugerido para cada estudiante: solo lo que FALTA por pagar
    // (lo que debe menos lo ya abonado), no el valor completo del mes.
    const amounts: Record<string, number> = {};
    selectedStudentIds.forEach(studentId => {
      let total = 0;
      conceptIds.forEach(conceptId => {
        const concept = concepts.find(c => c.id === conceptId);
        // La inscripción NO suma un valor automático: el papá escribe el total y
        // el excedente sobre las mensualidades se toma como inscripción.
        if (concept?.concept_type === 'inscripcion') return;
        const charge = charges.find(c => c.concept_id === conceptId && c.student_id === studentId);
        if (charge) {
          total += Math.max(Number(charge.amount_due) - Number(charge.amount_paid || 0), 0);
        } else {
          total += Number(concept?.amount || 0);
        }
      });
      amounts[studentId] = total;
    });
    
    setStudentPaymentAmounts(amounts);
    setValue('concept_id', conceptIds.join(','));
    
    // Establecer el monto de forma_upload para la validación (suma de todos)
    const totalAmount = Object.values(amounts).reduce((sum, a) => sum + a, 0);
    setValue('amount', totalAmount);
  };


  const onSubmit = async (data: PaymentUploadInput) => {
    const issues = getMissingSubmissionIssues();
    if (issues.length > 0) {
      toast.error(`Completa estos datos: ${issues.join(' · ')}`);
      return;
    }

    if (file.size > 50 * 1024 * 1024) {
      toast.error('El archivo no puede superar 50MB');
      return;
    }

    // Aceptamos CUALQUIER imagen (incluyendo las del iPhone .heic/.heif y las
    // de galería .webp) o un PDF. Antes solo se permitían jpg/jpeg/png/pdf, y
    // por eso en el iPhone fallaba: al TOMAR la foto en el momento el sistema
    // la entrega como JPEG (sí subía), pero al ELEGIR una foto ya guardada la
    // entrega como .heic (image/heic) — y quedaba rechazada. Validamos por
    // tipo MIME o por extensión; con cualquiera de los dos que sirva, subimos.
    const mimeType = (file.type || '').toLowerCase();
    // Nombre sin extensión real (algunos gestores/Drive entregan el archivo
    // sin punto): en ese caso no tomamos la última palabra como "extensión".
    const hasDot = file.name.includes('.');
    const nameExt = hasDot ? (file.name.split('.').pop() || '').toLowerCase() : '';

    // 1º y más confiable: la firma real del archivo (sirve para pantallazos y
    // fotos del Redmi/Samsung/iPhone aunque lleguen sin nombre ni tipo).
    const sniffed = await sniffFileType(file);

    const imageExts = ['jpg', 'jpeg', 'png', 'heic', 'heif', 'webp', 'gif', 'bmp', 'tiff', 'tif'];
    const isPdf = mimeType === 'application/pdf' || nameExt === 'pdf';
    const isImage = mimeType.startsWith('image/') || imageExts.includes(nameExt);

    if (!sniffed && !isPdf && !isImage) {
      toast.error(
        `Solo se permiten imágenes (JPG, PNG, HEIC…) o PDF. Archivo recibido: "${file.name || 'sin nombre'}" (tipo: ${file.type || 'desconocido'}).`
      );
      return;
    }

    // Extensión y contentType: confiamos primero en la firma; si no la hubo,
    // usamos la extensión del nombre, luego el MIME, y por último jpg/pdf.
    const mimeSub = (mimeType.split('/')[1] || '').replace('jpeg', 'jpg').replace('x-', '');
    const ext = sniffed?.ext
      ?? (nameExt && nameExt.length <= 5 ? nameExt : (isPdf ? 'pdf' : (mimeSub || 'jpg')));
    const contentType = sniffed?.contentType
      ?? (mimeType || (isPdf ? 'application/pdf' : 'image/jpeg'));

    setLoading(true);
    try {
      const now = new Date();
      const filePath = `payments/${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}/${crypto.randomUUID()}.${ext}`;

      const { error: upErr } = await supabase.storage
        .from('payment-receipts')
        .upload(filePath, file, { contentType });
      if (upErr) throw upErr;

      // Para cada estudiante seleccionado
      for (const studentId of selectedStudentIds) {
        const totalStudentPayment = studentPaymentAmounts[studentId] || 0;
        
        // Obtener los charges para este estudiante en los conceptos seleccionados
        const studentCharges = charges.filter(
          c => c.student_id === studentId && selectedConceptIds.includes(c.concept_id)
        );
        
        // Distribuir el monto total entre los conceptos seleccionados.
        const paymentDistribution: Record<string, number> = {};

        // Orden: primero las mensualidades (con cargo) y de ÚLTIMO los conceptos
        // SIN cargo fijo (p. ej. la inscripción). Así, si el papá paga de más, el
        // excedente sobre las mensualidades se toma como inscripción.
        // Ej: mensualidad 300 y paga 450 -> 300 a la mensualidad, 150 a inscripción.
        const rankConcept = (id: string) => {
          const c = concepts.find(x => x.id === id);
          if (c?.concept_type === 'inscripcion') return 2; // la inscripción, siempre al final
          return studentCharges.some(ch => ch.concept_id === id) ? 0 : 1;
        };
        const orderedConceptIds = [...selectedConceptIds].sort((a, b) => rankConcept(a) - rankConcept(b));

        let remainingAmount = totalStudentPayment;

        for (let i = 0; i < orderedConceptIds.length; i++) {
          const conceptId = orderedConceptIds[i];
          const isLastConcept = i === orderedConceptIds.length - 1;

          // Saldo real pendiente de este concepto (lo que debe menos lo abonado)
          const chargeForConcept = studentCharges.find(c => c.concept_id === conceptId);
          const amountDue = chargeForConcept
            ? Math.max(Number(chargeForConcept.amount_due) - Number(chargeForConcept.amount_paid || 0), 0)
            : 0;

          if (isLastConcept) {
            // En el último concepto, asignar todo lo que queda
            paymentDistribution[conceptId] = remainingAmount;
          } else {
            // En los demás, asignar hasta el saldo pendiente
            const amountToAssign = Math.min(remainingAmount, amountDue);
            paymentDistribution[conceptId] = amountToAssign;
            remainingAmount -= amountToAssign;
          }
        }
        
        // Crear los registros de pago con los montos distribuidos
        for (const conceptId of selectedConceptIds) {
          const amountToRecord = paymentDistribution[conceptId] || 0;
          
          const { data: charge } = await supabase
            .from('student_charges')
            .select('id')
            .eq('student_id', studentId)
            .eq('concept_id', conceptId)
            .maybeSingle();

          const { error: pErr } = await supabase.from('payments').insert({
            student_id: studentId,
            guardian_user_id: user!.id,
            concept_id: conceptId,
            charge_id: charge?.id || null,
            reason: data.reason,
            amount: amountToRecord,
            receipt_path: filePath,
            receipt_mime: contentType,
            status: 'pago_guardado',
            note: data.note || null,
          });
          if (pErr) throw pErr;
        }
      }

      toast.success(`¡Comprobante ${file.name} enviado exitosamente! Será revisado pronto.`);
      navigate('/panel');
    } catch (error: any) {
      toast.error(error.message || 'Error al subir comprobante');
    } finally {
      setLoading(false);
    }
  };

  if (checking) {
    return (
      <div className="flex items-center justify-center min-h-screen sm:min-h-[60vh] p-4">
        <div className="h-8 w-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // Mostrar modal de consentimiento si es necesario
  if (showConsentModal) {
    return (
      <>
        <DataAuthorizationModal 
          open={showConsentModal} 
          userId={user!.id} 
          onConsent={handleConsent}
        />
      </>
    );
  }

  if (!activated) {
    return (
      <div className="flex items-center justify-center min-h-screen sm:min-h-[60vh] p-4">
        <Card className="w-full max-w-sm text-center">
          <CardContent className="py-8 sm:py-12 space-y-4">
            <img 
              src={logoTamborines} 
              alt="Tamborines" 
              className="h-16 sm:h-20 w-16 sm:w-20 mx-auto rounded-2xl object-cover shadow" 
            />
            <Clock className="h-10 sm:h-12 w-10 sm:w-12 text-warning mx-auto" />
            <h2 className="text-lg sm:text-xl font-extrabold">Cuenta Pendiente de Activación</h2>
            <p className="text-muted-foreground text-xs sm:text-sm px-2">
              Tu cuenta aún no ha sido activada. El administrador debe asignarte el valor de la mensualidad antes de que puedas subir comprobantes.
            </p>
            <Link to="/panel" className="block">
              <Button variant="outline" className="w-full mt-4">
                <ArrowLeft className="h-4 w-4 mr-2" /> Volver al panel
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const canSeePaymentButton = user?.email === 'ldanielahb@gmail.com' || isSuperAdmin || roles.includes('admin') ;

  // ---- "Inteligencia" del paso 2: nombres legibles + estado de cada mes ----
  const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

  // Nombre corto y legible del concepto (para que NO se corte en el celular)
  const conceptLabel = (c: PaymentConcept): { short: string; sub: string } => {
    if (c.month && c.month >= 1 && c.month <= 12) return { short: MESES[c.month - 1], sub: c.year ? String(c.year) : '' };
    if (c.concept_type === 'inscripcion') return { short: 'Inscripción', sub: c.year ? String(c.year) : '' };
    const cleaned = c.name.replace(/^mensualidad\s*/i, '').trim();
    return { short: cleaned || c.name, sub: '' };
  };

  // Estado de un mes/concepto para los estudiantes seleccionados:
  //  - 'pagado'   -> ya está al día (no se puede volver a elegir)
  //  - 'revision' -> ya enviaron un comprobante y está en revisión (no reelegir)
  //  - 'falta'    -> todavía lo deben (se resalta y se puede elegir)
  //  - 'otro'     -> sin cargo asociado (disponible, por si acaso)
  type ConceptKind = 'pagado' | 'revision' | 'falta' | 'otro';
  const conceptState = (c: PaymentConcept): { kind: ConceptKind; remaining: number } => {
    let hasCharge = false;
    let dueFromCharges = 0;
    for (const sid of selectedStudentIds) {
      const ch = charges.find(x => x.student_id === sid && x.concept_id === c.id);
      if (ch) {
        hasCharge = true;
        dueFromCharges += Math.max(Number(ch.amount_due) - Number(ch.amount_paid || 0), 0);
      }
    }
    let approved = 0;
    let pendingReview = false;
    for (const p of studentPayments) {
      if (p.concept_id !== c.id || !selectedStudentIds.includes(p.student_id)) continue;
      if (p.status === 'pago_revisado') approved += Number(p.amount);
      if (p.status === 'pago_guardado' || p.status === 'procesando_pago') pendingReview = true;
    }
    const remaining = Math.max(dueFromCharges - approved, 0);
    // La INSCRIPCIÓN nunca muestra un valor fijo: el papá escribe cuánto pagó.
    if (c.concept_type === 'inscripcion') {
      if ((hasCharge || approved > 0) && remaining === 0) return { kind: 'pagado', remaining: 0 };
      if (pendingReview) return { kind: 'revision', remaining: 0 };
      return { kind: 'falta', remaining: 0 };
    }
    if ((hasCharge || approved > 0) && remaining === 0) return { kind: 'pagado', remaining: 0 };
    if (pendingReview) return { kind: 'revision', remaining };
    if (hasCharge && remaining > 0) return { kind: 'falta', remaining };
    return { kind: 'otro', remaining: 0 };
  };

  const money = (n: number) => `$${Math.round(n).toLocaleString('es-CO')}`;

  const handleInvalidSubmit = (formErrors: FieldErrors<PaymentUploadInput>) => {
    const issues = getMissingSubmissionIssues(formErrors);
    if (issues.length > 0) {
      toast.error(`Completa estos datos: ${issues.join(' · ')}`);
      return;
    }

    toast.error('Revisa los campos del formulario antes de enviar el comprobante.');
  };

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto space-y-4">
        <Link
          to="/panel"
          className="inline-flex items-center text-xs font-medium text-muted-foreground transition-colors hover:text-foreground sm:text-sm"
        >
          <ArrowLeft className="mr-1 h-4 w-4 flex-shrink-0" /> Volver al panel
        </Link>

        {/* Título simple de la página (sin ícono ni recuadro, para que NO parezca
            un botón de acción como el de "Subir Comprobante" del panel). */}
        <div>
          <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">Registra tu pago</h1>
          <p className="text-sm text-muted-foreground">Sigue estos 3 pasos y envía tu comprobante.</p>
        </div>

        <Card className="w-full">
          <CardContent className="pt-5 sm:pt-6 px-4 sm:px-6">
            <form onSubmit={handleSubmit(onSubmit, handleInvalidSubmit)} className="space-y-7">
              {/* Guía sencilla para los papás */}
              <div className="rounded-2xl bg-primary/5 border border-primary/20 p-4">
                <p className="text-sm font-bold text-foreground">¿Cómo registrar tu pago? Es fácil:</p>
                <p className="mt-1 text-sm text-muted-foreground leading-relaxed">
                  Toca tu <strong>hijo/a</strong>, luego el <strong>mes</strong> que pagaste, adjunta la <strong>foto del comprobante</strong> y presiona <strong>Enviar</strong>. ¡Listo!
                </p>
              </div>

              {/* PASO 1 · Estudiante */}
              <div>
                <div className="mb-3 flex items-center gap-2.5">
                  <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-extrabold">1</span>
                  <Label className="text-base font-bold">¿De quién es el pago?</Label>
                </div>

                {/* Estudiantes ya elegidos (chips) */}
                {selectedStudentIds.length > 0 && (
                  <div className="mb-3 flex flex-wrap gap-2">
                    {students.filter(s => selectedStudentIds.includes(s.id)).map(s => (
                      <span key={s.id} className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1.5 text-sm font-bold text-primary-foreground shadow-soft-sm">
                        <GraduationCap className="h-4 w-4 flex-shrink-0" />
                        <span className="max-w-[160px] truncate">{s.full_name}</span>
                        <button
                          type="button"
                          aria-label={`Quitar a ${s.full_name}`}
                          onClick={() => handleStudentChange(selectedStudentIds.filter(id => id !== s.id))}
                          className="ml-0.5 rounded-full p-0.5 transition-colors hover:bg-white/25"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                {/* Instrucción clara: la persona del test no sabía que debía TOCAR. */}
                <p className="mb-3 text-sm font-semibold text-foreground">
                  {students.length > 6 ? 'Escribe y toca el nombre de tu hijo/a:' : 'Toca el nombre de tu hijo/a para elegirlo:'}
                </p>

                {/* Buscador SOLO cuando hay muchos (admin). Los papás con pocos
                    hijos ven los botones directo, sin tener que escribir nada. */}
                {students.length > 6 && (
                  <div className="relative mb-3">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      value={studentQuery}
                      onChange={e => setStudentQuery(e.target.value)}
                      placeholder="Escribe el nombre para buscarlo..."
                      className="h-14 rounded-2xl border-2 pl-11 text-base"
                      autoComplete="off"
                    />
                  </div>
                )}

                {/* Lista de estudiantes como botones grandes y obvios */}
                {(() => {
                  const q = studentQuery.trim().toLowerCase();
                  const many = students.length > 6;
                  const list = (many && q)
                    ? students.filter(s =>
                        s.full_name.toLowerCase().includes(q) ||
                        (s.document_id || '').toLowerCase().includes(q))
                    : (many ? [] : students);

                  if (many && !q) {
                    return <p className="rounded-xl bg-muted/50 px-4 py-3 text-sm text-muted-foreground">Empieza a escribir el nombre y aparecerá aquí.</p>;
                  }
                  if (many && q && list.length === 0) {
                    return <p className="rounded-xl bg-muted/50 px-4 py-3 text-sm text-muted-foreground">No encontramos a nadie con “{studentQuery}”. Revisa cómo se escribe el nombre.</p>;
                  }
                  return (
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {list.map(s => {
                        const active = selectedStudentIds.includes(s.id);
                        return (
                          <button
                            type="button"
                            key={s.id}
                            onClick={() => {
                              handleStudentChange(active ? selectedStudentIds.filter(id => id !== s.id) : [...selectedStudentIds, s.id]);
                              setStudentQuery('');
                            }}
                            className={`flex items-center gap-3 rounded-2xl border-2 p-4 text-left transition-all ${
                              active ? 'border-primary bg-primary/10 shadow-soft-sm' : 'border-border bg-background hover:border-primary/40 hover:bg-muted/40'
                            }`}
                          >
                            <span className={`flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl ${active ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
                              <GraduationCap className="h-6 w-6" />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate font-bold text-sm">{s.full_name}</span>
                              <span className="block truncate text-xs text-muted-foreground">Doc: {s.document_id}</span>
                            </span>
                            {/* Círculo de selección: vacío = se puede elegir, verde = elegido */}
                            <span className={`flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full border-2 transition-colors ${active ? 'border-primary bg-primary text-primary-foreground' : 'border-muted-foreground/40 text-transparent'}`}>
                              <Check className="h-4 w-4" />
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  );
                })()}
                {errors.student_id?.message && <p className="mt-2 text-sm text-destructive">{errors.student_id.message}</p>}
              </div>

              {/* PASO 2 · Mes / Concepto */}
              <div>
                <div className="mb-3 flex items-center gap-2.5">
                  <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-extrabold">2</span>
                  <Label className="text-base font-bold">¿Qué mes estás pagando?</Label>
                </div>
                {selectedStudentIds.length === 0 ? (
                  <p className="rounded-xl bg-muted/50 px-4 py-3 text-sm text-muted-foreground">Primero elige a tu hijo/a.</p>
                ) : (
                  (() => {
                    const groups: Record<ConceptKind, PaymentConcept[]> = { falta: [], revision: [], pagado: [], otro: [] };
                    const stateById: Record<string, { kind: ConceptKind; remaining: number }> = {};
                    concepts.forEach(c => {
                      const st = conceptState(c);
                      stateById[c.id] = st;
                      groups[st.kind].push(c);
                    });

                    // Tarjeta de un mes que SÍ se puede elegir (falta pagar u "otro")
                    const SelectableCard = (c: PaymentConcept, highlight: boolean) => {
                      const active = selectedConceptIds.includes(c.id);
                      const { short, sub } = conceptLabel(c);
                      const st = stateById[c.id];
                      return (
                        <button
                          type="button"
                          key={c.id}
                          onClick={() => handleConceptsChange(active ? selectedConceptIds.filter(id => id !== c.id) : [...selectedConceptIds, c.id])}
                          className={`flex flex-col gap-1 rounded-2xl border-2 p-3.5 text-left transition-all ${
                            highlight
                              ? (active
                                  ? 'border-warning bg-warning/15 shadow-soft-sm'
                                  : 'border-warning/40 bg-warning/5 hover:border-warning hover:bg-warning/10')
                              : (active
                                  ? 'border-primary bg-primary/10 shadow-soft-sm'
                                  : 'border-border bg-background hover:border-primary/40 hover:bg-muted/40')
                          }`}
                        >
                          <span className="flex items-center justify-between gap-2">
                            <span className="flex items-center gap-2">
                              <Calendar className={`h-4 w-4 flex-shrink-0 ${highlight ? 'text-warning' : active ? 'text-primary' : 'text-muted-foreground'}`} />
                              <span className="text-sm font-bold leading-tight">{short}</span>
                            </span>
                            {active && <Check className={`h-5 w-5 flex-shrink-0 ${highlight ? 'text-warning' : 'text-primary'}`} />}
                          </span>
                          {(sub || (highlight && st.remaining > 0)) && (
                            <span className="flex items-center gap-2 pl-6">
                              {sub && <span className="text-[11px] text-muted-foreground">{sub}</span>}
                              {highlight && st.remaining > 0 && <span className="ml-auto text-xs font-extrabold text-warning">{money(st.remaining)}</span>}
                            </span>
                          )}
                        </button>
                      );
                    };

                    // Tarjeta bloqueada: ya pagado o en revisión (no se puede reelegir)
                    const LockedCard = (c: PaymentConcept, kind: 'pagado' | 'revision') => {
                      const { short, sub } = conceptLabel(c);
                      const isPaid = kind === 'pagado';
                      return (
                        <div
                          key={c.id}
                          className={`flex flex-col gap-1 rounded-2xl border-2 p-3.5 ${
                            isPaid ? 'border-primary/30 bg-primary/5' : 'border-border bg-muted/40'
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            {isPaid ? <CheckCircle2 className="h-4 w-4 flex-shrink-0 text-primary" /> : <Clock className="h-4 w-4 flex-shrink-0 text-muted-foreground" />}
                            <span className="text-sm font-bold leading-tight text-foreground">{short}</span>
                          </span>
                          <span className="flex items-center gap-2 pl-6">
                            {sub && <span className="text-[11px] text-muted-foreground">{sub}</span>}
                            <span className={`ml-auto text-[11px] font-bold ${isPaid ? 'text-primary' : 'text-muted-foreground'}`}>{isPaid ? 'Pagado' : 'En revisión'}</span>
                          </span>
                        </div>
                      );
                    };

                    const nothingPending = groups.falta.length === 0 && groups.otro.length === 0;

                    return (
                      <div className="space-y-4">
                        {/* Resumen inteligente: qué le falta / si está al día */}
                        {groups.falta.length > 0 ? (
                          <p className="rounded-xl border border-warning/30 bg-warning/10 px-4 py-2.5 text-sm font-semibold text-foreground">
                            Te {groups.falta.length === 1 ? 'falta' : 'faltan'} <span className="font-extrabold text-warning">{groups.falta.length}</span> {groups.falta.length === 1 ? 'mes' : 'meses'} por pagar. Toca el que vas a pagar.
                          </p>
                        ) : nothingPending ? (
                          <p className="flex items-center gap-2 rounded-xl border border-primary/20 bg-primary/10 px-4 py-2.5 text-sm font-bold text-primary"><CheckCircle2 className="h-4 w-4 flex-shrink-0" /> ¡Estás al día! No tienes meses pendientes.</p>
                        ) : (
                          <p className="rounded-xl border border-border bg-muted/40 px-4 py-2.5 text-sm font-semibold text-foreground">Tus pagos están en revisión. Te avisaremos cuando los aprueben.</p>
                        )}

                        {groups.falta.length > 0 && (
                          <div>
                            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">Te falta pagar</p>
                            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">{groups.falta.map(c => SelectableCard(c, true))}</div>
                          </div>
                        )}

                        {groups.revision.length > 0 && (
                          <div>
                            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">En revisión (ya los enviaste)</p>
                            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">{groups.revision.map(c => LockedCard(c, 'revision'))}</div>
                          </div>
                        )}

                        {groups.pagado.length > 0 && (
                          <div>
                            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">Ya pagados</p>
                            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">{groups.pagado.map(c => LockedCard(c, 'pagado'))}</div>
                          </div>
                        )}

                        {groups.otro.length > 0 && (
                          <details open={groups.falta.length === 0} className="rounded-xl border border-border bg-muted/20 px-3 py-2.5">
                            <summary className="cursor-pointer text-xs font-bold uppercase tracking-wide text-muted-foreground">Otros conceptos ({groups.otro.length})</summary>
                            <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">{groups.otro.map(c => SelectableCard(c, false))}</div>
                          </details>
                        )}
                      </div>
                    );
                  })()
                )}
                {errors.concept_id?.message && <p className="mt-2 text-sm text-destructive">{errors.concept_id.message}</p>}
              </div>

              {/* Monto (se calcula solo; el papá solo confirma) */}
              {selectedStudentIds.length > 0 && selectedConceptIds.length > 0 && (
                <div className="rounded-2xl border-2 border-primary/20 bg-primary/5 p-4">
                  <p className="text-sm font-bold text-foreground">Monto que pagaste</p>
                  <div className="mt-3 space-y-3">
                    {selectedStudentIds.map(studentId => {
                      const student = students.find(s => s.id === studentId);
                      const amount = studentPaymentAmounts[studentId] || 0;
                      return (
                        <div key={studentId} className="flex items-center gap-3">
                          <Label className="min-w-0 flex-1 truncate text-sm text-muted-foreground">{student?.full_name}</Label>
                          <div className="flex items-center gap-1 rounded-xl border-2 border-input bg-background px-3 focus-within:border-primary">
                            <span className="text-base font-bold text-muted-foreground">$</span>
                            <Input
                              type="number"
                              inputMode="numeric"
                              step="any"
                              // En 0 dejamos el campo VACÍO (solo el "0" de guía), así al
                              // escribir 300000 no queda "0300000" ni toca borrar el 0.
                              value={amount === 0 ? '' : amount}
                              onChange={e => {
                                const parsed = parseFloat(e.target.value);
                                const newAmounts = { ...studentPaymentAmounts, [studentId]: Number.isFinite(parsed) ? parsed : 0 };
                                setStudentPaymentAmounts(newAmounts);
                                const totalAmount = Object.values(newAmounts).reduce((sum, a) => sum + a, 0);
                                setValue('amount', totalAmount);
                              }}
                              className="h-12 w-28 border-0 bg-transparent px-1 text-right text-base font-bold shadow-none focus-visible:ring-0"
                              placeholder="0"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-primary/20 pt-3">
                    <span className="text-sm font-bold">Total a registrar</span>
                    <span className="text-xl font-extrabold text-primary">${Object.values(studentPaymentAmounts).reduce((a, b) => a + b, 0).toLocaleString('es-CO')}</span>
                  </div>
                  {selectedConceptIds.some(id => concepts.find(c => c.id === id)?.concept_type === 'inscripcion') ? (
                    <p className="mt-2 rounded-lg bg-warning/10 px-3 py-2 text-xs text-foreground">
                      La <strong>inscripción</strong> no tiene un valor fijo: escribe el <strong>total</strong> que pagaste y lo que sobre por encima de las mensualidades se tomará como inscripción.
                    </p>
                  ) : (
                    <p className="mt-2 text-xs text-muted-foreground">Si el valor no es correcto, tócalo y cámbialo.</p>
                  )}
                </div>
              )}

              {/* PASO 3 · Comprobante */}
              <div>
                <div className="mb-3 flex items-center gap-2.5">
                  <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-extrabold">3</span>
                  <Label className="text-base font-bold">Adjunta la foto del comprobante</Label>
                </div>
                <label
                  className={`flex cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed px-4 py-8 text-center transition-all duration-200 ${
                    file ? 'border-primary bg-primary/15' : 'border-border bg-muted/30 hover:border-primary/50 hover:bg-muted/50'
                  }`}
                >
                  <span
                    className={`flex h-16 w-16 items-center justify-center rounded-2xl transition-colors ${
                      file ? 'bg-primary text-primary-foreground shadow-soft-md' : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    {file ? <CheckCircle2 className="h-8 w-8" /> : <Camera className="h-8 w-8" />}
                  </span>
                  {file ? (
                    <span className="text-base font-extrabold text-primary">¡Foto lista! Toca para cambiarla</span>
                  ) : (
                    <>
                      <span className="text-base font-bold text-foreground">Toca aquí para tomar o elegir la foto</span>
                      <span className="text-sm text-muted-foreground">Puedes usar la cámara o una foto que ya tengas</span>
                    </>
                  )}
                  {/* SOLO imágenes: así Android abre la GALERÍA directo (cámara +
                      fotos guardadas). Al incluir PDF, el celular abría el explorador
                      de "Archivos" y los papás no encontraban sus fotos/pantallazos. */}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={e => setFile(e.target.files?.[0] || null)}
                    className="sr-only"
                  />
                </label>
                {file && (
                  <div className="mt-2 flex items-center gap-2 rounded-xl border border-primary/40 bg-primary/5 px-3 py-2.5 text-sm text-primary">
                    <CheckCircle2 className="h-4 w-4 flex-shrink-0" />
                    <span className="truncate font-medium">{file.name}</span>
                    <span className="ml-auto flex-shrink-0 text-xs text-primary/80">{formatFileSize(file.size)}</span>
                  </div>
                )}
              </div>

              {/* Opcional: tipo de pago y nota. Se deja en el código pero OCULTA
                  para todos los usuarios (el tipo de pago queda por defecto). */}
              <details hidden className="rounded-xl border border-border bg-muted/30 px-4 py-3">
                <summary className="cursor-pointer text-sm font-semibold text-muted-foreground">Opciones avanzadas (normalmente no las necesitas)</summary>
                <div className="mt-3 space-y-3">
                  <div>
                    <Label className="text-sm">Tipo de pago</Label>
                    <Select defaultValue="mensualidad" onValueChange={v => setValue('reason', v as PaymentUploadInput['reason'])}>
                      <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="mensualidad">Mensualidad</SelectItem>
                        <SelectItem value="inscripcion">Inscripción</SelectItem>
                        <SelectItem value="otro">Otro</SelectItem>
                      </SelectContent>
                    </Select>
                    {errors.reason && <p className="mt-1 text-sm text-destructive">{errors.reason.message}</p>}
                  </div>
                  <div>
                    <Label className="text-sm">Nota para el colegio (opcional)</Label>
                    <Textarea {...register('note')} placeholder="Ej: pagué por Nequi el día 5" className="mt-1 text-sm min-h-[80px]" />
                  </div>
                </div>
              </details>

              {/* Botón de envío grande */}
              <Button type="submit" className="w-full rounded-2xl py-4 text-lg font-extrabold h-auto shadow-soft-md" disabled={loading}>
                {loading ? 'Enviando tu pago...' : <><CheckCircle2 className="mr-2 h-6 w-6 flex-shrink-0" /> Enviar mi pago</>}
              </Button>
              <p className="text-center text-xs text-muted-foreground">El colegio revisará tu pago y lo aprobará. Te avisaremos.</p>
            </form>
          </CardContent>
        </Card>
      </div>
       <PaymentFloatingButton />
    </div>
  );
}