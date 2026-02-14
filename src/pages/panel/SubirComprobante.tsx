import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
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
import { Upload, ArrowLeft } from 'lucide-react';
import type { Student, PaymentConcept } from '@/lib/types';
import { Link } from 'react-router-dom';

export default function SubirComprobante() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [students, setStudents] = useState<Student[]>([]);
  const [concepts, setConcepts] = useState<PaymentConcept[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);

  const { register, handleSubmit, setValue, formState: { errors } } = useForm<PaymentUploadInput>({
    resolver: zodResolver(paymentUploadSchema),
  });

  useEffect(() => { if (user) { loadStudents(); loadConcepts(); } }, [user]);

  const loadStudents = async () => {
    const { data } = await supabase.from('student_guardians').select('students(id, full_name, document_id)').eq('user_id', user!.id);
    setStudents(data?.map((d: any) => d.students).filter(Boolean) || []);
  };

  const loadConcepts = async () => {
    const { data } = await supabase.from('payment_concepts').select('*').eq('active', true).order('name');
    setConcepts(data || []);
  };

  const onSubmit = async (data: PaymentUploadInput) => {
    if (!file) { toast.error('Selecciona un comprobante'); return; }
    if (file.size > 8 * 1024 * 1024) { toast.error('El archivo no puede superar 8MB'); return; }
    const allowed = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
    if (!allowed.includes(file.type)) { toast.error('Solo se permiten archivos PDF, JPG o PNG'); return; }

    setLoading(true);
    try {
      const now = new Date();
      const ext = file.name.split('.').pop();
      const filePath = `${data.student_id}/${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}/${crypto.randomUUID()}.${ext}`;

      const { error: upErr } = await supabase.storage.from('payment-receipts').upload(filePath, file);
      if (upErr) throw upErr;

      const { data: charge } = await supabase
        .from('student_charges').select('id')
        .eq('student_id', data.student_id).eq('concept_id', data.concept_id).maybeSingle();

      const { error: pErr } = await supabase.from('payments').insert({
        student_id: data.student_id,
        guardian_user_id: user!.id,
        concept_id: data.concept_id,
        charge_id: charge?.id || null,
        reason: data.reason,
        amount: data.amount,
        receipt_path: filePath,
        receipt_mime: file.type,
        status: 'pago_guardado',
        note: data.note || null,
      });
      if (pErr) throw pErr;

      toast.success('¡Comprobante enviado exitosamente! Será revisado pronto.');
      navigate('/panel');
    } catch (error: any) {
      toast.error(error.message || 'Error al subir comprobante');
    } finally { setLoading(false); }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <Link to="/panel" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground font-medium">
        <ArrowLeft className="h-4 w-4 mr-1" /> Volver al panel
      </Link>
      <h1 className="text-2xl font-extrabold">Subir Comprobante de Pago</h1>
      <Card>
        <CardContent className="pt-6">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div>
              <Label>Estudiante *</Label>
              <Select onValueChange={v => setValue('student_id', v)}>
                <SelectTrigger className="mt-1"><SelectValue placeholder="Seleccionar estudiante" /></SelectTrigger>
                <SelectContent>{students.map(s => <SelectItem key={s.id} value={s.id}>{s.full_name} ({s.document_id})</SelectItem>)}</SelectContent>
              </Select>
              {errors.student_id && <p className="text-sm text-destructive mt-1">{errors.student_id.message}</p>}
            </div>
            <div>
              <Label>Concepto *</Label>
              <Select onValueChange={v => setValue('concept_id', v)}>
                <SelectTrigger className="mt-1"><SelectValue placeholder="Seleccionar concepto" /></SelectTrigger>
                <SelectContent>{concepts.map(c => <SelectItem key={c.id} value={c.id}>{c.name} - ${Number(c.amount).toLocaleString('es-CO')}</SelectItem>)}</SelectContent>
              </Select>
              {errors.concept_id && <p className="text-sm text-destructive mt-1">{errors.concept_id.message}</p>}
            </div>
            <div>
              <Label>Razón del pago *</Label>
              <Select onValueChange={v => setValue('reason', v as any)}>
                <SelectTrigger className="mt-1"><SelectValue placeholder="Seleccionar razón" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="mensualidad">Mensualidad</SelectItem>
                  <SelectItem value="inscripcion">Inscripción</SelectItem>
                  <SelectItem value="otro">Otro</SelectItem>
                </SelectContent>
              </Select>
              {errors.reason && <p className="text-sm text-destructive mt-1">{errors.reason.message}</p>}
            </div>
            <div>
              <Label>Monto pagado ($) *</Label>
              <Input type="number" step="100" min="1" {...register('amount', { valueAsNumber: true })} className="mt-1" placeholder="Ej: 150000" />
              {errors.amount && <p className="text-sm text-destructive mt-1">{errors.amount.message}</p>}
            </div>
            <div>
              <Label>Comprobante (PDF, JPG, PNG - máx 8MB) *</Label>
              <Input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={e => setFile(e.target.files?.[0] || null)} className="mt-1" />
            </div>
            <div>
              <Label>Observaciones (opcional)</Label>
              <Textarea {...register('note')} placeholder="Alguna nota adicional..." className="mt-1" />
            </div>
            <Button type="submit" className="w-full font-bold" disabled={loading}>
              <Upload className="h-4 w-4 mr-2" />{loading ? 'Enviando...' : 'Enviar Comprobante'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
