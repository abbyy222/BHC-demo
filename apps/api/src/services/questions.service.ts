import { query } from '../db/pool'
import { AssessmentTypeMeta, Question, SectionWithQuestions } from '@bhc/shared'

export async function getAssessmentTypes(): Promise<AssessmentTypeMeta[]> {
  return query<AssessmentTypeMeta>(
    `SELECT id, name, description, slug FROM assessment_types ORDER BY id`
  )
}

export async function getSectionsWithQuestions(
  assessmentTypeId: number
): Promise<SectionWithQuestions[]> {
  const sections = await query<{
    id: number; assessment_type_id: number; name: string; slug: string
  }>(
    `SELECT id, assessment_type_id, name, slug
     FROM sections WHERE assessment_type_id = $1 ORDER BY sort_order, id`,
    [assessmentTypeId]
  )

  if (!sections.length) return []

  const sectionIds = sections.map((s) => s.id)

  const allQuestions = await query<{
    id: number; guid: string; section_id: number | null
    parent_question_id: number | null; question_text: string
    question_type: string; max_selections: number | null
  }>(
    `SELECT id, guid, section_id, parent_question_id, question_text, question_type, max_selections
     FROM questions
     WHERE section_id = ANY($1::int[])
        OR parent_question_id IN (SELECT id FROM questions WHERE section_id = ANY($1::int[]))
     ORDER BY id`,
    [sectionIds]
  )

  if (!allQuestions.length) return sections.map((s) => ({ ...s, questions: [] }))

  const questionIds = allQuestions.map((q) => q.id)

  const allOptions = await query<{
    id: number; question_id: number; option_text: string
    score: number; triggers_followup: boolean; sort_order: number
  }>(
    `SELECT id, question_id, option_text, score, triggers_followup, sort_order
     FROM answer_options WHERE question_id = ANY($1::int[])
     ORDER BY sort_order ASC, id ASC`,
    [questionIds]
  )

  const optionsByQuestion = new Map<number, typeof allOptions>()
  for (const opt of allOptions) {
    const list = optionsByQuestion.get(opt.question_id) ?? []
    list.push(opt)
    optionsByQuestion.set(opt.question_id, list)
  }

  const buildQuestion = (raw: (typeof allQuestions)[0]): Question => ({
    id: raw.id,
    guid: raw.guid,
    section_id: raw.section_id,
    parent_question_id: raw.parent_question_id,
    text: raw.question_text,
    type: raw.question_type as Question['type'],
    max_selections: raw.max_selections,
    options: (optionsByQuestion.get(raw.id) ?? []).map((o) => ({
      id: o.id,
      question_id: o.question_id,
      text: o.option_text,
      score: o.score,
      triggers_followup: o.triggers_followup,
    })),
    follow_ups: allQuestions
      .filter((q) => q.parent_question_id === raw.id)
      .map(buildQuestion),
  })

  return sections.map((section) => ({
    ...section,
    questions: allQuestions
      .filter((q) => q.section_id === section.id && q.parent_question_id === null)
      .map(buildQuestion),
  }))
}
