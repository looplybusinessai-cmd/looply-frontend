import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { ArrowRight, Check } from 'lucide-react'

export default function Hero() {
  const [mode, setMode] = useState<'button' | 'form'>('button')
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [email, setEmail] = useState('')
  const [placeholder, setPlaceholder] = useState('')

  useEffect(() => {
    if (mode === 'button') {
      setPlaceholder('')
      setIsSubmitted(false)
      setEmail('')
      return
    }

    const targetText = isSubmitted
      ? 'You Will Receive Notifications By Email'
      : 'Enter Your Email Here For Early Access'

    setPlaceholder('')
    let currentIndex = 0

    const interval = setInterval(() => {
      if (currentIndex < targetText.length) {
        currentIndex++
        setPlaceholder(targetText.slice(0, currentIndex))
      } else {
        clearInterval(interval)
      }
    }, 60)

    return () => clearInterval(interval)
  }, [mode, isSubmitted])

  useEffect(() => {
    if (isSubmitted) {
      const timeout = setTimeout(() => {
        setMode('button')
      }, 4000)
      return () => clearTimeout(timeout)
    }
  }, [isSubmitted])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!email) return
    setIsSubmitted(true)
  }

  return (
    <section className="relative flex-1 flex flex-col items-center justify-center px-6">
      <div className="relative z-10 text-center max-w-5xl mx-auto flex flex-col items-center justify-center w-full gap-12">
        <div>
          {/* Tagline */}
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-white/80 text-[10px] md:text-[11px] font-medium tracking-[0.2em] uppercase mb-4"
          >
            BUILD A WHATSAPP AI ASSISTANT IN MINUTES
          </motion.p>

          {/* Heading */}
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
            style={{ fontFamily: "'Instrument Serif', serif" }}
            className="text-4xl md:text-[64px] font-medium tracking-[-0.01em] leading-[1.1] mb-6 bg-gradient-to-b from-white via-white/95 to-white/70 bg-clip-text text-transparent max-w-4xl"
          >
            A new way to think and create <br className="hidden md:block" /> with WhatsApp assistants
          </motion.h1>
        </div>

        {/* CTA area */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="min-h-[50px] mt-2 flex justify-center items-center w-full"
        >
          <AnimatePresence mode="wait">
            {mode === 'button' ? (
              <motion.button
                key="button"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.2 }}
                onClick={() => setMode('form')}
                className="px-10 py-3 text-[14px] font-medium border border-white/10 rounded-full hover:border-white/30 hover:bg-white/[0.02] transition-all duration-300 text-white/90 backdrop-blur-sm cursor-pointer"
              >
                Get early access
              </motion.button>
            ) : (
              <motion.form
                key="form"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.2 }}
                onSubmit={handleSubmit}
                className="flex items-center gap-2 pl-5 pr-1.5 py-1.5 text-[14px] font-medium border border-white/20 rounded-full bg-white/[0.02] backdrop-blur-sm w-full max-w-[320px] focus-within:border-white/40 transition-colors duration-300"
              >
                <input
                  type="email"
                  required
                  autoFocus
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={placeholder}
                  disabled={isSubmitted}
                  className="bg-transparent text-white placeholder-white/45 outline-none border-none flex-1 w-full min-w-0"
                />
                <button
                  type="submit"
                  disabled={isSubmitted}
                  className="flex items-center justify-center p-2 rounded-full hover:bg-white/10 text-white transition-colors duration-200 cursor-pointer disabled:cursor-default"
                >
                  {isSubmitted ? (
                    <Check className="w-4 h-4 text-green-400" />
                  ) : (
                    <ArrowRight className="w-4 h-4" />
                  )}
                </button>
              </motion.form>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Play Video Demo */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
        >
          <a
            href="#video-demo"
            className="text-white/80 hover:text-white/40 transition-colors duration-300 text-[13px] font-medium tracking-wide no-underline cursor-pointer"
          >
            Play Video Demo
          </a>
        </motion.div>
      </div>
    </section>
  )
}
