import { useEffect, useState } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { api } from '../services/api'

export default function PaymentVerify() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const ref = params.get('ref')
  const assessmentId = params.get('id')
  const [status, setStatus] = useState<'verifying' | 'success' | 'failed'>('verifying')

  useEffect(() => {
    if (!ref || !assessmentId) { navigate('/payment/failed'); return }
    api.verifyPayment(ref)
      .then(({ assessment_id }) => {
        setStatus('success')
        setTimeout(() => navigate(`/assessment?id=${assessment_id}`), 1200)
      })
      .catch(() => { setStatus('failed'); navigate('/payment/failed') })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <main className="min-h-screen bg-gray-50 flex items-center justify-center px-6">
      <div className="bg-white rounded-2xl border border-gray-200 p-10 max-w-md w-full text-center shadow-sm">
        {status === 'verifying' && (
          <>
            <div className="w-12 h-12 border-4 border-green-600 border-t-transparent rounded-full animate-spin mx-auto mb-6" />
            <h2 className="text-xl font-bold text-gray-800 mb-2">Verifying Payment…</h2>
            <p className="text-gray-500 text-sm">Please do not close this page.</p>
          </>
        )}
        {status === 'success' && (
          <>
            <div className="text-5xl mb-4">✅</div>
            <h2 className="text-xl font-bold text-green-700 mb-2">Payment Confirmed!</h2>
            <p className="text-gray-500 text-sm">Redirecting to your assessment…</p>
          </>
        )}
      </div>
    </main>
  )
}
