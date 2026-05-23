import { Router } from 'express'
import { listAssessmentTypes, listQuestions } from '../controllers/questions.controller'
import { createAssessmentHandler, getAssessmentHandler, submitAnswersHandler, getResultHandler } from '../controllers/assessment.controller'
import { initializePayment, verifyPayment } from '../controllers/payment.controller'
import { downloadReport } from '../controllers/report.controller'

const router = Router()

// Questions
router.get('/assessment-types', listAssessmentTypes)
router.get('/questions', listQuestions)

// Assessment lifecycle
router.post('/assessments', createAssessmentHandler)
router.get('/assessments/:id', getAssessmentHandler)
router.post('/assessments/:id/submit', submitAnswersHandler)
router.get('/assessments/:id/result', getResultHandler)
router.get('/assessments/:id/report', downloadReport)

// Payments
router.post('/payment/initialize', initializePayment)
router.get('/payment/verify', verifyPayment)

export default router
