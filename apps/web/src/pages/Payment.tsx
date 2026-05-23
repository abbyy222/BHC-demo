import { useEffect, useState } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { api } from '../services/api'

export default function Payment() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const assessmentId = params.get('id')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handlePay = async () => {
    if (!assessmentId) return
    setLoading(true)
    setError(null)
    try {
      const { authorization_url } = await api.initializePayment(assessmentId)
      window.location.href = authorization_url
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to initialize payment')
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!assessmentId) { navigate('/start'); return }
    handlePay()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <main className="min-h-screen bg-gray-50 flex items-center justify-center px-6">
      <div className="bg-white rounded-2xl border border-gray-200 p-10 max-w-md w-full text-center shadow-sm">
        <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-6">
          <span className="text-3xl">💳</span>
        </div>
        <h1 className="text-2xl font-bold text-gray-800 mb-3">Complete Payment</h1>
        <p className="text-gray-500 mb-6">
          You will be redirected to Paystack to securely pay <strong className="text-gray-800">₦5,000</strong>.
        </p>
        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">{error}</div>
        )}
        <button onClick={handlePay} disabled={loading || !assessmentId}
          className="w-full bg-green-700 text-white font-semibold py-3.5 rounded-full hover:bg-green-800 transition-colors disabled:opacity-60">
          {loading ? 'Redirecting to Paystack…' : 'Pay ₦5,000 Securely'}
        </button>
        <p className="text-xs text-gray-400 mt-4">Secured by Paystack · SSL Encrypted</p>
      </div>
    </main>
  )
}
