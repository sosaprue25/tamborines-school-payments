import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().email('Email inválido'),
  password: z.string().min(6, 'Mínimo 6 caracteres'),
});



export const studentStepSchema = z.object({
  document_type: z.string().trim().min(1, 'Tipo de documento requerido'),
  document_id: z.string().trim().min(1, 'Documento requerido').max(20, 'Máximo 20 caracteres'),
  full_name: z.string().trim().min(1, 'Nombre requerido').max(100, 'Máximo 100 caracteres'),
  grade_id: z.string().trim().max(50, 'Máximo 50 caracteres').optional().or(z.string().max(0)),
});

export const guardianStepSchema = z.object({
  email: z.string().trim().email('Email inválido').max(255),
  password: z.string().min(6, 'Mínimo 6 caracteres').max(72),
  full_name: z.string().trim().min(1, 'Nombre requerido').max(100),
  document_id: z.string().trim().min(1, 'Cédula requerida').max(20, 'Máximo 20 caracteres'),
  phone: z.string().trim().min(7, 'Teléfono requerido').max(20),
  relationship: z.string().trim().min(1, 'Parentesco requerido').max(50),
});

export const paymentUploadSchema = z.object({
  student_id: z.string().uuid('Seleccione estudiante'),
  concept_id: z.string()
    .refine(
      val => {
        // Permitir uno o varios UUIDs separados por coma
        if (!val) return false;
        const ids = val.split(',').map(s => s.trim());
        return ids.length > 0 && ids.every(id => /^[0-9a-fA-F-]{36}$/.test(id));
      },
      { message: 'Seleccione al menos un concepto válido' }
    ),
  reason: z.enum(['mensualidad', 'inscripcion', 'otro']),
  amount: z.number().positive('El monto debe ser mayor a 0'),
  note: z.string().max(500).optional(),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type StudentStepInput = z.infer<typeof studentStepSchema>;
export type GuardianStepInput = z.infer<typeof guardianStepSchema>;
export type PaymentUploadInput = z.infer<typeof paymentUploadSchema>;
