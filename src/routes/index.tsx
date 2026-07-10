import { createFileRoute, Link } from '@tanstack/react-router'
import {
  Sparkles,
  ArrowRight,
  Shield,
  MessageSquare,
  Zap,
  CheckCircle,
  HelpCircle,
  Smartphone,
  DollarSign
} from 'lucide-react'

export const Route = createFileRoute('/')({ component: Home })

function Home() {
  return (
    <main className="page-wrap px-4 pb-12 pt-8 sm:pt-14">
      {/* Hero / Checkout Success Banner */}
      <section className="island-shell rise-in relative overflow-hidden rounded-[2rem] px-6 py-10 sm:px-10 sm:py-14 mb-8">
        {/* Glow gradients */}
        <div className="pointer-events-none absolute -left-20 -top-24 h-56 w-56 rounded-full bg-[radial-gradient(circle,rgba(0,145,255,0.32),transparent_66%)]" />
        <div className="pointer-events-none absolute -bottom-20 -right-20 h-56 w-56 rounded-full bg-[radial-gradient(circle,rgba(0,205,255,0.18),transparent_66%)]" />

        <div className="relative z-10">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[rgba(0,205,255,0.1)] px-3 py-1 text-xs font-bold text-[var(--palm)] border border-[rgba(0,205,255,0.14)] mb-4">
            <CheckCircle className="h-3.5 w-3.5" /> Checkout Successful!
          </div>

          <p className="island-kicker mb-2">Welcome to Looply</p>
          
          <h1 className="display-title mb-4 max-w-3xl text-4xl leading-[1.02] font-bold tracking-tight text-[var(--sea-ink)] sm:text-6xl">
            Let's activate your WhatsApp assistant.
          </h1>
          
          <p className="mb-8 max-w-2xl text-base text-[var(--sea-ink-soft)] sm:text-lg">
            Thank you for choosing Looply. To connect your WhatsApp business account and configure your personalized AI agent, please complete the onboarding form below.
          </p>

          <div className="flex flex-wrap gap-4">
            <Link
              to="/onboard"
              className="demo-button shadow-lg shadow-[rgba(15,37,59,0.15)] hover:shadow-xl transition"
            >
              Start Onboarding Form <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/admin"
              className="demo-button demo-button-secondary"
            >
              <Shield className="h-4 w-4" /> Go to Admin Portal
            </Link>
          </div>
        </div>
      </section>

      {/* Feature grid */}
      <section className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 mb-8">
        {[
          {
            icon: <Smartphone className="h-6 w-6 text-[var(--palm)]" />,
            title: 'WhatsApp Native',
            desc: 'Your business details are provisioned and instantly connected. View reports and manage hot leads without leaving WhatsApp.',
          },
          {
            icon: <Sparkles className="h-6 w-6 text-[var(--palm)]" />,
            title: 'Custom AI Assistant',
            desc: 'Our AI is trained specifically on your services and prices, guaranteeing accurate quotes and zero invented prices.',
          },
          {
            icon: <Shield className="h-6 w-6 text-[var(--palm)]" />,
            title: 'White-Glove Service',
            desc: 'For the pilot, Looply\'s team will handle Meta authentication and phone provisioning for you in the background.',
          },
        ].map((feat, index) => (
          <article
            key={feat.title}
            className="island-shell feature-card rise-in rounded-2xl p-6"
            style={{ animationDelay: `${index * 90 + 80}ms` }}
          >
            <div className="mb-4 inline-flex items-center justify-center rounded-xl bg-[var(--foam)] p-3 border border-[var(--line)]">
              {feat.icon}
            </div>
            <h2 className="mb-2 text-lg font-bold text-[var(--sea-ink)]">
              {feat.title}
            </h2>
            <p className="m-0 text-sm leading-relaxed text-[var(--sea-ink-soft)]">
              {feat.desc}
            </p>
          </article>
        ))}
      </section>

      {/* Simulated Billing/Plan summary card */}
      <section className="island-shell rounded-2xl p-6 sm:p-8 mb-8 relative">
        <h2 className="text-xl font-bold text-[var(--sea-ink)] mb-4">Your Subscription Plan</h2>
        
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-[var(--foam)] border border-[var(--line)] rounded-xl p-4 text-sm">
          <div className="flex items-center gap-3">
            <div className="bg-[var(--chip-bg)] rounded-lg p-2.5 border border-[var(--chip-line)] font-bold text-[var(--sea-ink)] flex items-center">
              <DollarSign className="h-5 w-5 text-[var(--palm)]" />
            </div>
            <div>
              <p className="font-bold text-[var(--sea-ink)] m-0">Looply Professional Plan</p>
              <p className="text-xs text-[var(--sea-ink-soft)] m-0">Renews automatically on August 8, 2026</p>
            </div>
          </div>
          <div className="text-right">
            <span className="font-extrabold text-[var(--sea-ink)] text-lg">$49</span>
            <span className="text-xs text-[var(--sea-ink-soft)] font-medium"> / month</span>
          </div>
        </div>

        <div className="mt-5 text-xs text-[var(--sea-ink-soft)] flex items-start gap-1.5">
          <HelpCircle className="h-4 w-4 text-[var(--palm)] flex-shrink-0 mt-0.5" />
          <span>
            Need to change your billing plan? Once your WhatsApp integration is active, you can manage billing directly from your WhatsApp conversation settings using buttons.
          </span>
        </div>
      </section>

      {/* Quick steps for setup */}
      <section className="island-shell rounded-2xl p-6">
        <p className="island-kicker mb-2">How Setup Works</p>
        <ol className="m-0 list-decimal space-y-3 pl-5 text-sm text-[var(--sea-ink-soft)]">
          <li>
            <strong>Provide business details:</strong> Enter your basic shop information and services list.
          </li>
          <li>
            <strong>Set prices & voice tone:</strong> Tell our AI about your prices and how it should speak to clients.
          </li>
          <li>
            <strong>Looply's team activates:</strong> We will configure the Meta Phone ID and API access token.
          </li>
          <li>
            <strong>Receive message:</strong> Check your phone! You will instantly get a WhatsApp text with options to see hot leads.
          </li>
        </ol>
      </section>
    </main>
  )
}
