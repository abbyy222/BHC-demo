import { useEffect, useState } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { Assessment, AssessmentResult, SectionScore } from '@bhc/shared'
import { api } from '../services/api'

const STATUS_COLOUR: Record<string, string> = {
  Excellent: '#16a34a', Good: '#65a30d', Fair: '#ca8a04',
  'Needs Improvement': '#ea580c', Critical: '#dc2626',
}

function ScoreGauge({ pct, status }: { pct: number; status: string }) {
  const colour = STATUS_COLOUR[status] ?? '#6b7280'
  return (
    <div className="text-center py-8">
      <div className="relative inline-flex items-center justify-center w-40 h-40">
        <svg className="w-40 h-40 -rotate-90" viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="40" fill="none" stroke="#e5e7eb" strokeWidth="10" />
          <circle cx="50" cy="50" r="40" fill="none" stroke={colour} strokeWidth="10"
            strokeDasharray={`${2 * Math.PI * 40 * pct / 100} ${2 * Math.PI * 40 * (1 - pct / 100)}`}
            strokeLinecap="round" />
        </svg>
        <div className="absolute text-center">
          <p className="text-3xl font-bold" style={{ color: colour }}>{pct}%</p>
        </div>
      </div>
      <p className="text-xl font-bold mt-2" style={{ color: colour }}>{status}</p>
    </div>
  )
}

function SectionCard({ section }: { section: SectionScore }) {
  const colour = STATUS_COLOUR[section.status] ?? '#6b7280'
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5">
      <div className="flex items-center justify-between mb-3">
        <h4 className="font-semibold text-gray-800 text-sm">{section.section_name}</h4>
        <span className="text-xs font-bold px-2 py-0.5 rounded-full" style={{ background: `${colour}20`, color: colour }}>
          {section.status}
        </span>
      </div>
      <div className="h-2 bg-gray-100 rounded-full overflow-hidden mb-2">
        <div className="h-full rounded-full transition-all" style={{ width: `${section.percentage}%`, background: colour }} />
      </div>
      <div className="flex justify-between text-xs text-gray-500">
        <span>{section.percentage}%</span>
        <span>{section.score}/{section.max_score} pts</span>
      </div>
      {section.recommendations?.length > 0 && (
        <div className="mt-3 pt-3 border-t border-gray-100">
          <p className="text-xs font-semibold text-gray-600 mb-1">Action Points:</p>
          <ul className="space-y-1">
            {section.recommendations.map((r, i) => (
              <li key={i} className="text-xs text-gray-500 flex gap-1.5"><span className="text-green-600 flex-shrink-0">•</span>{r}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

export default function Results() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const assessmentId = params.get('id')

  const [result, setResult] = useState<AssessmentResult | null>(null)
  const [assessment, setAssessment] = useState<Assessment | null>(null)
  const [loading, setLoading] = useState(true)
  const [downloading, setDownloading] = useState(false)

  useEffect(() => {
    if (!assessmentId) { navigate('/start'); return }
    api.getResult(assessmentId)
      .then(({ result, assessment }) => { setResult(result); setAssessment(assessment) })
      .catch(() => navigate('/start'))
      .finally(() => setLoading(false))
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const downloadReport = async () => {
    setDownloading(true)
    try {
      const res = await fetch(api.getReportUrl(assessmentId!))
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `BHC-Report-${assessment?.business_name ?? 'report'}.pdf`
      a.click()
      URL.revokeObjectURL(url)
    } finally {
      setDownloading(false)
    }
  }

  if (loading) return (
    <main className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <div className="w-10 h-10 border-4 border-green-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-gray-500 text-sm">Loading your results…</p>
      </div>
    </main>
  )

  if (!result || !assessment) return null

  const sections: SectionScore[] = Array.isArray(result.section_scores)
    ? result.section_scores
    : JSON.parse(result.section_scores as unknown as string)

  return (
    <main className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-gradient-to-br from-green-700 to-green-900 text-white text-center py-12 px-6">
        <p className="text-green-200 text-sm mb-2">Assessment Complete</p>
        <h1 className="text-3xl font-bold">{assessment.business_name}</h1>
        <p className="text-green-100 text-sm mt-1">{assessment.full_name} · {assessment.industry} · {assessment.state}</p>
      </div>

      <div className="max-w-2xl mx-auto px-6 py-10 space-y-8">
        {/* Overall score */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6">
          <h2 className="text-lg font-bold text-gray-800 text-center mb-2">Overall Business Health Score</h2>
          <ScoreGauge pct={result.overall_percentage} status={result.overall_status} />
          <p className="text-center text-sm text-gray-500">
            Total: {result.overall_score} / {result.overall_max} points
          </p>
        </div>

        {/* Section breakdown */}
        <div>
          <h3 className="text-lg font-bold text-gray-800 mb-4">Section Breakdown</h3>
          <div className="grid sm:grid-cols-2 gap-4">
            {sections.map((s) => <SectionCard key={s.section_id} section={s} />)}
          </div>
        </div>

        {/* Download */}
        <div className="bg-green-50 border border-green-200 rounded-2xl p-6 text-center">
          <p className="text-green-800 font-semibold mb-2">Your Full Report is Ready</p>
          <p className="text-green-600 text-sm mb-5">Download your personalised PDF report with detailed scores and recommendations.</p>
          <button onClick={downloadReport} disabled={downloading}
            className="bg-green-700 text-white font-semibold px-8 py-3 rounded-full hover:bg-green-800 transition-colors disabled:opacity-60">
            {downloading ? 'Downloading…' : '⬇ Download PDF Report'}
          </button>
        </div>
      </div>
    </main>
  )
}
