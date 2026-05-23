import { useEffect, useState, useCallback } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { SectionWithQuestions, Question, AnswerPayload } from '@bhc/shared'
import { api } from '../services/api'

// ─── Question renderer ────────────────────────────────────────────────────────

function QuestionItem({ question, answers, onChange, depth = 0 }: {
  question: Question
  answers: Map<number, AnswerPayload>
  onChange: (id: number, payload: AnswerPayload) => void
  depth?: number
}) {
  const ans = answers.get(question.id)
  const selectedIds = ans?.answer_option_ids ?? []

  const pick = (id: number) => onChange(question.id, { question_id: question.id, answer_option_ids: [id], text_answer: null })

  const toggle = (id: number) => {
    const next = selectedIds.includes(id)
      ? selectedIds.filter((x) => x !== id)
      : question.max_selections && selectedIds.length >= question.max_selections
        ? selectedIds
        : [...selectedIds, id]
    onChange(question.id, { question_id: question.id, answer_option_ids: next, text_answer: null })
  }

  const chosenOption = question.options.find((o) => selectedIds.includes(o.id))
  const showFollowUps = question.type === 'leading' && chosenOption?.triggers_followup && question.follow_ups?.length > 0

  const base = 'w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 bg-white'

  return (
    <div className={depth > 0 ? 'ml-6 pl-4 border-l-2 border-green-200' : ''}>
      <div className="mb-5">
        <p className="text-sm font-medium text-gray-800 mb-3 leading-relaxed">
          {depth > 0 && <span className="text-xs text-green-600 font-semibold mr-1">Follow-up:</span>}
          {question.text}
          {question.max_selections && question.type === 'checklist' && (
            <span className="ml-2 text-xs text-gray-400">(Select up to {question.max_selections})</span>
          )}
        </p>

        {(question.type === 'radio' || question.type === 'leading') && (
          <div className="flex flex-wrap gap-3">
            {question.options.map((o) => (
              <button key={o.id} type="button" onClick={() => pick(o.id)}
                className={`px-5 py-2 rounded-full text-sm font-medium border transition-all ${selectedIds.includes(o.id) ? 'bg-green-700 text-white border-green-700' : 'bg-white text-gray-700 border-gray-300 hover:border-green-400'}`}>
                {o.text}
              </button>
            ))}
          </div>
        )}

        {question.type === 'checklist' && (
          <div className="space-y-2">
            {question.options.map((o) => (
              <label key={o.id} className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-all ${selectedIds.includes(o.id) ? 'border-green-500 bg-green-50' : 'border-gray-200 bg-white hover:border-gray-300'}`}>
                <input type="checkbox" checked={selectedIds.includes(o.id)} onChange={() => toggle(o.id)} className="w-4 h-4 accent-green-700 flex-shrink-0" />
                <span className="text-sm text-gray-700">{o.text}</span>
              </label>
            ))}
          </div>
        )}

        {question.type === 'select' && (
          <select value={selectedIds[0] ?? ''} onChange={(e) => pick(Number(e.target.value))} className={base}>
            <option value="">Select an option</option>
            {question.options.map((o) => <option key={o.id} value={o.id}>{o.text}</option>)}
          </select>
        )}

        {question.type === 'text' && (
          <input type="text" value={ans?.text_answer ?? ''} onChange={(e) => onChange(question.id, { question_id: question.id, answer_option_ids: [], text_answer: e.target.value })}
            placeholder="Type your answer" className={base} />
        )}
      </div>

      {showFollowUps && question.follow_ups.map((fq) => (
        <QuestionItem key={fq.id} question={fq} answers={answers} onChange={onChange} depth={depth + 1} />
      ))}
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function Assessment() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const assessmentId = params.get('id')

  const [sections, setSections] = useState<SectionWithQuestions[]>([])
  const [idx, setIdx] = useState(0)
  const [answers, setAnswers] = useState<Map<number, AnswerPayload>>(new Map())
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!assessmentId) { navigate('/start'); return }
    api.getAssessment(assessmentId)
      .then((a) => {
        if (a.payment_status !== 'paid') { navigate(`/payment?id=${assessmentId}`); return }
        return api.getQuestions(a.assessment_type_id)
      })
      .then((s) => { if (s) setSections(s) })
      .catch(() => setError('Failed to load assessment. Please refresh.'))
      .finally(() => setLoading(false))
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleAnswer = useCallback((id: number, payload: AnswerPayload) => {
    setAnswers((prev) => new Map(prev).set(id, payload))
  }, [])

  const handleSubmit = async () => {
    setSubmitting(true)
    setError(null)
    try {
      await api.submitAnswers(assessmentId!, Array.from(answers.values()))
      navigate(`/results?id=${assessmentId}`)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Submission failed. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return (
    <main className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <div className="w-10 h-10 border-4 border-green-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-gray-500 text-sm">Loading your assessment…</p>
      </div>
    </main>
  )

  const section = sections[idx]
  if (!section) return null
  const isLast = idx === sections.length - 1

  return (
    <main className="min-h-screen bg-gray-50">
      {/* Sticky progress */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-gray-500 font-medium">Section {idx + 1} of {sections.length}</span>
            <span className="text-xs text-gray-500">{Math.round((idx / sections.length) * 100)}% complete</span>
          </div>
          <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
            <div className="h-full bg-green-600 rounded-full transition-all duration-300" style={{ width: `${(idx / sections.length) * 100}%` }} />
          </div>
          <div className="flex gap-2 mt-3 overflow-x-auto pb-1 scrollbar-hide">
            {sections.map((s, i) => (
              <button key={s.id} onClick={() => setIdx(i)}
                className={`flex-shrink-0 text-xs px-3 py-1 rounded-full transition-colors ${i === idx ? 'bg-green-700 text-white' : i < idx ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                {s.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Questions */}
      <div className="max-w-2xl mx-auto px-6 py-10">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-800">{section.name}</h2>
          <p className="text-sm text-gray-500 mt-1">Answer all questions as accurately as possible.</p>
        </div>

        <div className="space-y-3">
          {section.questions.map((q) => (
            <div key={q.id} className="bg-white rounded-xl border border-gray-200 p-6">
              <QuestionItem question={q} answers={answers} onChange={handleAnswer} />
            </div>
          ))}
        </div>

        {error && <div className="mt-6 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">{error}</div>}

        <div className="flex gap-4 mt-8">
          {idx > 0 && (
            <button onClick={() => setIdx((i) => i - 1)}
              className="flex-1 border border-gray-300 text-gray-700 font-medium py-3.5 rounded-full hover:bg-gray-50 transition-colors">
              ← Previous
            </button>
          )}
          {!isLast ? (
            <button onClick={() => setIdx((i) => i + 1)}
              className="flex-1 bg-green-700 text-white font-semibold py-3.5 rounded-full hover:bg-green-800 transition-colors">
              Next Section →
            </button>
          ) : (
            <button onClick={handleSubmit} disabled={submitting}
              className="flex-1 bg-green-700 text-white font-semibold py-3.5 rounded-full hover:bg-green-800 transition-colors disabled:opacity-60">
              {submitting ? 'Submitting…' : 'Submit Assessment →'}
            </button>
          )}
        </div>
      </div>
    </main>
  )
}
