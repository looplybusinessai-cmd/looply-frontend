import { useState } from 'react'
import { supabase } from '../utils/supabase'
import { Lock, Mail, ArrowRight, RefreshCw, AlertCircle, CheckCircle2 } from 'lucide-react'

interface UserAuthGateProps {
  onAuthSuccess: () => void
}

export default function UserAuthGate({ onAuthSuccess }: UserAuthGateProps) {
  const [isSignUp, setIsSignUp] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setMessage(null)
    setLoading(true)

    try {
      if (isSignUp) {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
        })
        if (signUpError) throw signUpError
        
        if (data.user && data.session) {
          setMessage('Account created successfully! Loading your onboarding dashboard...')
          setTimeout(() => {
            onAuthSuccess()
          }, 1500)
        } else {
          setMessage('Signup successful! Please check your email for a verification link to activate your account.')
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password,
        })
        if (signInError) throw signInError
        onAuthSuccess()
      }
    } catch (err: any) {
      setError(err.message || 'An unexpected authentication error occurred.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex items-center justify-center min-h-[60vh] px-4 py-6">
      <div className="island-shell w-full max-w-md rounded-2xl p-6 sm:p-8 transition-all">
        <div className="text-center mb-8">
          <span className="island-kicker uppercase tracking-wider text-xs font-bold">Get Started</span>
          <h2 className="display-title mt-2 text-2xl sm:text-3xl font-extrabold text-[var(--sea-ink)]">
            {isSignUp ? 'Create your Looply Account' : 'Sign in to Looply'}
          </h2>
          <p className="text-sm text-[var(--sea-ink-soft)] mt-1">
            {isSignUp
              ? 'Register to connect your WhatsApp number and configure your AI assistant.'
              : 'Sign in to manage your WhatsApp automation settings.'}
          </p>
        </div>

        {error && (
          <div className="flex items-start gap-3 p-4 mb-6 rounded-xl border border-red-200 bg-red-50/50 text-red-700 text-sm">
            <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-red-800">Authentication Failed</p>
              <p className="mt-0.5">{error}</p>
            </div>
          </div>
        )}

        {message && (
          <div className="flex items-start gap-3 p-4 mb-6 rounded-xl border border-emerald-200 bg-emerald-50/50 text-emerald-700 text-sm">
            <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-emerald-800">Success</p>
              <p className="mt-0.5">{message}</p>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="email" className="block text-xs font-bold text-[var(--sea-ink)] mb-1">
              Email Address
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[var(--sea-ink-soft)]">
                <Mail className="h-4 w-4" />
              </span>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="yourname@example.com"
                className="demo-input pl-10"
                disabled={loading}
              />
            </div>
          </div>

          <div>
            <label htmlFor="password" className="block text-xs font-bold text-[var(--sea-ink)] mb-1">
              Password
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[var(--sea-ink-soft)]">
                <Lock className="h-4 w-4" />
              </span>
              <input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="demo-input pl-10"
                disabled={loading}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="demo-button w-full justify-center mt-6 transition-all active:scale-[0.98]"
          >
            {loading ? (
              <RefreshCw className="h-5 w-5 animate-spin" />
            ) : (
              <>
                {isSignUp ? 'Register & Continue' : 'Sign In'}
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        <div className="mt-8 pt-6 border-t border-[var(--line)] text-center text-xs">
          <p className="text-[var(--sea-ink-soft)]">
            {isSignUp ? 'Already have an account?' : 'New to Looply?'}
            <button
              type="button"
              onClick={() => {
                setIsSignUp(!isSignUp)
                setError(null)
                setMessage(null)
              }}
              className="ml-1.5 font-bold text-[var(--lagoon-deep)] hover:underline focus:outline-none"
              disabled={loading}
            >
              {isSignUp ? 'Sign In instead' : 'Create an account'}
            </button>
          </p>
        </div>
      </div>
    </div>
  )
}
