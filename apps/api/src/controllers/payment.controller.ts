import { Request, Response, NextFunction } from 'express'
import { z } from 'zod'
import { v4 as uuid } from 'uuid'
import { paystack } from '../lib/paystack'
import { attachPaymentReference, confirmPayment, flagPaymentFailed, getAssessmentById } from '../services/assessment.service'
import { AppError } from '../middleware/errorHandler'
import { env } from '../config/env'

const initSchema = z.object({ assessment_id: z.string().uuid() })

export async function initializePayment(req: Request, res: Response, next: NextFunction) {
  try {
    const { assessment_id } = initSchema.parse(req.body)
    const assessment = await getAssessmentById(assessment_id)
    if (!assessment) throw new AppError(404, 'Assessment not found')
    if (assessment.payment_status === 'paid') throw new AppError(409, 'Already paid')

    const reference = `BHC-${uuid().replace(/-/g, '').slice(0, 16).toUpperCase()}`
    await attachPaymentReference(assessment_id, reference)

    const data = await paystack.initializeTransaction({
      email: assessment.email,
      amount: env.ASSESSMENT_PRICE_KOBO,
      reference,
      callback_url: `${env.FRONTEND_URL}/payment/verify?ref=${reference}&id=${assessment_id}`,
      metadata: { assessment_id, full_name: assessment.full_name, business_name: assessment.business_name },
    })

    res.json({ success: true, data: { authorization_url: data.authorization_url, reference } })
  } catch (err) { next(err) }
}

export async function verifyPayment(req: Request, res: Response, next: NextFunction) {
  try {
    const { ref } = req.query as { ref: string }
    if (!ref) throw new AppError(400, 'Payment reference required')

    const data = await paystack.verifyTransaction(ref)

    if (data.status === 'success') {
      const assessment = await confirmPayment(ref, data.amount)
      if (!assessment) throw new AppError(404, 'Assessment not found for this reference')
      res.json({ success: true, data: { assessment_id: assessment.id, status: 'paid' } })
    } else {
      await flagPaymentFailed(ref)
      res.status(402).json({ success: false, error: 'Payment was not successful' })
    }
  } catch (err) { next(err) }
}
