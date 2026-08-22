import { useEffect, useRef } from 'react'
import Hls from 'hls.js'

export default function BackgroundVideo() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const videoUrl = 'https://stream.mux.com/kimF2ha9zLrX64H00UgLGPflCzNtl1T0215MlAmeOztv8.m3u8'

  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    let hls: Hls | null = null

    if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = videoUrl
    } else if (Hls.isSupported()) {
      hls = new Hls()
      hls.loadSource(videoUrl)
      hls.attachMedia(video)
    }

    return () => {
      if (hls) {
        hls.destroy()
      }
    }
  }, [])

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
      <video
        ref={videoRef}
        autoPlay
        muted
        loop
        playsInline
        className="w-full h-full object-cover opacity-100"
      />
    </div>
  )
}
