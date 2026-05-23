import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useNavigate } from 'react-router-dom'
import { api } from '../services/api'

const schema = z.object({
  full_name: z.string().min(2, 'Enter your full name'),
  business_name: z.string().min(2, 'Enter your business name'),
  email: z.string().email('Enter a valid email address'),
  phone: z.string().min(7, 'Enter a valid phone number'),
  industry: z.string().min(1, 'Select your industry'),
  years_in_business: z.string().min(1, 'Select years in business'),
  employee_count: z.string().min(1, 'Select employee count'),
  state: z.string().min(1, 'Enter your state'),
  assessment_type_id: z.number({ required_error: 'Select an assessment type' }),
})
type FormData = z.infer<typeof schema>

const TYPES = [
  { id: 8, icon: '🏢', name: 'SME Business Health Check', desc: '7 pillars: Legal, Finance, HR, Marketing, Technology & more' },
  { id: 13, icon: '🚀', name: 'Investor Readiness Assessment', desc: 'Governance, Financials, Fundraising Materials, Compliance & more' },
]
const INDUSTRIES = ['Agriculture','Construction','Education','Energy','Fashion & Retail','Financial Services','Food & Beverage','Healthcare','Hospitality & Tourism','ICT & Technology','Logistics & Transport','Manufacturing','Media & Entertainment','Professional Services','Real Estate','Telecommunications','Trade & Commerce','Other']
const YEARS = ['Less than 1 year','1 – 2 years','3 – 5 years','6 – 10 years','More than 10 years']
const EMPLOYEES = ['Just me (sole proprietor)','2 – 5','6 – 20','21 – 50','51 – 100','More than 100']

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label} <span className="text-red-500">*</span></label>
      {children}
      {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
    </div>
  )
}

const inputCls = 'w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 bg-white'

export default function Start() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [selectedType, setSelectedType] = useState<number | null>(null)
  const [apiError, setApiError] = useState<string | null>(null)

  const { register, handleSubmit, setValue, formState: { errors } } = useForm<FormData>({ resolver: zodResolver(schema) })

  const onSubmit = async (data: FormData) => {
    setLoading(true)
    setApiError(null)
    try {
      const assessment = await api.createAssessment(data)
      navigate(`/payment?id=${assessment.id}`)
    } catch (e) {
      setApiError(e instanceof Error ? e.message : 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="bg-green-700 text-white text-center py-10 px-6">
        <h1 className="text-3xl font-bold mb-2">Business Health Checker</h1>
        <p className="text-green-100">Tell us about your business before we begin</p>
      </div>

      <div className="max-w-2xl mx-auto px-6 py-12">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">

          {/* Assessment type */}
          <div>
            <p className="text-sm font-semibold text-gray-700 mb-3">Assessment Type <span className="text-red-500">*</span></p>
            <div className="grid sm:grid-cols-2 gap-4">
              {TYPES.map((t) => (
                <button key={t.id} type="button" onClick={() => { setSelectedType(t.id); setValue('assessment_type_id', t.id) }}
                  className={`text-left p-5 rounded-xl border-2 transition-all ${selectedType === t.id ? 'border-green-600 bg-green-50' : 'border-gray-200 bg-white hover:border-gray-300'}`}>
                  <span className="text-2xl mb-2 block">{t.icon}</span>
                  <p className="font-semibold text-gray-800 text-sm">{t.name}</p>
                  <p className="text-xs text-gray-500 mt-1">{t.desc}</p>
                </button>
              ))}
            </div>
            {errors.assessment_type_id && <p className="text-red-500 text-xs mt-1">{errors.assessment_type_id.message}</p>}
          </div>

          {/* Personal */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4">
            <h2 className="font-semibold text-gray-800">Your Details</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Full Name" error={errors.full_name?.message}>
                <input {...register('full_name')} className={inputCls} placeholder="e.g. Chukwuemeka Obi" />
              </Field>
              <Field label="Business Name" error={errors.business_name?.message}>
                <input {...register('business_name')} className={inputCls} placeholder="e.g. Obi Ventures Ltd" />
              </Field>
              <Field label="Email Address" error={errors.email?.message}>
                <input {...register('email')} type="email" className={inputCls} placeholder="you@example.com" />
              </Field>
              <Field label="Phone Number" error={errors.phone?.message}>
                <input {...register('phone')} type="tel" className={inputCls} placeholder="e.g. 08012345678" />
              </Field>
            </div>
          </div>

          {/* Business */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4">
            <h2 className="font-semibold text-gray-800">Business Details</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Industry / Sector" error={errors.industry?.message}>
                <select {...register('industry')} className={inputCls}>
                  <option value="">Select industry</option>
                  {INDUSTRIES.map((i) => <option key={i} value={i}>{i}</option>)}
                </select>
              </Field>
              <Field label="Years in Business" error={errors.years_in_business?.message}>
                <select {...register('years_in_business')} className={inputCls}>
                  <option value="">Select range</option>
                  {YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
                </select>
              </Field>
              <Field label="Number of Employees" error={errors.employee_count?.message}>
                <select {...register('employee_count')} className={inputCls}>
                  <option value="">Select range</option>
                  {EMPLOYEES.map((e) => <option key={e} value={e}>{e}</option>)}
                </select>
              </Field>
              <Field label="State of Operation" error={errors.state?.message}>
                <input {...register('state')} className={inputCls} placeholder="e.g. Lagos" />
              </Field>
            </div>
          </div>

          {apiError && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">{apiError}</div>
          )}

          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-800">
            <strong>Payment Required:</strong> After submitting you will be redirected to Paystack to complete a secure one-time payment of <strong>₦5,000</strong>. Your assessment unlocks immediately after payment.
          </div>

          <button type="submit" disabled={loading}
            className="w-full bg-green-700 hover:bg-green-800 text-white font-semibold py-4 rounded-full text-lg transition-colors disabled:opacity-60">
            {loading ? 'Please wait…' : 'Continue to Payment →'}
          </button>
        </form>
      </div>
    </main>
  )
}
