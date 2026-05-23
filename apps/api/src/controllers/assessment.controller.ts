import { Request, Response, NextFunction } from 'express'
import { z } from 'zod'
import { createAssessment, getAssessmentById, getResultByAssessmentId, saveAnswersAndScore } from '../services/assessment.service'
import { getSectionsWithQuestions } from '../services/questions.service'
import { AppError } from '../middleware/errorHandler'

const introSchema = z.object({
  full_name: z.string().min(2).max(255),
  business_name: z.string().min(2).max(255),
  email: z.string().email(),
  phone: z.string().min(7).max(20),
  industry: z.string().min(1).max(255),
  years_in_business: z.string().min(1),
  employee_count: z.string().min(1),
  state: z.string().min(1).max(100),
  assessment_type_id: z.number().int().positive(),
})

const submitSchema = z.object({
  answers: z.array(z.object({
    question_id: z.number().int().positive(),
    answer_option_ids: z.array(z.number().int()).default([]),
    text_answer: z.string().nullable().default(null),
  })).min(1),
})

export async function createAssessmentHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = introSchema.parse(req.body)
    const assessment = await createAssessment(data)
    res.status(201).json({ success: true, data: assessment })
  } catch (err) { next(err) }
}

export async function getAssessmentHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const assessment = await getAssessmentById(req.params.id)
    if (!assessment) throw new AppError(404, 'Assessment not found')
    res.json({ success: true, data: assessment })
  } catch (err) { next(err) }
}

export async function submitAnswersHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const assessment = await getAssessmentById(req.params.id)
    if (!assessment) throw new AppError(404, 'Assessment not found')
    if (assessment.payment_status !== 'paid') throw new AppError(403, 'Payment required before submitting')

    const { answers } = submitSchema.parse(req.body)
    const sections = await getSectionsWithQuestions(assessment.assessment_type_id)
    if (!sections.length) throw new AppError(404, 'No questions found for this assessment type')

    const result = await saveAnswersAndScore(assessment.id, answers, sections)
    res.status(201).json({ success: true, data: result })
  } catch (err) { next(err) }
}

export async function getResultHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await getResultByAssessmentId(req.params.id)
    if (!result) throw new AppError(404, 'Results not found')
    const assessment = await getAssessmentById(req.params.id)
    res.json({ success: true, data: { result, assessment } })
  } catch (err) { next(err) }
}
