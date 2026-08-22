import { useState, useEffect } from 'react'
import { createFileRoute, Link } from '@tanstack/react-router'
import {
  Sparkles,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Clock,
  Phone,
  Building,
  User,
  Shield,
  Check,
  ChevronDown,
  Info,
  MessageSquare,
  RefreshCw,
  LogOut
} from 'lucide-react'
import { onboardBusiness } from '../server/onboard'
import type { OnboardPayload } from '../types/onboard'
import { validateInternationalPhoneNumber, sanitizeAndFormatPhoneNumber } from '../utils/phone'
import { supabase } from '../utils/supabase'
import type { User as SupabaseUser } from '@supabase/supabase-js'
import UserAuthGate from '../components/UserAuthGate'

export const Route = createFileRoute('/onboard')({
  component: OnboardWizard,
})

// Types for wizard state
type FormStep = 'basics' | 'ai-settings' | 'success' | 'fallback'

interface PendingBusiness extends Omit<OnboardPayload, 'whatsapp_phone_number_id' | 'meta_access_token'> {
  id: string
  created_at: string
  whatsapp_phone_number_id?: string
  whatsapp_display_number?: string
  meta_access_token?: string
}

function OnboardWizard() {
  const [user, setUser] = useState<SupabaseUser | null>(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [step, setStep] = useState<FormStep>('basics')
  const [loading, setLoading] = useState(false)
  const [apiError, setApiError] = useState<string | null>(null)
  const [successData, setSuccessData] = useState<{ businessId?: string; message?: string } | null>(null)

  // Admin Section Toggle & State
  const [showAdminPanel, setShowAdminPanel] = useState(false)
  const [saveAdminInBrowser, setSaveAdminInBrowser] = useState(true)

  // Form Fields State
  const [formData, setFormData] = useState({
    business_name: '',
    owner_name: '',
    owner_phone: '',
    industry: 'Beauty Salon',
    business_description: '',
    services: '',
    pricing: '',
    tone: 'Friendly, warm, bilingual Urdu/English',
    working_hours: '',
    whatsapp_phone_number_id: '',
    whatsapp_display_number: '',
    meta_access_token: '',
  })

  // Validation Errors State
  const [errors, setErrors] = useState<Record<string, string>>({})

  // Load saved Admin credentials & setup auth on mount
  useEffect(() => {
    // Check initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null)
      setAuthLoading(false)
    })

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
      setAuthLoading(false)
    })

    try {
      const savedNumberId = localStorage.getItem('looply_admin_phone_id')
      const savedDisplayNum = localStorage.getItem('looply_admin_display_num')
      const savedToken = localStorage.getItem('looply_admin_token')

      if (savedNumberId || savedDisplayNum || savedToken) {
        setFormData((prev) => ({
          ...prev,
          whatsapp_phone_number_id: savedNumberId || '',
          whatsapp_display_number: savedDisplayNum || '',
          meta_access_token: savedToken || '',
        }))
        // Automatically show Admin Panel if saved details exist, implying an admin is using this device
        setShowAdminPanel(true)
      }
    } catch (e) {
      console.error('Failed to load admin settings from localStorage', e)
    }

    return () => {
      subscription.unsubscribe()
    }
  }, [])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
    if (errors[name]) {
      setErrors((prev) => {
        const next = { ...prev }
        delete next[name]
        return next
      })
    }
  }

  const handlePhoneBlur = () => {
    setFormData((prev) => {
      const sanitized = sanitizeAndFormatPhoneNumber(prev.owner_phone)
      return { ...prev, owner_phone: sanitized }
    })
  }

  const handleToneSelect = (toneValue: string) => {
    setFormData((prev) => ({ ...prev, tone: toneValue }))
  }

  // Pre-fill pricing example
  const handlePreFillPricing = () => {
    setFormData((prev) => ({
      ...prev,
      pricing: 'Bridal makeup starts at Rs 15,000. Party makeup from Rs 5,000.',
    }))
  }

  // Pre-fill services example
  const handlePreFillServices = () => {
    setFormData((prev) => ({
      ...prev,
      services: 'Bridal makeup, party makeup, hair color, facial, threading',
    }))
  }

  // Validation for Step 1 (Basics)
  const validateStep1 = () => {
    const sanitizedPhone = sanitizeAndFormatPhoneNumber(formData.owner_phone)
    if (sanitizedPhone !== formData.owner_phone) {
      setFormData((prev) => ({ ...prev, owner_phone: sanitizedPhone }))
    }

    const newErrors: Record<string, string> = {}
    if (!formData.business_name.trim()) {
      newErrors.business_name = 'Business name is required'
    } else if (formData.business_name.length > 120) {
      newErrors.business_name = 'Business name must be less than 120 characters'
    }

    if (!formData.owner_name.trim()) {
      newErrors.owner_name = 'Your name is required'
    }

    const phoneToValidate = sanitizedPhone || formData.owner_phone
    if (!phoneToValidate.trim()) {
      newErrors.owner_phone = 'WhatsApp number is required'
    } else if (!validateInternationalPhoneNumber(phoneToValidate)) {
      newErrors.owner_phone = 'Please enter a valid international format (e.g. +923215574715)'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleNextStep = () => {
    if (validateStep1()) {
      setStep('ai-settings')
      setApiError(null)
    }
  }

  const handlePrevStep = () => {
    setStep('basics')
    setApiError(null)
  }

  const saveToSupabase = async () => {
    if (!user) throw new Error('Not authenticated')

    // 1. Save business details
    // Check if record exists first to run insert vs update
    const { data: existingBiz, error: bizSelectError } = await supabase
      .from('businesses')
      .select('id')
      .eq('id', user.id)
      .maybeSingle()

    if (bizSelectError) {
      console.error('Error checking existing business:', bizSelectError)
    }

    let bizError;
    const businessPayload = {
      name: formData.business_name,
      owner_name: formData.owner_name,
      owner_phone: formData.owner_phone,
      industry: formData.industry,
      whatsapp_phone_number_id: formData.whatsapp_phone_number_id.trim() || null,
      whatsapp_display_number: formData.whatsapp_display_number.trim() || null,
      meta_access_token: formData.meta_access_token.trim() || null,
    }

    if (existingBiz) {
      // Update existing record
      const { error } = await supabase
        .from('businesses')
        .update(businessPayload)
        .eq('id', user.id)
      bizError = error
    } else {
      // Insert new record
      const { error } = await supabase
        .from('businesses')
        .insert({
          id: user.id,
          ...businessPayload,
        })
      bizError = error
    }

    if (bizError) {
      console.error('Error saving business to Supabase:', {
        message: bizError.message,
        code: bizError.code,
        details: bizError.details,
        hint: bizError.hint
      })
      throw new Error(`${bizError.message} (Code: ${bizError.code}). Please ensure that the Supabase RLS INSERT policy is configured correctly for the authenticated role.`)
    }

    // 2. Upsert business settings
    // Select first to find if a settings record exists
    const { data: settingsRow, error: settingsSelectError } = await supabase
      .from('business_settings')
      .select('id')
      .eq('business_id', user.id)
      .maybeSingle()

    if (settingsSelectError) {
      console.error('Error checking business settings:', settingsSelectError)
      throw new Error(settingsSelectError.message)
    }

    const settingsPayload = {
      business_id: user.id,
      business_description: formData.business_description || null,
      services: formData.services || null,
      pricing: formData.pricing || null,
      tone: formData.tone || null,
      working_hours: formData.working_hours || null,
    }

    if (settingsRow) {
      const { error: updateError } = await supabase
        .from('business_settings')
        .update(settingsPayload)
        .eq('id', settingsRow.id)
      if (updateError) {
        console.error('Error updating business settings:', {
          message: updateError.message,
          code: updateError.code,
          details: updateError.details,
          hint: updateError.hint
        })
        throw new Error(`${updateError.message} (Code: ${updateError.code}).`)
      }
    } else {
      const { error: insertError } = await supabase
        .from('business_settings')
        .insert(settingsPayload)
      if (insertError) {
        console.error('Error inserting business settings:', {
          message: insertError.message,
          code: insertError.code,
          details: insertError.details,
          hint: insertError.hint
        })
        throw new Error(`${insertError.message} (Code: ${insertError.code}).`)
      }
    }
  }

  // Main Submit Handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setApiError(null)

    // Verify step 1 basics are correct
    if (!validateStep1()) {
      setStep('basics')
      return
    }

    // Determine if we are running the API call (Admin credentials provided) OR saving as pending (Public user only)
    const hasAdminDetails =
      formData.whatsapp_phone_number_id.trim() !== '' &&
      formData.meta_access_token.trim() !== ''

    if (!hasAdminDetails && showAdminPanel) {
      // Admin Panel is open, but details are incomplete. Force validation
      const adminErrors: Record<string, string> = {}
      if (!formData.whatsapp_phone_number_id.trim()) {
        adminErrors.whatsapp_phone_number_id = 'Meta Phone Number ID is required'
      }
      if (!formData.meta_access_token.trim()) {
        adminErrors.meta_access_token = 'Meta Access Token is required'
      }
      setErrors((prev) => ({ ...prev, ...adminErrors }))
      return
    }

    setLoading(true)

    try {
      // Save details to Supabase (Pending state if hasAdminDetails is false)
      await saveToSupabase()

      if (hasAdminDetails) {
        // Option 1: Trigger secure API call immediately
        if (saveAdminInBrowser) {
          localStorage.setItem('looply_admin_phone_id', formData.whatsapp_phone_number_id)
          localStorage.setItem('looply_admin_display_num', formData.whatsapp_display_number)
          localStorage.setItem('looply_admin_token', formData.meta_access_token)
        } else {
          localStorage.removeItem('looply_admin_phone_id')
          localStorage.removeItem('looply_admin_display_num')
          localStorage.removeItem('looply_admin_token')
        }

        const payload: OnboardPayload = {
          business_name: formData.business_name,
          owner_name: formData.owner_name,
          owner_phone: formData.owner_phone,
          industry: formData.industry,
          business_description: formData.business_description || undefined,
          services: formData.services || undefined,
          pricing: formData.pricing || undefined,
          tone: formData.tone,
          working_hours: formData.working_hours || undefined,
          whatsapp_phone_number_id: formData.whatsapp_phone_number_id,
          whatsapp_display_number: formData.whatsapp_display_number || undefined,
          meta_access_token: formData.meta_access_token,
        }

        const res = await onboardBusiness({ data: payload })

        if (res.success) {
          setSuccessData({
            businessId: res.business_id || user?.id,
            message: res.message,
          })
          setStep('success')
        } else {
          if (res.error === 'Timeout' || res.error === 'NetworkError') {
            // Webhook timed out but details were already saved to Supabase! Show fallback
            setStep('fallback')
          } else if (res.error?.toLowerCase().includes('already connected') || res.error?.toLowerCase().includes('duplicate')) {
            setApiError('This WhatsApp number is already connected to Looply.')
          } else {
            setApiError(res.error || 'An unexpected error occurred during activation. Please review your credentials.')
          }
        }
      } else {
        // Option 2: Public customer workflow (saves details as pending)
        setStep('fallback')
      }
    } catch (err: any) {
      console.error('Submit error:', err)
      setApiError(err.message || 'An error occurred while saving your registration. Please try again.')
    } finally {
      setLoading(false)
    }
  }


  // Restart onboarding wizard
  const handleReset = () => {
    setFormData({
      business_name: '',
      owner_name: '',
      owner_phone: '',
      industry: 'Beauty Salon',
      business_description: '',
      services: '',
      pricing: '',
      tone: 'Friendly, warm, bilingual Urdu/English',
      working_hours: '',
      whatsapp_phone_number_id: formData.whatsapp_phone_number_id, // keep admin credentials
      whatsapp_display_number: formData.whatsapp_display_number,
      meta_access_token: formData.meta_access_token,
    })
    setErrors({})
    setApiError(null)
    setSuccessData(null)
    setStep('basics')
  }

  if (authLoading) {
    return (
      <main className="page-wrap px-4 py-8 sm:py-12 flex items-center justify-center min-h-[50vh]">
        <div className="text-center">
          <RefreshCw className="h-8 w-8 animate-spin text-[var(--lagoon)] mx-auto mb-4" />
          <p className="text-sm text-[var(--sea-ink-soft)] font-medium">Verifying session...</p>
        </div>
      </main>
    )
  }

  if (!user) {
    return (
      <main className="page-wrap px-4 py-8 sm:py-12">
        <UserAuthGate onAuthSuccess={() => {
          supabase.auth.getSession().then(({ data: { session } }) => {
            setUser(session?.user ?? null)
          })
        }} />
      </main>
    )
  }

  return (
    <main className="page-wrap px-4 py-8 sm:py-12">
      <div className="mx-auto max-w-2xl">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--sea-ink-soft)] m-0">
            Business Dashboard
          </h2>
          <button
            onClick={async () => {
              if (confirm('Are you sure you want to sign out?')) {
                await supabase.auth.signOut()
              }
            }}
            className="demo-button demo-button-secondary text-xs flex items-center gap-1.5 py-1 px-3 border-red-200 hover:bg-red-50 text-red-600 dark:border-red-900/30 dark:hover:bg-red-950/20 dark:text-red-400"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign Out ({user.email})
          </button>
        </div>
        
        {/* Progress Tracker (only visible in form stages) */}
        {(step === 'basics' || step === 'ai-settings') && (
          <div className="mb-8">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[var(--sea-ink-soft)]">
              <span className={step === 'basics' ? 'text-[var(--palm)] font-extrabold' : ''}>1. Business Basics</span>
              <span className={step === 'ai-settings' ? 'text-[var(--palm)] font-extrabold' : ''}>2. AI Settings</span>
              <span>3. WhatsApp Connected</span>
            </div>
            <div className="mt-3 h-2 w-full rounded-full bg-[var(--line)] overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[var(--lagoon)] to-[var(--palm)] transition-all duration-300 ease-out"
                style={{ width: step === 'basics' ? '33%' : '66%' }}
              />
            </div>
          </div>
        )}

        {/* Wizard Container */}
        <div className="island-shell rise-in rounded-[1.75rem] p-6 sm:p-10 relative overflow-hidden">
          
          {/* Visual gradients */}
          <div className="pointer-events-none absolute -left-20 -top-24 h-56 w-56 rounded-full bg-[radial-gradient(circle,rgba(0,145,255,0.22),transparent_66%)]" />
          <div className="pointer-events-none absolute -bottom-20 -right-20 h-56 w-56 rounded-full bg-[radial-gradient(circle,rgba(0,205,255,0.12),transparent_66%)]" />

          {/* Render Step 1: Basics */}
          {step === 'basics' && (
            <div className="relative z-10">
              <div className="mb-6">
                <span className="island-kicker">Step 1 of 2</span>
                <h1 className="display-title mt-1 text-3xl font-extrabold text-[var(--sea-ink)] sm:text-4xl">
                  Tell us about your business
                </h1>
                <p className="mt-2 text-sm text-[var(--sea-ink-soft)]">
                  Let's gather some basic information to configure your WhatsApp assistant.
                </p>
              </div>

              {apiError && (
                <div className="demo-alert demo-alert-danger mb-6 flex items-start gap-3">
                  <AlertCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-red-600" />
                  <div>
                    <h4 className="font-semibold text-red-900">Onboarding Alert</h4>
                    <p className="mt-1 text-sm text-red-800">{apiError}</p>
                  </div>
                </div>
              )}

              <div className="space-y-5">
                <div>
                  <label htmlFor="business_name" className="block text-sm font-bold text-[var(--sea-ink)] mb-1.5 flex justify-between">
                    Business Name <span className="text-[var(--sea-ink-soft)] font-normal text-xs">Required</span>
                  </label>
                  <div className="relative">
                    <Building className="absolute left-3 top-3.5 h-4 w-4 text-[var(--sea-ink-soft)]" />
                    <input
                      type="text"
                      id="business_name"
                      name="business_name"
                      value={formData.business_name}
                      onChange={handleChange}
                      placeholder="e.g. GlowUp Studio"
                      maxLength={120}
                      className="demo-input !pl-10"
                    />
                  </div>
                  {errors.business_name && (
                    <p className="mt-1.5 text-xs font-bold text-red-600 flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" /> {errors.business_name}
                    </p>
                  )}
                  <p className="mt-1 text-right text-[10px] text-[var(--sea-ink-soft)]">
                    {formData.business_name.length}/120 chars
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="owner_name" className="block text-sm font-bold text-[var(--sea-ink)] mb-1.5 flex justify-between">
                      Your Name <span className="text-[var(--sea-ink-soft)] font-normal text-xs">Required</span>
                    </label>
                    <div className="relative">
                      <User className="absolute left-3 top-3.5 h-4 w-4 text-[var(--sea-ink-soft)]" />
                      <input
                        type="text"
                        id="owner_name"
                        name="owner_name"
                        value={formData.owner_name}
                        onChange={handleChange}
                        placeholder="e.g. Hamza"
                        className="demo-input !pl-10"
                      />
                    </div>
                    {errors.owner_name && (
                      <p className="mt-1.5 text-xs font-bold text-red-600 flex items-center gap-1">
                        <AlertCircle className="h-3 w-3" /> {errors.owner_name}
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="owner_phone" className="block text-sm font-bold text-[var(--sea-ink)] mb-1.5 flex justify-between">
                      WhatsApp Number <span className="text-[var(--sea-ink-soft)] font-normal text-xs">Required</span>
                    </label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-3.5 h-4 w-4 text-[var(--sea-ink-soft)]" />
                      <input
                        type="text"
                        id="owner_phone"
                        name="owner_phone"
                        value={formData.owner_phone}
                        onChange={handleChange}
                        onBlur={handlePhoneBlur}
                        placeholder="e.g. +923215574715"
                        className="demo-input !pl-10"
                      />
                    </div>
                    {errors.owner_phone && (
                      <p className="mt-1.5 text-xs font-bold text-red-600 flex items-center gap-1">
                        <AlertCircle className="h-3 w-3" /> {errors.owner_phone}
                      </p>
                    )}
                    <span className="mt-1.5 block text-[10px] text-[var(--sea-ink-soft)]">
                      Include country code starting with `+` (e.g. +92 or +1).
                    </span>
                  </div>
                </div>

                <div>
                  <label htmlFor="industry" className="block text-sm font-bold text-[var(--sea-ink)] mb-1.5">
                    Industry
                  </label>
                  <div className="relative">
                    <select
                      id="industry"
                      name="industry"
                      value={formData.industry}
                      onChange={handleChange}
                      className="demo-select appearance-none pr-10"
                    >
                      <option value="Beauty Salon">Beauty Salon</option>
                      <option value="Barbershop">Barbershop</option>
                      <option value="Restaurant">Restaurant</option>
                      <option value="Clinic">Clinic</option>
                      <option value="Gym">Gym</option>
                      <option value="Boutique">Boutique</option>
                      <option value="Real Estate">Real Estate</option>
                      <option value="Other">Other</option>
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3.5 top-3.5 h-4 w-4 text-[var(--sea-ink-soft)]" />
                  </div>
                </div>

                <div>
                  <label htmlFor="business_description" className="block text-sm font-bold text-[var(--sea-ink)] mb-1.5">
                    Describe your business <span className="text-[var(--sea-ink-soft)] font-normal text-xs">Optional</span>
                  </label>
                  <textarea
                    id="business_description"
                    name="business_description"
                    value={formData.business_description}
                    onChange={handleChange}
                    placeholder="e.g. A premier beauty salon in Peshawar offering specialized bridal makeup, hair styling, and skincare treatments."
                    className="demo-textarea"
                  />
                  <p className="mt-1 text-xs text-[var(--sea-ink-soft)]">
                    Keep it to 1-2 lines. This helps the AI understand the business profile.
                  </p>
                </div>
              </div>

              <div className="mt-8 flex justify-end">
                <button
                  type="button"
                  onClick={handleNextStep}
                  className="demo-button"
                >
                  Continue to AI Settings <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* Render Step 2: AI Settings & Admin Section */}
          {step === 'ai-settings' && (
            <form onSubmit={handleSubmit} className="relative z-10">
              <div className="mb-6">
                <span className="island-kicker">Step 2 of 2</span>
                <h1 className="display-title mt-1 text-3xl font-extrabold text-[var(--sea-ink)] sm:text-4xl">
                  AI Assistant Settings
                </h1>
                <p className="mt-2 text-sm text-[var(--sea-ink-soft)]">
                  Train the AI chatbot to accurately represent your business.
                </p>
              </div>

              {apiError && (
                <div className="demo-alert demo-alert-danger mb-6 flex items-start gap-3">
                  <AlertCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-red-600" />
                  <div>
                    <h4 className="font-semibold text-red-900">Onboarding Alert</h4>
                    <p className="mt-1 text-sm text-red-800">{apiError}</p>
                  </div>
                </div>
              )}

              <div className="space-y-6">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor="services" className="block text-sm font-bold text-[var(--sea-ink)]">
                      Services / Products Offered <span className="text-[var(--sea-ink-soft)] font-normal text-xs">Optional</span>
                    </label>
                    <button
                      type="button"
                      onClick={handlePreFillServices}
                      className="text-xs text-[var(--lagoon-deep)] font-semibold hover:underline bg-transparent border-0 cursor-pointer p-0"
                    >
                      Fill Example
                    </button>
                  </div>
                  <textarea
                    id="services"
                    name="services"
                    value={formData.services}
                    onChange={handleChange}
                    placeholder="e.g. Bridal makeup, party makeup, hair color, facial treatments"
                    className="demo-textarea"
                  />
                  <p className="mt-1 text-xs text-[var(--sea-ink-soft)]">
                    Comma-separated is fine. The AI uses this to answer customer requests.
                  </p>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor="pricing" className="block text-sm font-bold text-[var(--sea-ink)] flex items-center gap-1">
                      Typical Prices <span className="text-[var(--sea-ink-soft)] font-normal text-xs">Optional</span>
                    </label>
                    <button
                      type="button"
                      onClick={handlePreFillPricing}
                      className="text-xs text-[var(--lagoon-deep)] font-semibold hover:underline bg-transparent border-0 cursor-pointer p-0"
                    >
                      Fill Example
                    </button>
                  </div>
                  <textarea
                    id="pricing"
                    name="pricing"
                    value={formData.pricing}
                    onChange={handleChange}
                    placeholder="e.g. Bridal makeup starts at Rs 15,000. Party makeup from Rs 5,000. Haircut: Rs 1,500."
                    className="demo-textarea"
                  />
                  <div className="mt-1.5 flex items-start gap-1.5 text-xs text-[var(--palm)] bg-[rgba(0,205,255,0.06)] rounded-lg p-2.5 border border-[rgba(0,205,255,0.12)]">
                    <Info className="h-4 w-4 flex-shrink-0 mt-0.5" />
                    <span>
                      <strong>Important:</strong> The AI will only quote prices explicitly written here. It never invents pricing.
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-bold text-[var(--sea-ink)] mb-2">
                    How should messages sound? (Tone)
                  </label>
                  <div className="grid gap-2 grid-cols-1 sm:grid-cols-2">
                    {[
                      'Friendly, warm, bilingual Urdu/English',
                      'Friendly & warm',
                      'Professional',
                      'Casual'
                    ].map((toneOpt) => (
                      <button
                        key={toneOpt}
                        type="button"
                        onClick={() => handleToneSelect(toneOpt)}
                        className={`flex items-center justify-between px-4 py-3 rounded-xl border text-sm font-semibold transition text-left ${
                          formData.tone === toneOpt
                            ? 'border-[var(--lagoon-deep)] bg-[rgba(0,145,255,0.14)] text-[var(--sea-ink)]'
                            : 'border-[var(--line)] bg-[var(--chip-bg)] text-[var(--sea-ink-soft)] hover:border-[rgba(15,43,72,0.25)]'
                        }`}
                      >
                        <span>{toneOpt === 'Friendly, warm, bilingual Urdu/English' ? 'Bilingual (Urdu/English)' : toneOpt}</span>
                        {formData.tone === toneOpt && <Check className="h-4 w-4 text-[var(--palm)] flex-shrink-0" />}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label htmlFor="working_hours" className="block text-sm font-bold text-[var(--sea-ink)] mb-1.5">
                    Working Hours <span className="text-[var(--sea-ink-soft)] font-normal text-xs">Optional</span>
                  </label>
                  <div className="relative">
                    <Clock className="absolute left-3 top-3.5 h-4 w-4 text-[var(--sea-ink-soft)]" />
                    <input
                      type="text"
                      id="working_hours"
                      name="working_hours"
                      value={formData.working_hours}
                      onChange={handleChange}
                      placeholder="e.g. Mon-Sat 10am-9pm"
                      className="demo-input !pl-10"
                    />
                  </div>
                </div>

                {/* Collapsible Admin Meta credentials section */}
                <div className="border border-[var(--line)] rounded-2xl overflow-hidden mt-8 bg-[rgba(255,255,255,0.4)]">
                  <button
                    type="button"
                    onClick={() => setShowAdminPanel(!showAdminPanel)}
                    className="w-full flex items-center justify-between px-5 py-4 font-bold text-sm text-[var(--sea-ink)] bg-[rgba(15,43,72,0.04)] border-0 hover:bg-[rgba(15,43,72,0.08)] cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <Shield className="h-4 w-4 text-[var(--palm)]" />
                      White-Glove Admin Settings
                    </span>
                    <span className="text-xs text-[var(--lagoon-deep)] font-semibold flex items-center gap-1">
                      {showAdminPanel ? 'Hide Settings' : 'Expand Settings'}
                      <ChevronDown className={`h-3 w-3 transform transition-transform ${showAdminPanel ? 'rotate-180' : ''}`} />
                    </span>
                  </button>

                  {showAdminPanel && (
                    <div className="p-5 border-t border-[var(--line)] space-y-4">
                      <div className="text-xs text-[var(--sea-ink-soft)] mb-2 flex items-start gap-1.5">
                        <Info className="h-4 w-4 text-[var(--palm)] flex-shrink-0 mt-0.5" />
                        <span>
                          These technical credentials are for Looply's team. Public SME clients should never see them. If omitted, the business details will be saved to the Admin Portal as "Pending Activation".
                        </span>
                      </div>

                      <div>
                        <label htmlFor="whatsapp_phone_number_id" className="block text-xs font-bold text-[var(--sea-ink)] mb-1 flex justify-between">
                          WhatsApp Phone Number ID <span className="text-red-500 font-bold">*</span>
                        </label>
                        <input
                          type="text"
                          id="whatsapp_phone_number_id"
                          name="whatsapp_phone_number_id"
                          value={formData.whatsapp_phone_number_id}
                          onChange={handleChange}
                          placeholder="e.g. 1049827318223950"
                          className="demo-input py-2 text-xs"
                        />
                        {errors.whatsapp_phone_number_id && (
                          <p className="mt-1 text-[10px] font-bold text-red-600">
                            {errors.whatsapp_phone_number_id}
                          </p>
                        )}
                      </div>

                      <div>
                        <label htmlFor="whatsapp_display_number" className="block text-xs font-bold text-[var(--sea-ink)] mb-1">
                          WhatsApp Display Number (Readable)
                        </label>
                        <input
                          type="text"
                          id="whatsapp_display_number"
                          name="whatsapp_display_number"
                          value={formData.whatsapp_display_number}
                          onChange={handleChange}
                          placeholder="e.g. 15556319711"
                          className="demo-input py-2 text-xs"
                        />
                      </div>

                      <div>
                        <label htmlFor="meta_access_token" className="block text-xs font-bold text-[var(--sea-ink)] mb-1 flex justify-between">
                          Meta Access Token <span className="text-red-500 font-bold">*</span>
                        </label>
                        <input
                          type="text"
                          id="meta_access_token"
                          name="meta_access_token"
                          value={formData.meta_access_token}
                          onChange={handleChange}
                          placeholder="e.g. EAAV..."
                          className="demo-input py-2 text-xs"
                        />
                        {errors.meta_access_token && (
                          <p className="mt-1 text-[10px] font-bold text-red-600">
                            {errors.meta_access_token}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 mt-3 pt-2 border-t border-[var(--line)]">
                        <input
                          type="checkbox"
                          id="save_admin"
                          checked={saveAdminInBrowser}
                          onChange={(e) => setSaveAdminInBrowser(e.target.checked)}
                          className="h-4 w-4 rounded border-[var(--line)] text-[var(--palm)] focus:ring-[var(--lagoon)]"
                        />
                        <label htmlFor="save_admin" className="text-xs font-semibold text-[var(--sea-ink-soft)] cursor-pointer">
                          Remember these credentials in this browser
                        </label>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-10 flex flex-wrap gap-3 items-center justify-between">
                <button
                  type="button"
                  onClick={handlePrevStep}
                  disabled={loading}
                  className="demo-button demo-button-secondary"
                >
                  <ArrowLeft className="h-4 w-4" /> Back to Basics
                </button>

                <button
                  type="submit"
                  disabled={loading}
                  className="demo-button"
                >
                  {loading ? (
                    <>
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                      Connecting WhatsApp...
                    </>
                  ) : formData.whatsapp_phone_number_id.trim() && formData.meta_access_token.trim() ? (
                    <>
                      <Sparkles className="h-4 w-4 text-[var(--palm)]" /> Complete & Activate Looply
                    </>
                  ) : (
                    <>
                      Save Details & Finish
                    </>
                  )}
                </button>
              </div>
            </form>
          )}

          {/* Render Step 3: Success Screen */}
          {step === 'success' && (
            <div className="text-center py-6 relative z-10">
              <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-[rgba(0,205,255,0.12)] text-[var(--palm)] mb-6">
                <CheckCircle2 className="h-10 w-10" />
              </div>

              <span className="island-kicker block mb-1">Onboarding Completed</span>
              <h1 className="display-title text-3xl font-extrabold text-[var(--sea-ink)] sm:text-4xl">
                You're all set!
              </h1>
              
              <div className="my-8 max-w-md mx-auto text-base text-[var(--sea-ink-soft)] leading-relaxed space-y-4">
                <p className="bg-[var(--foam)] rounded-2xl border border-[var(--line)] p-4 font-semibold text-[var(--sea-ink)]">
                  Looply just sent a welcome message to your WhatsApp ({formData.owner_phone.slice(0, 7)}...).
                </p>
                <p>
                  Open WhatsApp and tap a button to see your leads — that's it. No app to install, no dashboard to learn.
                </p>
              </div>

              {successData?.businessId && (
                <div className="mb-8 max-w-sm mx-auto bg-[var(--chip-bg)] rounded-xl border border-[var(--chip-line)] p-3">
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-[var(--sea-ink-soft)] mb-0.5">
                    Your Business ID
                  </span>
                  <code className="text-xs font-mono text-[var(--sea-ink)] bg-transparent border-0 p-0 block select-all">
                    {successData.businessId}
                  </code>
                  <span className="block text-[9px] text-[var(--sea-ink-soft)] mt-1">
                    Keep this ID handy. You will need it for billing and settings.
                  </span>
                </div>
              )}

              <div className="flex flex-wrap justify-center gap-3 mt-6">
                <button
                  onClick={handleReset}
                  className="demo-button demo-button-secondary"
                >
                  Onboard Another Business
                </button>
                <Link
                  to="/admin"
                  className="demo-button"
                >
                  View Admin Dashboard
                </Link>
              </div>

              <div className="mt-8 pt-6 border-t border-[var(--line)]">
                <a
                  href={`mailto:support@looply.com?subject=WhatsApp Onboarding Help - ${formData.business_name}`}
                  className="text-xs font-semibold text-[var(--sea-ink-soft)] hover:text-[var(--sea-ink)] flex items-center justify-center gap-1 no-underline"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  Didn't get the welcome WhatsApp message? Contact Support
                </a>
              </div>
            </div>
          )}

          {/* Render Step 4: Fallback Saved Screen */}
          {step === 'fallback' && (
            <div className="text-center py-6 relative z-10">
              <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-[rgba(193,126,42,0.1)] text-amber-700 mb-6">
                <Clock className="h-10 w-10" />
              </div>

              <span className="island-kicker block mb-1">Details Saved</span>
              <h1 className="display-title text-3xl font-extrabold text-[var(--sea-ink)] sm:text-4xl">
                Onboarding Initiated
              </h1>

              <div className="my-8 max-w-md mx-auto text-base text-[var(--sea-ink-soft)] leading-relaxed space-y-4">
                <div className="bg-[var(--foam)] rounded-2xl border border-[var(--line)] p-4 font-semibold text-[var(--sea-ink)]">
                  We've saved your details — our team will finish your setup shortly.
                </div>
                <p>
                  We are setting up your custom WhatsApp number in our sandbox. You will receive a WhatsApp welcome message as soon as the white-glove setup completes!
                </p>
              </div>

              <div className="flex flex-wrap justify-center gap-3 mt-6">
                <button
                  onClick={handleReset}
                  className="demo-button demo-button-secondary"
                >
                  Onboard Another Business
                </button>
                <Link
                  to="/admin"
                  className="demo-button"
                >
                  Go to Admin Portal
                </Link>
              </div>

              <div className="mt-8 pt-6 border-t border-[var(--line)]">
                <a
                  href={`mailto:support@looply.com?subject=WhatsApp Onboarding Help - ${formData.business_name}`}
                  className="text-xs font-semibold text-[var(--sea-ink-soft)] hover:text-[var(--sea-ink)] flex items-center justify-center gap-1 no-underline"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  Need assistance? Contact Looply's white-glove team
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  )
}
