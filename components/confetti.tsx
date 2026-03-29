'use client'

import { useEffect, useRef } from 'react'

interface ConfettiProps {
  active: boolean
  onComplete?: () => void
}

const COLORS = [
  '#ff6b6b', '#ffd93d', '#6bcb77', '#4d96ff',
  '#ff9ff3', '#feca57', '#48dbfb', '#ff6348',
  '#7bed9f', '#a29bfe', '#fd79a8', '#fdcb6e',
]

const PARTICLE_COUNT = 50
const DURATION = 2500

export function Confetti({ active, onComplete }: ConfettiProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const hasTriggered = useRef(false)

  useEffect(() => {
    if (!active || hasTriggered.current) return
    hasTriggered.current = true

    const container = containerRef.current
    if (!container) return

    // Create particles
    const particles: HTMLDivElement[] = []

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const particle = document.createElement('div')
      const color = COLORS[Math.floor(Math.random() * COLORS.length)]
      const size = Math.random() * 8 + 4
      const isCircle = Math.random() > 0.5

      // Random starting position near center-top
      const startX = 50 + (Math.random() - 0.5) * 30
      const startY = 20 + Math.random() * 10

      // Random trajectory
      const endX = startX + (Math.random() - 0.5) * 120
      const endY = startY + 60 + Math.random() * 40
      const rotation = Math.random() * 720 - 360
      const delay = Math.random() * 300

      particle.style.cssText = `
        position: absolute;
        width: ${size}px;
        height: ${isCircle ? size : size * 0.6}px;
        background: ${color};
        border-radius: ${isCircle ? '50%' : '2px'};
        left: ${startX}%;
        top: ${startY}%;
        opacity: 1;
        pointer-events: none;
        z-index: 9999;
        animation: confetti-fall ${DURATION - delay}ms cubic-bezier(0.25, 0.46, 0.45, 0.94) ${delay}ms forwards;
        --end-x: ${endX - startX}%;
        --end-y: ${endY - startY}%;
        --rotation: ${rotation}deg;
      `

      container.appendChild(particle)
      particles.push(particle)
    }

    // Cleanup
    const timer = setTimeout(() => {
      particles.forEach((p) => p.remove())
      hasTriggered.current = false
      onComplete?.()
    }, DURATION + 400)

    return () => {
      clearTimeout(timer)
      particles.forEach((p) => p.remove())
      hasTriggered.current = false
    }
  }, [active, onComplete])

  if (!active) return null

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 pointer-events-none overflow-hidden"
      style={{ zIndex: 9999 }}
      aria-hidden="true"
    />
  )
}
