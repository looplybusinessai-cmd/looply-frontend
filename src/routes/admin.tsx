import { useState, useEffect } from 'react'
import { createFileRoute, Link } from '@tanstack/react-router'
import {
  Shield,
  Clock,
  CheckCircle2,
  AlertCircle,
  User,
  Phone,
  Settings,
  Plus,
  RefreshCw,
  Search,
  Check,
  ChevronRight,
  Trash2,
  LogOut
} from 'lucide-react'
import { onboardBusiness } from '../server/onboard'
import type { OnboardPayload } from '../types/onboard'
import { supabase } from '../utils/supabase'
import type { User as SupabaseUser } from '@supabase/supabase-js'
import AdminAuthGate from '../components/AdminAuthGate'

export const Route = createFileRoute('/admin')({
  component: AdminDashboard,
})

interface PendingBusiness {
  id: string
  business_name: string
  owner_name: string
  owner_phone: string
  industry: string
  business_description?: string
  services?: string
  pricing?: string
  tone: string
  working_hours?: string
  created_at: string
}

interface OnboardedBusiness {
  id: string
  business_name: string
  owner_name: string
  owner_phone: string
  industry: string
  onboarded_at: string
}

function AdminDashboard() {
  const [user, setUser] = useState<SupabaseUser | null>(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [pending, setPending] = useState<PendingBusiness[]>([])
  const [onboarded, setOnboarded] = useState<OnboardedBusiness[]>([])
  const [searchTerm, setSearchTerm] = useState('')

  // Active Activation Form Modal state
  const [activeBusiness, setActiveBusiness] = useState<PendingBusiness | null>(null)
  const [metaPhoneId, setMetaPhoneId] = useState('')
  const [metaDisplayNum, setMetaDisplayNum] = useState('')
  const [metaToken, setMetaToken] = useState('')
  const [saveInBrowser, setSaveInBrowser] = useState(true)

  // Loading and Error States
  const [dataLoading, setDataLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null)

  // Global defaults config panel
  const [showConfigPanel, setShowConfigPanel] = useState(false)

  // Load lists from localStorage on mount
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

    loadLists()
    
    // Load default admin credentials
    const savedPhoneId = localStorage.getItem('looply_admin_phone_id') || ''
    const savedDisplayNum = localStorage.getItem('looply_admin_display_num') || ''
    const savedToken = localStorage.getItem('looply_admin_token') || ''
    
    setMetaPhoneId(savedPhoneId)
    setMetaDisplayNum(savedDisplayNum)
    setMetaToken(savedToken)

    return () => {
      subscription.unsubscribe()
    }
  }, [])

  const loadLists = async () => {
    try {
      setDataLoading(true)
      
      // Query businesses joined with their settings from Supabase
      const { data: businesses, error: bizError } = await supabase
        .from('businesses')
        .select('*, business_settings(*)')
        .order('created_at', { ascending: false })
        
      if (bizError) throw bizError
      
      const pendingList: PendingBusiness[] = []
      const onboardedList: OnboardedBusiness[] = []
      
      for (const biz of (businesses || [])) {
        const isLive = biz.whatsapp_phone_number_id && biz.meta_access_token
        
        const settings = biz.business_settings?.[0] || {}
        
        if (isLive) {
          onboardedList.push({
            id: biz.id,
            business_name: biz.name || 'Unnamed Business',
            owner_name: biz.owner_name || 'N/A',
            owner_phone: biz.owner_phone || 'N/A',
            industry: biz.industry || 'Other',
            onboarded_at: biz.created_at,
          })
        } else {
          pendingList.push({
            id: biz.id,
            business_name: biz.name || 'Unnamed Business',
            owner_name: biz.owner_name || 'N/A',
            owner_phone: biz.owner_phone || 'N/A',
            industry: biz.industry || 'Other',
            business_description: settings.business_description || '',
            services: settings.services || '',
            pricing: settings.pricing || '',
            tone: settings.tone || 'Friendly, warm, bilingual Urdu/English',
            working_hours: settings.working_hours || '',
            created_at: biz.created_at,
          })
        }
      }
      
      setPending(pendingList)
      setOnboarded(onboardedList)
    } catch (e) {
      console.error('Failed to load businesses from Supabase', e)
    } finally {
      setDataLoading(false)
    }
  }

  // Save the admin global settings
  const handleSaveGlobalConfig = (e: React.FormEvent) => {
    e.preventDefault()
    localStorage.setItem('looply_admin_phone_id', metaPhoneId)
    localStorage.setItem('looply_admin_display_num', metaDisplayNum)
    localStorage.setItem('looply_admin_token', metaToken)
    setShowConfigPanel(false)
    // Show alert or quick toast
    alert('Global credentials saved in browser localStorage!')
  }

  // Trigger white-glove setup API call
  const handleActivate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeBusiness) return

    setSubmitError(null)
    setSubmitSuccess(null)

    if (!metaPhoneId.trim() || !metaToken.trim()) {
      setSubmitError('Meta Phone Number ID and Access Token are required.')
      return
    }

    setSubmitting(true)

    // Save configuration settings in browser if checked
    if (saveInBrowser) {
      localStorage.setItem('looply_admin_phone_id', metaPhoneId)
      localStorage.setItem('looply_admin_display_num', metaDisplayNum)
      localStorage.setItem('looply_admin_token', metaToken)
    }

    try {
      const payload: OnboardPayload = {
        business_name: activeBusiness.business_name,
        owner_name: activeBusiness.owner_name,
        owner_phone: activeBusiness.owner_phone,
        industry: activeBusiness.industry,
        business_description: activeBusiness.business_description,
        services: activeBusiness.services,
        pricing: activeBusiness.pricing,
        tone: activeBusiness.tone,
        working_hours: activeBusiness.working_hours,
        whatsapp_phone_number_id: metaPhoneId,
        whatsapp_display_number: metaDisplayNum || undefined,
        meta_access_token: metaToken,
      }

      const res = await onboardBusiness({ data: payload })

      if (res.success) {
        setSubmitSuccess(`Success! Activated with business_id: ${res.business_id}`)
        
        // Update Meta details in Supabase database
        const { error: updateError } = await supabase
          .from('businesses')
          .update({
            whatsapp_phone_number_id: metaPhoneId,
            whatsapp_display_number: metaDisplayNum || null,
            meta_access_token: metaToken,
          })
          .eq('id', activeBusiness.id)

        if (updateError) {
          console.error('Failed to update business in Supabase:', updateError)
          setSubmitError(`Warning: Webhook triggered successfully, but failed to save credentials in database: ${updateError.message}`)
        }

        // Reload data from database
        await loadLists()
        
        // Close modal after brief delay
        setTimeout(() => {
          setActiveBusiness(null)
          setSubmitSuccess(null)
        }, 2000)

      } else {
        if (res.error === 'Timeout' || res.error === 'NetworkError') {
          // Timeout: backend is taking too long but details were saved. The user wants to see a warning
          setSubmitError("Connection timed out. We saved these credentials but couldn't verify the WhatsApp message was dispatched. Please check WhatsApp.")
        } else if (res.error?.toLowerCase().includes('already connected') || res.error?.toLowerCase().includes('duplicate')) {
          setSubmitError('This WhatsApp number is already connected to Looply.')
        } else {
          setSubmitError(res.error || 'The API endpoint returned an error. Please verify the credentials.')
        }
      }
    } catch (err) {
      console.error('Failed to trigger onboarding API:', err)
      setSubmitError('Network failure. Make sure the server can reach the API endpoint.')
    } finally {
      setSubmitting(false)
    }
  }

  // Delete a pending business record from database
  const handleDeletePending = async (id: string) => {
    if (confirm('Are you sure you want to delete this business record from the database? This will delete both the business and its settings.')) {
      try {
        setDataLoading(true)
        // Delete dependent settings first
        const { error: sError } = await supabase
          .from('business_settings')
          .delete()
          .eq('business_id', id)
        if (sError) throw sError

        // Delete business
        const { error: bError } = await supabase
          .from('businesses')
          .delete()
          .eq('id', id)
        if (bError) throw bError

        await loadLists()
      } catch (err: any) {
        alert(`Failed to delete record: ${err.message}`)
      } finally {
        setDataLoading(false)
      }
    }
  }

  // Clear all database records
  const handleClearAll = async () => {
    if (confirm('CRITICAL: Are you sure you want to wipe all records (pending & onboarded) from the database? This does not delete them from the Looply backend.')) {
      try {
        setDataLoading(true)
        // Delete all settings
        const { error: sError } = await supabase.from('business_settings').delete().neq('id', '00000000-0000-0000-0000-000000000000')
        if (sError) throw sError
        
        // Delete all businesses
        const { error: bError } = await supabase.from('businesses').delete().neq('id', '00000000-0000-0000-0000-000000000000')
        if (bError) throw bError

        await loadLists()
      } catch (err: any) {
        alert(`Failed to wipe database: ${err.message}`)
      } finally {
        setDataLoading(false)
      }
    }
  }

  // Filter listings based on search term
  const filteredPending = pending.filter(
    (b) =>
      b.business_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.owner_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.owner_phone.includes(searchTerm)
  )

  const filteredOnboarded = onboarded.filter(
    (b) =>
      b.business_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.owner_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.owner_phone.includes(searchTerm)
  )

  if (authLoading) {
    return (
      <main className="page-wrap px-4 py-8 sm:py-12 flex items-center justify-center min-h-[50vh]">
        <div className="text-center">
          <RefreshCw className="h-8 w-8 animate-spin text-[var(--lagoon)] mx-auto mb-4" />
          <p className="text-sm text-[var(--sea-ink-soft)] font-medium">Verifying admin session...</p>
        </div>
      </main>
    )
  }

  if (!user) {
    return (
      <main className="page-wrap px-4 py-8 sm:py-12">
        <AdminAuthGate onAuthSuccess={() => {
          supabase.auth.getSession().then(({ data: { session } }) => {
            setUser(session?.user ?? null)
          })
        }} />
      </main>
    )
  }

  return (
    <main className="page-wrap px-4 py-8 sm:py-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <span className="island-kicker">White-glove activation dashboard</span>
          <h1 className="display-title mt-1 text-3xl font-extrabold text-[var(--sea-ink)] sm:text-4xl">
            Looply Admin Portal
          </h1>
          <p className="text-sm text-[var(--sea-ink-soft)]">
            Manage registrations, complete white-glove setup, and configure WhatsApp numbers.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setShowConfigPanel(!showConfigPanel)}
            className="demo-button demo-button-secondary"
          >
            <Settings className="h-4 w-4" /> Global Meta Credentials
          </button>
          
          <Link
            to="/onboard"
            className="demo-button"
          >
            <Plus className="h-4 w-4" /> Register New Business
          </Link>

          <button
            onClick={async () => {
              if (confirm('Are you sure you want to sign out?')) {
                await supabase.auth.signOut()
              }
            }}
            className="demo-button demo-button-secondary border-red-200 hover:bg-red-50 text-red-600 dark:border-red-900/30 dark:hover:bg-red-950/20 dark:text-red-400"
          >
            <LogOut className="h-4 w-4" /> Sign Out
          </button>
        </div>
      </div>

      {/* Global Config Settings Panel */}
      {showConfigPanel && (
        <section className="island-shell mb-8 rounded-2xl p-6 border-[var(--palm)] bg-[rgba(0,205,255,0.04)] rise-in">
          <h2 className="text-lg font-bold text-[var(--sea-ink)] mb-3 flex items-center gap-2">
            <Settings className="h-5 w-5 text-[var(--palm)]" />
            Global Meta Credentials Configuration
          </h2>
          <p className="text-xs text-[var(--sea-ink-soft)] mb-4">
            Setting these credentials saves them in this browser. When executing a white-glove activation, these will pre-fill automatically.
          </p>

          <form onSubmit={handleSaveGlobalConfig} className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="global_phone_id" className="block text-xs font-bold text-[var(--sea-ink)] mb-1">
                WhatsApp Phone Number ID
              </label>
              <input
                type="text"
                id="global_phone_id"
                value={metaPhoneId}
                onChange={(e) => setMetaPhoneId(e.target.value)}
                placeholder="e.g. 1049827318223950"
                className="demo-input py-2 text-xs"
              />
            </div>

            <div>
              <label htmlFor="global_display_num" className="block text-xs font-bold text-[var(--sea-ink)] mb-1">
                WhatsApp Display Number
              </label>
              <input
                type="text"
                id="global_display_num"
                value={metaDisplayNum}
                onChange={(e) => setMetaDisplayNum(e.target.value)}
                placeholder="e.g. 15556319711"
                className="demo-input py-2 text-xs"
              />
            </div>

            <div>
              <label htmlFor="global_token" className="block text-xs font-bold text-[var(--sea-ink)] mb-1">
                Meta Access Token
              </label>
              <input
                type="text"
                id="global_token"
                value={metaToken}
                onChange={(e) => setMetaToken(e.target.value)}
                placeholder="e.g. EAAV..."
                className="demo-input py-2 text-xs"
              />
            </div>

            <div className="sm:col-span-3 flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowConfigPanel(false)}
                className="demo-button demo-button-secondary py-1.5 px-3 text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="demo-button py-1.5 px-4 text-xs"
              >
                Save Default Credentials
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Stats Counter & Search Filter */}
      <div className="grid gap-4 sm:grid-cols-3 mb-6">
        <div className="island-shell rounded-xl p-4 flex items-center justify-between">
          <div>
            <span className="block text-xs font-bold text-[var(--sea-ink-soft)] uppercase tracking-wider">Pending setup</span>
            <span className="text-3xl font-extrabold text-[var(--sea-ink)]">{pending.length}</span>
          </div>
          <Clock className="h-8 w-8 text-amber-600 opacity-60" />
        </div>

        <div className="island-shell rounded-xl p-4 flex items-center justify-between">
          <div>
            <span className="block text-xs font-bold text-[var(--sea-ink-soft)] uppercase tracking-wider">Onboarded</span>
            <span className="text-3xl font-extrabold text-[var(--sea-ink)]">{onboarded.length}</span>
          </div>
          <CheckCircle2 className="h-8 w-8 text-[var(--palm)] opacity-60" />
        </div>

        <div className="island-shell rounded-xl p-4 flex items-center justify-center">
          <div className="relative w-full">
            <Search className="absolute left-3 top-3 h-4 w-4 text-[var(--sea-ink-soft)]" />
            <input
              type="text"
              placeholder="Search by business, owner or phone..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="demo-input !pl-9 text-xs"
            />
          </div>
        </div>
      </div>

      {/* Dual Panel Layout */}
      <div className="grid gap-8 lg:grid-cols-12">
        
        {/* Left Side: Pending Activations */}
        <section className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--line)] pb-2">
            <h2 className="text-lg font-extrabold text-[var(--sea-ink)] flex items-center gap-2">
              <Clock className="h-5 w-5 text-amber-600" />
              Pending White-Glove Activations ({filteredPending.length})
            </h2>
            <button
              onClick={loadLists}
              disabled={dataLoading}
              title="Refresh lists"
              className="text-[var(--sea-ink-soft)] hover:text-[var(--sea-ink)] bg-transparent border-0 cursor-pointer p-1 disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${dataLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>

          {filteredPending.length === 0 ? (
            <div className="island-shell rounded-2xl p-8 text-center text-sm text-[var(--sea-ink-soft)] bg-[rgba(255,255,255,0.2)]">
              <p className="font-bold text-[var(--sea-ink)]">No pending activations found</p>
              <p className="mt-1 text-xs">Public registrations requiring WhatsApp provisioning will appear here.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredPending.map((biz) => (
                <div key={biz.id} className="island-shell rounded-xl p-5 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 transition hover:border-[rgba(50,143,151,0.28)]">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-base text-[var(--sea-ink)]">{biz.business_name}</h3>
                      <span className="demo-pill py-0.5 px-2 text-[10px]">{biz.industry}</span>
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[var(--sea-ink-soft)]">
                      <span className="flex items-center gap-1"><User className="h-3.5 w-3.5" /> {biz.owner_name}</span>
                      <span className="flex items-center gap-1"><Phone className="h-3.5 w-3.5" /> {biz.owner_phone}</span>
                    </div>
                    {biz.business_description && (
                      <p className="text-xs text-[var(--sea-ink-soft)] italic line-clamp-1 mt-1">
                        "{biz.business_description}"
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 w-full md:w-auto justify-end pt-3 md:pt-0 border-t md:border-t-0 border-[var(--line)]">
                    <button
                      onClick={() => handleDeletePending(biz.id)}
                      title="Remove record"
                      className="demo-button demo-button-secondary demo-button-danger p-2 border-0 bg-transparent text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => setActiveBusiness(biz)}
                      className="demo-button py-2 px-3 text-xs w-full md:w-auto"
                    >
                      Provision & Activate <ChevronRight className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Right Side: Onboarded / Activated Businesses */}
        <section className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--line)] pb-2">
            <h2 className="text-lg font-extrabold text-[var(--sea-ink)] flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-[var(--palm)]" />
              Activated Businesses ({filteredOnboarded.length})
            </h2>
            {onboarded.length > 0 && (
              <button
                onClick={handleClearAll}
                className="text-xs text-red-700 hover:text-red-900 bg-transparent border-0 cursor-pointer p-0 font-bold"
              >
                Clear Records
              </button>
            )}
          </div>

          {filteredOnboarded.length === 0 ? (
            <div className="island-shell rounded-2xl p-8 text-center text-sm text-[var(--sea-ink-soft)] bg-[rgba(255,255,255,0.2)]">
              <p className="font-bold text-[var(--sea-ink)]">No activated businesses yet</p>
              <p className="mt-1 text-xs">Successfully provisioned accounts will be archived here.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredOnboarded.map((biz) => (
                <div key={biz.id} className="island-shell rounded-xl p-4 bg-[var(--foam)] border-[rgba(0,205,255,0.2)]">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-bold text-sm text-[var(--sea-ink)]">{biz.business_name}</h3>
                      <p className="text-[10px] text-[var(--sea-ink-soft)] mt-0.5">
                        Activated: {new Date(biz.onboarded_at).toLocaleDateString()} at {new Date(biz.onboarded_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[9px] font-bold text-emerald-800 border border-emerald-200">
                      <Check className="h-3 w-3" /> Live
                    </span>
                  </div>

                  <div className="mt-3 pt-3 border-t border-[rgba(15,43,72,0.06)] grid grid-cols-2 gap-2 text-xs text-[var(--sea-ink-soft)]">
                    <div>
                      <span className="block text-[8px] font-bold uppercase text-[var(--sea-ink-soft)]">Owner</span>
                      {biz.owner_name}
                    </div>
                    <div>
                      <span className="block text-[8px] font-bold uppercase text-[var(--sea-ink-soft)]">WhatsApp</span>
                      {biz.owner_phone}
                    </div>
                    <div className="col-span-2">
                      <span className="block text-[8px] font-bold uppercase text-[var(--sea-ink-soft)]">Business ID</span>
                      <code className="text-[10px] select-all font-mono text-[var(--sea-ink)] bg-[var(--chip-bg)] px-1 rounded block truncate mt-0.5 border border-[var(--line)]">
                        {biz.id}
                      </code>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Activation Provisioning Drawer/Modal */}
      {activeBusiness && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="island-shell w-full max-w-lg rounded-2xl p-6 sm:p-8 bg-white relative animate-in fade-in zoom-in-95 duration-200">
            <h2 className="text-xl font-extrabold text-[var(--sea-ink)] mb-1 flex items-center gap-2">
              <Shield className="h-5 w-5 text-[var(--palm)]" />
              White-Glove WhatsApp Setup
            </h2>
            <p className="text-xs text-[var(--sea-ink-soft)] mb-5">
              Confirm details and enter Meta credentials to trigger onboarding webhook for:
              <strong className="block text-sm text-[var(--sea-ink)] mt-1 font-bold">{activeBusiness.business_name} ({activeBusiness.owner_name})</strong>
            </p>

            {submitError && (
              <div className="demo-alert demo-alert-danger mb-4 flex items-start gap-2 text-xs py-2.5">
                <AlertCircle className="h-4 w-4 text-red-600 flex-shrink-0 mt-0.5" />
                <span className="text-red-900 font-medium">{submitError}</span>
              </div>
            )}

            {submitSuccess && (
              <div className="demo-alert mb-4 flex items-start gap-2 text-xs py-2.5 border-emerald-300 bg-emerald-50 text-emerald-800">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                <span className="font-semibold">{submitSuccess}</span>
              </div>
            )}

            <form onSubmit={handleActivate} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2 bg-[var(--foam)] rounded-xl p-3 border border-[var(--line)] text-xs text-[var(--sea-ink-soft)] mb-4">
                <div>
                  <strong>Phone:</strong> {activeBusiness.owner_phone}
                </div>
                <div>
                  <strong>Industry:</strong> {activeBusiness.industry}
                </div>
                <div>
                  <strong>Tone:</strong> {activeBusiness.tone === 'Friendly, warm, bilingual Urdu/English' ? 'Urdu/English' : activeBusiness.tone}
                </div>
                <div>
                  <strong>Hours:</strong> {activeBusiness.working_hours || 'N/A'}
                </div>
              </div>

              <div>
                <label htmlFor="modal_phone_id" className="block text-xs font-bold text-[var(--sea-ink)] mb-1">
                  WhatsApp Phone Number ID <span className="text-red-500 font-bold">*</span>
                </label>
                <input
                  type="text"
                  id="modal_phone_id"
                  value={metaPhoneId}
                  onChange={(e) => setMetaPhoneId(e.target.value)}
                  placeholder="e.g. 1049827318223950"
                  className="demo-input py-2 text-xs"
                  required
                />
              </div>

              <div>
                <label htmlFor="modal_display_num" className="block text-xs font-bold text-[var(--sea-ink)] mb-1">
                  WhatsApp Display Number (Readable)
                </label>
                <input
                  type="text"
                  id="modal_display_num"
                  value={metaDisplayNum}
                  onChange={(e) => setMetaDisplayNum(e.target.value)}
                  placeholder="e.g. 15556319711"
                  className="demo-input py-2 text-xs"
                />
              </div>

              <div>
                <label htmlFor="modal_token" className="block text-xs font-bold text-[var(--sea-ink)] mb-1">
                  Meta Access Token <span className="text-red-500 font-bold">*</span>
                </label>
                <input
                  type="text"
                  id="modal_token"
                  value={metaToken}
                  onChange={(e) => setMetaToken(e.target.value)}
                  placeholder="e.g. EAAV..."
                  className="demo-input py-2 text-xs"
                  required
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="modal_save_admin"
                  checked={saveInBrowser}
                  onChange={(e) => setSaveInBrowser(e.target.checked)}
                  className="h-4 w-4 rounded border-[var(--line)] text-[var(--palm)] focus:ring-[var(--lagoon)]"
                />
                <label htmlFor="modal_save_admin" className="text-xs font-semibold text-[var(--sea-ink-soft)] cursor-pointer">
                  Remember credentials in this browser
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-[var(--line)] mt-5">
                <button
                  type="button"
                  onClick={() => setActiveBusiness(null)}
                  disabled={submitting}
                  className="demo-button demo-button-secondary"
                >
                  Cancel
                </button>
                
                <button
                  type="submit"
                  disabled={submitting}
                  className="demo-button"
                >
                  {submitting ? (
                    <>
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                      Activating...
                    </>
                  ) : (
                    <>
                      Activate WhatsApp
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  )
}
