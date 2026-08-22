import { createFileRoute } from '@tanstack/react-router'
import { useEffect } from 'react'
import BackgroundVideo from '../components/BackgroundVideo'
import Navbar from '../components/Navbar'
import Hero from '../components/Hero'

export const Route = createFileRoute('/')({ component: Home })

function Home() {
  useEffect(() => {
    document.body.classList.add('home-page')
    return () => {
      document.body.classList.remove('home-page')
    }
  }, [])

  return (
    <main className="relative bg-black h-screen w-screen flex flex-col overflow-hidden selection:bg-white selection:text-black shrink-0">
      <BackgroundVideo />
      <Navbar />
      <Hero />
    </main>
  )
}
