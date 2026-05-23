// ─── Assessment Types ──────────────────────────────────────────────────────────

export interface AssessmentTypeMeta {
  id: number
  name: string
  description: string
  slug: string
}

// ─── Sections & Questions ──────────────────────────────────────────────────────

export interface Section {
  id: number
  assessment_type_id: number
  name: string
  slug: string
}

export type QuestionType = 'radio' | 'checklist' | 'select' | 'leading' | 'text'

export interface AnswerOption {
  id: number
  question_id: number
  text: string
  score: number
  triggers_followup: boolean
}

export interface Question {
  id: number
  guid: string
  section_id: number | null
  parent_question_id: number | null
  text: string
  type: QuestionType
  max_selections: number | null
  options: AnswerOption[]
  follow_ups: Question[]
}

export interface SectionWithQuestions extends Section {
  questions: Question[]
}

// ─── Assessment Session ────────────────────────────────────────────────────────

export interface IntroFormData {
  full_name: string
  business_name: string
  email: string
  phone: string
  industry: string
  years_in_business: string
  employee_count: string
  state: string
  assessment_type_id: number
}

export type PaymentStatus = 'pending' | 'paid' | 'failed'
export type AssessmentStatus = 'not_started' | 'in_progress' | 'completed'

export interface Assessment {
  id: string
  full_name: string
  business_name: string
  email: string
  phone: string
  industry: string
  years_in_business: string
  employee_count: string
  state: string
  assessment_type_id: number
  payment_reference: string | null
  payment_status: PaymentStatus
  amount_paid: number | null
  status: AssessmentStatus
  created_at: string
  updated_at: string
}

// ─── Answers & Scoring ────────────────────────────────────────────────────────

export interface AnswerPayload {
  question_id: number
  answer_option_ids: number[]
  text_answer: string | null
}

export type HealthStatus = 'Excellent' | 'Good' | 'Fair' | 'Needs Improvement' | 'Critical'

export interface SectionScore {
  section_id: number
  section_name: string
  answered: number
  max_score: number
  score: number
  percentage: number
  status: HealthStatus
  recommendations: string[]
}

export interface AssessmentResult {
  id: string
  assessment_id: string
  overall_score: number
  overall_max: number
  overall_percentage: number
  overall_status: HealthStatus
  section_scores: SectionScore[]
  created_at: string
  updated_at: string
}

// ─── API Response Shapes ───────────────────────────────────────────────────────

export interface ApiSuccess<T> {
  success: true
  data: T
}

export interface ApiError {
  success: false
  error: string
  details?: unknown
}

export type ApiResponse<T> = ApiSuccess<T> | ApiError
