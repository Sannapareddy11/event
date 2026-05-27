import { Check, Loader2 } from 'lucide-react'
import { subscriptionAPI, paymentsAPI } from '@/lib/api'
import SectionHeader from '../common/SectionHeader'
import { useState, useEffect, useRef } from 'react'
import { formatINR } from '@/lib/utils'
import { useNavigate } from 'react-router-dom'

export default function PricingSection() {
  const [plans, setPlans] = useState([])
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    const fetchPlans = async () => {
      try {
        const data = await subscriptionAPI.getPublicPlans()
        setPlans(data || [])
      } catch (error) {
        console.error('Error fetching subscription plans:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchPlans()
  }, [])

  const getDurationDisplay = (plan) => {
    if (plan.durationDays === 365) return '/year'
    if (plan.durationDays === 90) return '/quarter'
    return '/month'
  }

  // ── Razorpay helpers ──────────────────────────────────────────────────────
  const razorpayLoaded = useRef(false)
  const loadRazorpayScript = () =>
    new Promise((resolve) => {
      if (window.Razorpay) { razorpayLoaded.current = true; return resolve(true) }
      const s = document.createElement('script')
      s.src = 'https://checkout.razorpay.com/v1/checkout.js'
      s.onload = () => { razorpayLoaded.current = true; resolve(true) }
      s.onerror = () => resolve(false)
      document.body.appendChild(s)
    })

  const openRazorpayCheckout = async ({ planId, planName, amount }) => {
    try {
      const { razorpayKey, subscriptionCheckout, confirmSubscription } = paymentsAPI
      const key = razorpayKey || import.meta.env.VITE_RAZORPAY_KEY_ID

      const isPlaceholder = () => {
        const v = String(key || '').trim()
        return !v || /xxxxxxxx/.test(v) || v === 'rzp_test_xxxxx' || v === 'your_secret_key' || v === 'rzp_test_xxxxxxxxxxxxxx'
      }
      if (isPlaceholder()) {
        alert('Razorpay is not configured. Set your real Razorpay Key ID as VITE_RAZORPAY_KEY_ID in frontend/.env (restart dev server after). ' +
              'If you already entered your keys in backend/.env, also add VITE_RAZORPAY_KEY_ID to frontend/.env.')
        return
      }
      if (!amount || amount <= 0) {
        alert('Invalid plan amount.')
        return
      }

      const ok = await loadRazorpayScript()
      if (!ok) { alert('Failed to load Razorpay. Please try again.'); return }

      const resp = await subscriptionCheckout(planId)
      const { razorpay: rp, transactionId } = resp

      if (!rp?.orderId) {
        alert(resp.message || 'Failed to create Razorpay order.')
        return
      }

      const options = {
        key,                             // Razorpay Key ID (frontend)
        amount: rp.amount,               // in paise
        currency: rp.currency || 'INR',
        name: 'Ultrakey It',
        description: ` ${planName}`,
        order_id: rp.orderId,
        handler: async function (response) {
          try {
            const confirmResp = await confirmSubscription({
              transactionId,
              razorpay_order_id:    response.razorpay_order_id,
              razorpay_payment_id:  response.razorpay_payment_id,
              razorpay_signature:   response.razorpay_signature,
            })
            if (!confirmResp || confirmResp.error) {
              alert('Payment confirmation failed: ' + (confirmResp?.message || confirmResp?.error?.reason || 'Unknown error'))
              return
            }
            alert('✅ Payment Successful! Your subscription is now active. Redirecting…')
            window.location.replace('/dashboard')
          } catch (err) {
            const detail = err?.response?.data || err
            console.error('[Payment] confirm error:', detail)
            alert('Payment confirmation failed: ' + (detail.message || detail.error?.reason || detail.error?.description || err.message || 'Please contact support.'))
          }
        },
        modal: {
          ondismiss: function () {
            console.log('Razorpay checkout dismissed by user.')
          },
        },
        prefill: {
          name:   localStorage.getItem('user')
            ? JSON.parse(localStorage.getItem('user') || '{}').name || ''
            : '',
          email:  localStorage.getItem('user')
            ? JSON.parse(localStorage.getItem('user') || '{}').email || ''
            : '',
        },
        theme: { color: '#3b82f6' },
      }

      const rz = new window.Razorpay(options)
      rz.open()
    } catch (err) {
      alert('Payment setup failed: ' + (err.message || 'Unknown error'))
    }
  }

  const handlePlanButton = (plan) => {
    const isPro = plan?.name?.toLowerCase() === 'professional'
    const isEnt = plan?.name?.toLowerCase() === 'enterprise'
    if (isEnt) return navigate('/contact')
    const isLoggedIn = !!localStorage.getItem('token')
    if (isLoggedIn && !isEnt) {
      openRazorpayCheckout({ planId: plan._id || plan.id, planName: plan.name, amount: plan.price })
    } else {
      navigate('/login')
    }
  }

  if (loading) {
    return (
      <section id="pricing" className="py-16 bg-white px-4">
        <div className="max-w-7xl mx-auto">
          <SectionHeader eyebrow="Pricing" title="Simple, Transparent Pricing" subtitle="No hidden fees. Cancel anytime." />
          <div className="flex justify-center items-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-700"></div>
          </div>
        </div>
      </section>
    )
  }

  if (plans.length === 0) {
    return (
      <section id="pricing" className="py-16 bg-white px-4">
        <div className="max-w-7xl mx-auto">
          <SectionHeader eyebrow="Pricing" title="Simple, Transparent Pricing" subtitle="No hidden fees. Cancel anytime." />
          <div className="text-center py-12">
            <p className="text-gray-600">No subscription plans available at the moment.</p>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section id="pricing" className="py-16 bg-white px-4">
      <div className="max-w-7xl mx-auto">
         <SectionHeader eyebrow="Pricing" title="Simple, Transparent Pricing" subtitle="No hidden fees. Cancel anytime." />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch mt-5 max-w-6xl mx-auto">
          {plans.map((p, i) => (
            <div
              key={p._id || p.id || i}
              className={`rounded-2xl overflow-hidden transition-all duration-300 ${
                p.name?.toLowerCase() === 'professional'
                  ? 'bg-gradient-to-br from-primary-700 to-primary-900 shadow-2xl shadow-primary-200 scale-105'
                  : 'bg-white border border-slate-200 hover:shadow-lg'
              }`}
            >
              {p.name?.toLowerCase() === 'professional' && (
                <div className="text-center bg-amber-400 text-white text-xs font-bold py-1.5 tracking-wide">
                  MOST POPULAR
                </div>
              )}
              <div className="p-8 flex flex-col h-full">
                <p className={`text-sm font-semibold mb-1 ${p.name?.toLowerCase() === 'professional' ? 'text-primary-200' : 'text-slate-500'}`}>{p.name}</p>
                <div className="flex items-baseline gap-1 mb-6">
                  <span className={`text-4xl font-black ${p.name?.toLowerCase() === 'professional' ? 'text-white' : 'text-slate-800'}`}>{formatINR(p.price)}</span>
                  <span className={`text-sm ${p.name?.toLowerCase() === 'professional' ? 'text-primary-300' : 'text-slate-400'}`}>{getDurationDisplay(p)}</span>
                </div>
                <ul className="space-y-3 mb-8 flex-grow">
                  {(Array.isArray(p.features) ? p.features : []).map((f, j) => (
                    <li key={j} className="flex items-center gap-2.5">
                      <div className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 ${
                        p.name?.toLowerCase() === 'professional' ? 'bg-white/20' : 'bg-primary-50'
                      }`}>
                        <Check size={11} className={p.name?.toLowerCase() === 'professional' ? 'text-white' : 'text-primary-700'} strokeWidth={2.5} />
                      </div>
                      <span className={`text-sm ${p.name?.toLowerCase() === 'professional' ? 'text-white/85' : 'text-slate-600'}`}>{f}</span>
                    </li>
                  ))}
                </ul>
                <button
                  onClick={() => handlePlanButton(p)}
                  className={`w-full py-3 rounded-xl font-bold text-sm transition-all duration-200 ${
                    p.name?.toLowerCase() === 'professional'
                      ? 'bg-white/15 text-white border-2 border-white/30 hover:bg-white/25'
                      : 'bg-primary-700 text-white hover:bg-primary-800'
                  }`}
                >
                  {p.name?.toLowerCase() === 'enterprise' ? 'Contact Sales' : p.name?.toLowerCase() === 'professional' ? 'Start Free Trial' : 'Get Started'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
