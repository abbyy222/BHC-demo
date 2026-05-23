import { Link } from 'react-router-dom'

export default function PaymentFailed() {
  return (
    <main className="min-h-screen bg-gray-50 flex items-center justify-center px-6">
      <div className="bg-white rounded-2xl border border-gray-200 p-10 max-w-md w-full text-center shadow-sm">
        <div className="text-5xl mb-4">❌</div>
        <h1 className="text-2xl font-bold text-gray-800 mb-3">Payment Unsuccessful</h1>
        <p className="text-gray-500 mb-8">Your payment could not be completed. No charge has been made. Please try again.</p>
        <Link to="/start" className="inline-block bg-green-700 text-white font-semibold px-8 py-3 rounded-full hover:bg-green-800 transition-colors">
          Try Again
        </Link>
      </div>
    </main>
  )
}
