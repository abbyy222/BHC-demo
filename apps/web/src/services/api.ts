import {
  Assessment, AssessmentResult, AssessmentTypeMeta, AnswerPayload,
  IntroFormData, SectionWithQuestions,
} from '@bhc/shared'

const BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:4000/api/v1'

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  })
  const json = await res.json() as { success: boolean; data: T; error?: string }
  if (!json.success) throw new Error(json.error ?? 'Request failed')
  return json.data
}

export const api = {
  getAssessmentTypes: () =>
    request<AssessmentTypeMeta[]>('GET', '/assessment-types'),

  getQuestions: (typeId: number) =>
    request<SectionWithQuestions[]>('GET', `/questions?type=${typeId}`),

  createAssessment: (data: IntroFormData) =>
    request<Assessment>('POST', '/assessments', data),

  getAssessment: (id: string) =>
    request<Assessment>('GET', `/assessments/${id}`),

  initializePayment: (assessmentId: string) =>
    request<{ authorization_url: string; reference: string }>('POST', '/payment/initialize', { assessment_id: assessmentId }),

  verifyPayment: (ref: string) =>
    request<{ assessment_id: string; status: string }>('GET', `/payment/verify?ref=${ref}`),

  submitAnswers: (assessmentId: string, answers: AnswerPayload[]) =>
    request<AssessmentResult>('POST', `/assessments/${assessmentId}/submit`, { answers }),

  getResult: (assessmentId: string) =>
    request<{ result: AssessmentResult; assessment: Assessment }>('GET', `/assessments/${assessmentId}/result`),

  getReportUrl: (assessmentId: string) =>
    `${BASE}/assessments/${assessmentId}/report`,
}
