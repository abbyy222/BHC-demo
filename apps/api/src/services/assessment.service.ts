import { v4 as uuid } from 'uuid'
import { query, queryOne, withTransaction } from '../db/pool'
import { calculateSectionScore, getHealthStatus } from '../lib/scoring'
import { Assessment, AnswerPayload, AssessmentResult, IntroFormData, SectionWithQuestions } from '@bhc/shared'
import { AppError } from '../middleware/errorHandler'

export async function createAssessment(data: IntroFormData): Promise<Assessment> {
  const row = await queryOne<Assessment>(
    `INSERT INTO assessments (id, full_name, business_name, email, phone,
       industry, years_in_business, employee_count, state, assessment_type_id)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
    [uuid(), data.full_name, data.business_name, data.email, data.phone,
     data.industry, data.years_in_business, data.employee_count, data.state, data.assessment_type_id]
  )
  if (!row) throw new AppError(500, 'Failed to create assessment')
  return row
}

export async function getAssessmentById(id: string): Promise<Assessment | null> {
  return queryOne<Assessment>(`SELECT * FROM assessments WHERE id = $1`, [id])
}

export async function attachPaymentReference(assessmentId: string, reference: string): Promise<void> {
  await query(
    `UPDATE assessments SET payment_reference=$1, payment_status='pending', updated_at=NOW() WHERE id=$2`,
    [reference, assessmentId]
  )
}

export async function confirmPayment(reference: string, amountKobo: number): Promise<Assessment | null> {
  return queryOne<Assessment>(
    `UPDATE assessments SET payment_status='paid', amount_paid=$1, status='in_progress', updated_at=NOW()
     WHERE payment_reference=$2 RETURNING *`,
    [amountKobo, reference]
  )
}

export async function flagPaymentFailed(reference: string): Promise<void> {
  await query(`UPDATE assessments SET payment_status='failed', updated_at=NOW() WHERE payment_reference=$1`, [reference])
}

export async function saveAnswersAndScore(
  assessmentId: string,
  answers: AnswerPayload[],
  sections: SectionWithQuestions[]
): Promise<AssessmentResult> {
  return withTransaction(async (client) => {
    await client.query(`DELETE FROM submissions WHERE assessment_id=$1`, [assessmentId])

    for (const ans of answers) {
      if (ans.text_answer) {
        await client.query(
          `INSERT INTO submissions (id, assessment_id, question_id, text_answer) VALUES ($1,$2,$3,$4)`,
          [uuid(), assessmentId, ans.question_id, ans.text_answer]
        )
      } else {
        for (const optId of ans.answer_option_ids) {
          await client.query(
            `INSERT INTO submissions (id, assessment_id, question_id, answer_option_id) VALUES ($1,$2,$3,$4)`,
            [uuid(), assessmentId, ans.question_id, optId]
          )
        }
      }
    }

    const sectionScores = sections.map((s) => calculateSectionScore(s, answers))
    const totalScore = sectionScores.reduce((n, s) => n + s.score, 0)
    const totalMax = sectionScores.reduce((n, s) => n + s.max_score, 0)
    const pct = totalMax > 0 ? Math.round((totalScore / totalMax) * 100) : 0

    await client.query(
      `INSERT INTO results (id, assessment_id, overall_score, overall_max, overall_percentage, overall_status, section_scores)
       VALUES ($1,$2,$3,$4,$5,$6,$7)
       ON CONFLICT (assessment_id) DO UPDATE SET
         overall_score=EXCLUDED.overall_score, overall_max=EXCLUDED.overall_max,
         overall_percentage=EXCLUDED.overall_percentage, overall_status=EXCLUDED.overall_status,
         section_scores=EXCLUDED.section_scores, updated_at=NOW()`,
      [uuid(), assessmentId, totalScore, totalMax, pct, getHealthStatus(pct), JSON.stringify(sectionScores)]
    )

    await client.query(`UPDATE assessments SET status='completed', updated_at=NOW() WHERE id=$1`, [assessmentId])

    const result = await client.query<AssessmentResult>(`SELECT * FROM results WHERE assessment_id=$1`, [assessmentId])
    return result.rows[0]
  })
}

export async function getResultByAssessmentId(assessmentId: string): Promise<AssessmentResult | null> {
  return queryOne<AssessmentResult>(`SELECT * FROM results WHERE assessment_id=$1`, [assessmentId])
}
