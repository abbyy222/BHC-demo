import { AnswerPayload, HealthStatus, SectionScore, SectionWithQuestions } from '@bhc/shared'

export function getHealthStatus(pct: number): HealthStatus {
  if (pct >= 80) return 'Excellent'
  if (pct >= 60) return 'Good'
  if (pct >= 40) return 'Fair'
  if (pct >= 20) return 'Needs Improvement'
  return 'Critical'
}

export function getStatusColour(status: HealthStatus): string {
  return { Excellent: '#16a34a', Good: '#65a30d', Fair: '#ca8a04', 'Needs Improvement': '#ea580c', Critical: '#dc2626' }[status]
}

const RECOMMENDATIONS: Record<string, string[]> = {
  Legal: ['Register your business with the CAC', 'Engage a legal professional to review all contracts', 'Ensure all contracts are properly documented and signed', 'Resolve any outstanding legal disputes promptly'],
  'Finance and Accounting': ['Open a dedicated business bank account', 'Implement proper bookkeeping (QuickBooks, Sage)', 'Ensure all tax filings are current and compliant', 'Commission an independent audit of your financial records', 'Prepare up-to-date management accounts — P&L, Balance Sheet, Cash Flow'],
  'Human Resources': ['Establish a dedicated HR function or appoint an HR manager', 'Implement a structured staff performance appraisal system', 'Develop key HR policies: employee handbook, leave, disciplinary', 'Create a Learning & Development plan'],
  'Marketing and Branding': ['Develop a consistent brand identity — logo, colours, brand voice', 'Create a documented marketing and sales plan with clear targets', 'Establish an active presence on relevant social media platforms', 'Consider trademarking your business name and logo'],
  'Business Advisory': ['Develop a comprehensive business plan with financial projections', 'Commission a feasibility study', 'Engage a business advisor or mentor', 'Document your business processes and operational workflows'],
  Technology: ['Build a professional website for online presence', 'Engage a web professional for ongoing management', 'Adopt digital tools to streamline core operations'],
  'Corporate and Legal Structure': ['Ensure CAC registration as a private limited liability company', 'Update all incorporation documents — CAC2, CAC7, MEMART', 'Formalise shareholder agreements', 'Secure IP ownership for your product and platform'],
  'Governance and Internal Controls': ['Establish a formal Board or Advisory Board', 'Clearly define roles and responsibilities for all founders', 'Develop written internal policies covering HR, finance, IP', 'Ensure all sector-specific licences and approvals are valid'],
  'Financial Readiness': ['Maintain proper financial records consistently', 'Prepare current management accounts — P&L, Balance Sheet, Cash Flow', 'Commission an audit or independent review', 'Ensure all tax obligations are current', 'Maintain an accurate cap table reflecting all equity'],
  'Fundraising and Investment Materials': ['Prepare a compelling pitch deck', 'Create a concise one-pager or executive summary', 'Set up a data room with key legal and financial documents', 'Define how much capital you are raising and at what valuation'],
  'Founders and Team': ['Ensure founders have complementary skills and are fully committed', 'Put employment or service contracts in place for all team members', 'Consider establishing an ESOP to incentivise key talent'],
  'Customer and Commercial Contracts': ['Ensure written agreements are in place with key customers', 'Publish terms of service and privacy policy for B2C platforms', 'Review all vendor contracts for assignability'],
  'Regulatory and Compliance': ['Obtain all required sector-specific licences and permits', 'Ensure compliance with NDPR and GDPR', 'Implement KYC/AML policies where applicable'],
  'Exit Strategy and Investor Relations': ['Consider and document possible exit options — acquisition, IPO', 'Understand investor expectations on returns and timelines', 'Prepare a system for periodic investor reporting'],
}

export function getSectionRecommendations(name: string, pct: number): string[] {
  if (pct >= 80) return []
  return RECOMMENDATIONS[name] ?? [`Strengthen your ${name} practices to improve your score`]
}

export function calculateSectionScore(section: SectionWithQuestions, answers: AnswerPayload[]): SectionScore {
  const answerMap = new Map(answers.map((a) => [a.question_id, a]))
  let score = 0, maxScore = 0, answered = 0

  function scoreQ(questions: SectionWithQuestions['questions']): void {
    for (const q of questions) {
      if (q.type === 'text') continue
      const ans = answerMap.get(q.id)
      const hasAns = !!ans?.answer_option_ids?.length || !!ans?.text_answer
      if (hasAns) answered++

      if (q.type === 'radio' || q.type === 'leading') {
        maxScore += 1
        if (ans?.answer_option_ids?.length) {
          const chosen = q.options.find((o) => ans.answer_option_ids.includes(o.id))
          if (chosen) score += chosen.score
          if (q.type === 'leading' && chosen?.triggers_followup && q.follow_ups?.length) {
            scoreQ(q.follow_ups)
          }
        }
      } else if (q.type === 'checklist') {
        const scorable = q.options.filter((o) => o.score > 0)
        maxScore += scorable.length
        if (ans?.answer_option_ids?.length) {
          for (const id of ans.answer_option_ids) {
            const opt = q.options.find((o) => o.id === id)
            if (opt?.score && opt.score > 0) score += 1
          }
        }
      } else if (q.type === 'select') {
        maxScore += 1
        if (ans?.answer_option_ids?.length) {
          const chosen = q.options.find((o) => ans.answer_option_ids.includes(o.id))
          if (chosen) score += chosen.score
        }
      }
    }
  }

  scoreQ(section.questions)
  const pct = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0

  return {
    section_id: section.id,
    section_name: section.name,
    answered,
    max_score: maxScore,
    score,
    percentage: pct,
    status: getHealthStatus(pct),
    recommendations: getSectionRecommendations(section.name, pct),
  }
}
