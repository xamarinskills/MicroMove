import React, { useRef, useEffect } from 'react'
import { useReducedMotion } from 'framer-motion'

export default function BentoAmbientParticles() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const shouldReduceMotion = useReducedMotion()

  useEffect(() => {
    if (shouldReduceMotion) return

    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let animationId: number
    let width = (canvas.width = canvas.offsetWidth)
    let height = (canvas.height = canvas.offsetHeight)

    // Generate 35 small drifting particles
    const particleCount = 35
    interface Particle {
      x: number
      y: number
      vx: number
      vy: number
      r: number
      baseVx: number
      baseVy: number
    }

    const particles: Particle[] = []
    for (let i = 0; i < particleCount; i++) {
      const vx = (Math.random() - 0.5) * 0.2
      const vy = 0.1 + Math.random() * 0.3
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx,
        vy,
        baseVx: vx,
        baseVy: vy,
        r: 1.5 + Math.random() * 1.5
      })
    }

    // Track mouse position
    let mx = -1000
    let my = -1000

    const handleMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect()
      mx = e.clientX - rect.left
      my = e.clientY - rect.top
    }

    const handleMouseLeave = () => {
      mx = -1000
      my = -1000
    }

    const parent = canvas.parentElement
    if (parent) {
      parent.addEventListener('mousemove', handleMouseMove)
      parent.addEventListener('mouseleave', handleMouseLeave)
    }

    // Resize observer
    const handleResize = () => {
      if (!canvas) return
      width = canvas.width = canvas.offsetWidth
      height = canvas.height = canvas.offsetHeight
    }
    window.addEventListener('resize', handleResize)

    // Animation Loop
    const draw = () => {
      ctx.clearRect(0, 0, width, height)
      ctx.fillStyle = 'rgba(200, 240, 77, 0.08)'

      particles.forEach((p) => {
        // Drift slowly
        p.y -= p.vy
        p.x += p.vx

        // Repel from cursor
        const dx = p.x - mx
        const dy = p.y - my
        const dist = Math.sqrt(dx * dx + dy * dy)
        const repelRadius = 150

        if (dist < repelRadius) {
          const force = (repelRadius - dist) / repelRadius
          const angle = Math.atan2(dy, dx)
          // Add temporary drift offset
          p.x += Math.cos(angle) * force * 1.5
          p.y += Math.sin(angle) * force * 1.5
        } else {
          // Gently return velocity back to baseline
          p.vx += (p.baseVx - p.vx) * 0.05
          p.vy += (p.baseVy - p.vy) * 0.05
        }

        // Boundary wrap-around
        if (p.y < -10) {
          p.y = height + 10
          p.x = Math.random() * width
        }
        if (p.x < -10) p.x = width + 10
        if (p.x > width + 10) p.x = -10

        // Draw particle
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
        ctx.fill()
      })

      animationId = requestAnimationFrame(draw)
    }

    draw()

    return () => {
      cancelAnimationFrame(animationId)
      window.removeEventListener('resize', handleResize)
      if (parent) {
        parent.removeEventListener('mousemove', handleMouseMove)
        parent.removeEventListener('mouseleave', handleMouseLeave)
      }
    }
  }, [shouldReduceMotion])

  if (shouldReduceMotion) return null

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 0
      }}
    />
  )
}
