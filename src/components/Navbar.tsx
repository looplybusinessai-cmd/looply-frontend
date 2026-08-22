import React, { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { Globe, Menu, X } from 'lucide-react'
import { motion, AnimatePresence } from 'motion/react'

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false)

  const navLinks = [
    { to: '/', label: 'Home' },
    { to: '/onboard', label: 'Onboard Form' },
    { to: '/admin', label: 'Admin Portal' },
    { to: '/about', label: 'About' },
  ]

  return (
    <motion.nav
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className="relative z-20 px-6 py-6 w-full"
    >
      <div className="liquid-glass rounded-[24px] md:rounded-full px-6 py-3 flex flex-col md:flex-row md:items-center justify-between max-w-5xl mx-auto transition-all duration-300">
        
        <div className="flex items-center justify-between w-full md:w-auto">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 no-underline">
            <Globe className="w-6 h-6 text-white" />
            <span className="text-white font-semibold text-lg">Looply</span>
          </Link>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="md:hidden text-white/80 hover:text-white p-1 cursor-pointer focus:outline-none"
          >
            {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Center Links - Desktop */}
        <div className="hidden md:flex items-center gap-8 text-white/80 text-sm font-medium">
          {navLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              activeProps={{ className: 'text-white font-semibold' }}
              className="hover:text-white transition-colors duration-300 no-underline"
            >
              {link.label}
            </Link>
          ))}
        </div>

        {/* Right buttons - Desktop */}
        <div className="hidden md:flex items-center gap-4">
          <Link
            to="/onboard"
            className="text-white hover:text-white/80 transition-colors text-sm font-medium cursor-pointer no-underline"
          >
            Sign Up
          </Link>
          <Link
            to="/admin"
            className="liquid-glass rounded-full px-6 py-2 text-sm font-medium text-white hover:opacity-90 transition-opacity cursor-pointer no-underline"
          >
            Login
          </Link>
        </div>

        {/* Mobile Dropdown Menu */}
        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="md:hidden overflow-hidden flex flex-col gap-4 mt-4 pb-2 w-full border-t border-white/10 pt-4"
            >
              {navLinks.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  onClick={() => setIsOpen(false)}
                  activeProps={{ className: 'text-white font-semibold' }}
                  className="text-white/80 hover:text-white text-sm font-medium no-underline py-1"
                >
                  {link.label}
                </Link>
              ))}
              <div className="flex flex-col gap-3 mt-2 border-t border-white/5 pt-3">
                <Link
                  to="/onboard"
                  onClick={() => setIsOpen(false)}
                  className="text-white/85 hover:text-white text-sm font-medium no-underline py-1"
                >
                  Sign Up
                </Link>
                <Link
                  to="/admin"
                  onClick={() => setIsOpen(false)}
                  className="liquid-glass rounded-full py-2 text-center text-sm font-medium text-white hover:opacity-90 transition-opacity cursor-pointer no-underline"
                >
                  Login
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

      </div>
    </motion.nav>
  )
}
