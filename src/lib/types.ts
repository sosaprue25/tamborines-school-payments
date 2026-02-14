export type PaymentStatus = 'pago_guardado' | 'procesando_pago' | 'pago_revisado' | 'rechazado';
export type ChargeStatus = 'pendiente' | 'parcial' | 'pagado' | 'vencido';
export type EnrollmentStatus = 'matriculado' | 'pendiente' | 'retirado';
export type AppRole = 'super_admin' | 'admin' | 'acudiente';
export type PaymentReason = 'mensualidad' | 'inscripcion' | 'otro';
export type ConceptType = 'inscripcion' | 'mensualidad' | 'otro';

export interface Profile {
  id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  created_at: string;
  updated_at: string;
}

export interface Student {
  id: string;
  document_id: string;
  full_name: string;
  birth_date: string | null;
  grade: string | null;
  teacher_id: string | null;
  enrollment_status: EnrollmentStatus;
  created_at: string;
  updated_at: string;
  teachers?: { full_name: string } | null;
}

export interface Teacher {
  id: string;
  full_name: string;
  phone: string | null;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface PaymentConcept {
  id: string;
  code: string;
  name: string;
  concept_type: ConceptType;
  month: number | null;
  year: number | null;
  amount: number;
  due_date: string | null;
  active: boolean;
}

export interface StudentCharge {
  id: string;
  student_id: string;
  concept_id: string;
  amount_due: number;
  amount_paid: number;
  status: ChargeStatus;
  payment_concepts?: PaymentConcept;
}

export interface Payment {
  id: string;
  student_id: string;
  guardian_user_id: string | null;
  concept_id: string | null;
  charge_id: string | null;
  reason: PaymentReason;
  amount: number;
  receipt_path: string;
  receipt_mime: string | null;
  status: PaymentStatus;
  note: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
  students?: { full_name: string; document_id: string };
  payment_concepts?: { name: string };
  profiles?: { full_name: string };
}
