import { Link } from 'react-router-dom'

export default function Home() {
  return (
    <main className="min-h-screen bg-white">
      {/* Hero */}
      <section className="bg-gradient-to-br from-green-700 to-green-900 text-white">
        <div className="max-w-5xl mx-auto px-6 py-24 text-center">
          <span className="inline-block mb-4 text-sm font-semibold tracking-widest uppercase text-green-200">
            Business Health Checker
          </span>
          <h1 className="text-4xl sm:text-5xl font-bold leading-tight mb-6">
            How Healthy is Your Business?
          </h1>
          <p className="text-lg sm:text-xl text-green-100 max-w-2xl mx-auto mb-10">
            Get an in-depth assessment across key pillars — Legal, Finance, HR, Marketing,
            Technology and more — with a personalised PDF report and actionable recommendations.
          </p>
          <Link
            to="/start"
            className="inline-block bg-white text-green-800 font-semibold px-10 py-4 rounded-full text-lg shadow-lg hover:bg-green-50 transition-colors"
          >
            Start Your Assessment — ₦5,000
          </Link>
          <p className="mt-4 text-sm text-green-200">
            One-time payment · 10–15 minutes · Downloadable PDF report
          </p>
        </div>
      </section>

      {/* Assessment types */}
      <section className="max-w-5xl mx-auto px-6 py-20">
        <h2 className="text-2xl font-bold text-center text-gray-800 mb-4">Choose Your Assessment</h2>
        <p className="text-center text-gray-500 mb-12">Select the assessment that best matches your business stage.</p>
        <div className="grid sm:grid-cols-2 gap-8">
          {[
            { icon: '🏢', title: 'SME Business Health Check', desc: 'A comprehensive health check across 7 pillars: Legal, Finance & Accounting, HR, Marketing & Branding, Business Advisory, and Technology.', tag: 'Best for: Established SMEs seeking operational clarity', colour: 'green' },
            { icon: '🚀', title: 'Investor Readiness Assessment', desc: "Evaluate your startup's readiness to raise investment — covering Corporate Structure, Governance, Financial Readiness, Fundraising Materials, Team, Contracts, Compliance, and Exit Strategy.", tag: 'Best for: Startups preparing to raise funding', colour: 'blue' },
          ].map((t) => (
            <div key={t.title} className="border border-gray-200 rounded-2xl p-8 hover:shadow-lg transition-shadow">
              <div className={`w-12 h-12 rounded-full bg-${t.colour}-100 flex items-center justify-center mb-4`}>
                <span className="text-2xl">{t.icon}</span>
              </div>
              <h3 className="text-xl font-bold text-gray-800 mb-2">{t.title}</h3>
              <p className="text-gray-500 mb-4 text-sm leading-relaxed">{t.desc}</p>
              <p className={`text-${t.colour}-700 font-semibold text-sm`}>{t.tag}</p>
            </div>
          ))}
        </div>
        <div className="text-center mt-12">
          <Link to="/start" className="inline-block bg-green-700 text-white font-semibold px-10 py-4 rounded-full text-lg hover:bg-green-800 transition-colors">
            Begin Now
          </Link>
        </div>
      </section>

      {/* How it works */}
      <section className="bg-gray-50 py-20">
        <div className="max-w-4xl mx-auto px-6">
          <h2 className="text-2xl font-bold text-center text-gray-800 mb-12">How It Works</h2>
          <div className="grid sm:grid-cols-4 gap-8 text-center">
            {[
              { step: '1', title: 'Fill in your details', desc: 'Tell us about your business in a quick intro form' },
              { step: '2', title: 'Make payment', desc: 'Secure one-time payment of ₦5,000 via Paystack' },
              { step: '3', title: 'Take the assessment', desc: 'Answer questions across key business pillars' },
              { step: '4', title: 'Get your report', desc: 'Download a personalised PDF with scores and action points' },
            ].map((item) => (
              <div key={item.step}>
                <div className="w-10 h-10 rounded-full bg-green-700 text-white font-bold flex items-center justify-center mx-auto mb-3 text-sm">
                  {item.step}
                </div>
                <h4 className="font-semibold text-gray-800 mb-1">{item.title}</h4>
                <p className="text-sm text-gray-500">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="text-center py-8 text-sm text-gray-400 border-t border-gray-100">
        © {new Date().getFullYear()} Business Health Checker. All rights reserved.
      </footer>
    </main>
  )
}
