import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Home from './pages/Home'
import Start from './pages/Start'
import Payment from './pages/Payment'
import PaymentVerify from './pages/PaymentVerify'
import Assessment from './pages/Assessment'
import Results from './pages/Results'
import PaymentFailed from './pages/PaymentFailed'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/start" element={<Start />} />
        <Route path="/payment" element={<Payment />} />
        <Route path="/payment/verify" element={<PaymentVerify />} />
        <Route path="/payment/failed" element={<PaymentFailed />} />
        <Route path="/assessment" element={<Assessment />} />
        <Route path="/results" element={<Results />} />
      </Routes>
    </BrowserRouter>
  )
}
