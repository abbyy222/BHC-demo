import { Request, Response, NextFunction } from 'express'
import { getAssessmentTypes, getSectionsWithQuestions } from '../services/questions.service'
import { AppError } from '../middleware/errorHandler'

export async function listAssessmentTypes(_req: Request, res: Response, next: NextFunction) {
  try {
    const types = await getAssessmentTypes()
    res.json({ success: true, data: types })
  } catch (err) { next(err) }
}

export async function listQuestions(req: Request, res: Response, next: NextFunction) {
  try {
    const typeId = parseInt(req.query.type as string, 10)
    if (isNaN(typeId)) throw new AppError(400, 'Invalid assessment type')
    const sections = await getSectionsWithQuestions(typeId)
    res.json({ success: true, data: sections })
  } catch (err) { next(err) }
}
