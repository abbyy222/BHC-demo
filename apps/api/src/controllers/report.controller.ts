import { Request, Response, NextFunction } from 'express'
import PDFDocument from 'pdfkit'
import { getAssessmentById, getResultByAssessmentId } from '../services/assessment.service'
import { AppError } from '../middleware/errorHandler'
import { SectionScore } from '@bhc/shared'
import { getStatusColour } from '../lib/scoring'

export async function downloadReport(req: Request, res: Response, next: NextFunction) {
  try {
    const assessmentId = req.params.id
    const [assessment, result] = await Promise.all([
      getAssessmentById(assessmentId),
      getResultByAssessmentId(assessmentId),
    ])

    if (!assessment) throw new AppError(404, 'Assessment not found')
    if (!result) throw new AppError(404, 'Results not yet available — complete the assessment first')

    const doc = new PDFDocument({ size: 'A4', margin: 50 })

    res.setHeader('Content-Type', 'application/pdf')
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="BHC-Report-${assessment.business_name.replace(/\s+/g, '-')}.pdf"`
    )
    doc.pipe(res)

    const GREEN = '#15803d'
    const DARK = '#111827'
    const GRAY = '#6b7280'
    const LIGHT_GRAY = '#f3f4f6'

    // ── Cover ──────────────────────────────────────────────────────────────────
    doc.rect(0, 0, doc.page.width, 200).fill(GREEN)
    doc.fillColor('white').fontSize(24).font('Helvetica-Bold')
       .text('Business Health Report', 50, 60)
    doc.fontSize(14).font('Helvetica')
       .text(assessment.business_name, 50, 100)
    doc.fontSize(11)
       .text(`Prepared for: ${assessment.full_name}`, 50, 125)
       .text(`Date: ${new Date().toLocaleDateString('en-NG', { day: 'numeric', month: 'long', year: 'numeric' })}`, 50, 145)
       .text(`Industry: ${assessment.industry}  |  State: ${assessment.state}`, 50, 165)

    // ── Overall Score ──────────────────────────────────────────────────────────
    doc.moveDown(6)
    doc.fillColor(DARK).fontSize(18).font('Helvetica-Bold').text('Overall Health Score', { align: 'center' })
    doc.moveDown(0.5)

    const scoreColour = getStatusColour(result.overall_status as Parameters<typeof getStatusColour>[0])
    doc.fillColor(scoreColour).fontSize(48).font('Helvetica-Bold')
       .text(`${result.overall_percentage}%`, { align: 'center' })
    doc.fillColor(scoreColour).fontSize(16).font('Helvetica-Bold')
       .text(result.overall_status, { align: 'center' })

    doc.moveDown(1)
    doc.fillColor(GRAY).fontSize(10).font('Helvetica')
       .text(`Total score: ${result.overall_score} / ${result.overall_max} points`, { align: 'center' })

    // ── Section Breakdown ──────────────────────────────────────────────────────
    doc.moveDown(2)
    doc.fillColor(DARK).fontSize(14).font('Helvetica-Bold').text('Section Breakdown')
    doc.moveDown(0.5)

    const sections: SectionScore[] = Array.isArray(result.section_scores)
      ? result.section_scores
      : JSON.parse(result.section_scores as unknown as string)

    for (const section of sections) {
      const colour = getStatusColour(section.status)

      // Section header
      doc.rect(50, doc.y, doc.page.width - 100, 28).fill(LIGHT_GRAY)
      doc.fillColor(DARK).fontSize(11).font('Helvetica-Bold')
         .text(section.section_name, 58, doc.y - 22)

      // Score bar background
      const barY = doc.y
      const barWidth = doc.page.width - 160
      doc.rect(50, barY, barWidth, 8).fill('#e5e7eb')
      doc.rect(50, barY, (barWidth * section.percentage) / 100, 8).fill(colour)

      doc.moveDown(0.2)
      doc.fillColor(GRAY).fontSize(9).font('Helvetica')
         .text(`${section.percentage}%  ·  ${section.status}  ·  ${section.score}/${section.max_score} pts`, 50)

      // Recommendations
      if (section.recommendations?.length) {
        doc.moveDown(0.3)
        doc.fillColor(DARK).fontSize(9).font('Helvetica-Bold').text('Recommendations:')
        for (const rec of section.recommendations) {
          doc.fillColor(GRAY).fontSize(9).font('Helvetica').text(`• ${rec}`, { indent: 10 })
        }
      }
      doc.moveDown(1)
    }

    // ── Footer ─────────────────────────────────────────────────────────────────
    doc.moveDown(2)
    doc.fillColor(GRAY).fontSize(8).font('Helvetica')
       .text('This report is confidential and prepared exclusively for the business named above.', { align: 'center' })
       .text('© Business Health Checker', { align: 'center' })

    doc.end()
  } catch (err) { next(err) }
}
