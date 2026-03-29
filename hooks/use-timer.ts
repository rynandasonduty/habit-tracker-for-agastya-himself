'use client'

import { useState, useEffect, useRef, useCallback } from 'react'

// Base64 encoded alarm beep sound
const ALARM_SOUND_URL = 'data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2teleACp0NF+HgC94+e7exMDT7TisnwCZPP08JV6APDw4reQcQD39f7twJ9uEQCA/f/6wKt7AABf4PTU0qiKAICg2fTqoqOKeACIrN70tZiKcACAqOH4qJaRcHAAjLfu/6KZioBwAIy6//+fmI2AgICIwP//n5mNgICAgIDA//+fmY2AgICAgID//5+ZjYCAgICAgP//n5mNgICAgICA//+fmY2AgICAgICYmJiYmJiYmJiYmJiYmJiYgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA=='

const TIMER_STORAGE_KEY = 'daily-tracker-active-timers'

interface ActiveTimer {
  taskId: string
  targetEndTime: number // timestamp when timer should complete
  totalDuration: number
}

function getActiveTimers(): Record<string, ActiveTimer> {
  if (typeof window === 'undefined') return {}
  try {
    const stored = localStorage.getItem(TIMER_STORAGE_KEY)
    return stored ? JSON.parse(stored) : {}
  } catch {
    return {}
  }
}

function setActiveTimer(timer: ActiveTimer) {
  if (typeof window === 'undefined') return
  const timers = getActiveTimers()
  timers[timer.taskId] = timer
  localStorage.setItem(TIMER_STORAGE_KEY, JSON.stringify(timers))
}

export function removeActiveTimer(taskId: string) {
  if (typeof window === 'undefined') return
  const timers = getActiveTimers()
  delete timers[taskId]
  localStorage.setItem(TIMER_STORAGE_KEY, JSON.stringify(timers))
}

function getActiveTimer(taskId: string): ActiveTimer | null {
  const timers = getActiveTimers()
  return timers[taskId] || null
}

interface UseTimerOptions {
  taskId: string
  totalDuration: number // in seconds
  initialRemaining?: number
  onComplete: () => void
}

export function useTimer({
  taskId,
  totalDuration,
  initialRemaining,
  onComplete,
}: UseTimerOptions) {
  // Initialize with default state - recovery happens in useEffect
  const [remaining, setRemaining] = useState(initialRemaining ?? totalDuration)
  const [isRunning, setIsRunning] = useState(false)
  const [isPaused, setIsPaused] = useState(false)
  const [isInitialized, setIsInitialized] = useState(false)
  
  const intervalRef = useRef<NodeJS.Timeout | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const hasCompletedRef = useRef(false)
  const targetEndTimeRef = useRef<number | null>(null)
  const prevTotalDurationRef = useRef(totalDuration)

  // Detect when totalDuration changes (task was edited) - reset timer state
  useEffect(() => {
    if (prevTotalDurationRef.current !== totalDuration && isInitialized) {
      // Duration changed - reset everything
      removeActiveTimer(taskId)
      targetEndTimeRef.current = null
      setRemaining(totalDuration)
      setIsRunning(false)
      setIsPaused(false)
      hasCompletedRef.current = false
    }
    prevTotalDurationRef.current = totalDuration
  }, [totalDuration, taskId, isInitialized])

  // Initialize audio element
  useEffect(() => {
    if (typeof window !== 'undefined') {
      audioRef.current = new Audio(ALARM_SOUND_URL)
      audioRef.current.loop = true
    }
    return () => {
      if (audioRef.current) {
        audioRef.current.pause()
        audioRef.current = null
      }
    }
  }, [])

  // Recover timer state on mount (deferred to avoid setState during render)
  useEffect(() => {
    if (isInitialized) return
    
    const activeTimer = getActiveTimer(taskId)
    if (activeTimer) {
      const now = Date.now()
      const recoveredRemaining = Math.max(0, Math.ceil((activeTimer.targetEndTime - now) / 1000))
      setRemaining(recoveredRemaining)
      targetEndTimeRef.current = activeTimer.targetEndTime
      
      if (recoveredRemaining > 0) {
        setIsRunning(true)
        setIsPaused(false)
      }
    }
    setIsInitialized(true)
  }, [taskId, isInitialized])

  // Recover timer state on visibility change (when user returns to app)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        const activeTimer = getActiveTimer(taskId)
        if (activeTimer && !hasCompletedRef.current) {
          const now = Date.now()
          const newRemaining = Math.max(0, Math.ceil((activeTimer.targetEndTime - now) / 1000))
          setRemaining(newRemaining)
          targetEndTimeRef.current = activeTimer.targetEndTime
          
          if (newRemaining > 0) {
            setIsRunning(true)
            setIsPaused(false)
          }
        }
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange)
  }, [taskId])

  const playAlarm = useCallback(() => {
    // Play sound
    if (audioRef.current) {
      audioRef.current.currentTime = 0
      audioRef.current.play().catch(() => {
        // Autoplay may be blocked
      })
      // Stop after 5 seconds
      setTimeout(() => {
        if (audioRef.current) {
          audioRef.current.pause()
          audioRef.current.currentTime = 0
        }
      }, 5000)
    }

    // Vibrate
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate([1000, 500, 1000, 500, 1000])
    }
  }, [])

  const showNotification = useCallback((taskTitle: string) => {
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      new Notification('Timer Complete!', {
        body: `Task "${taskTitle}" Completed! Great job.`,
        icon: '/icons/icon-192x192.png',
        tag: `timer-${taskId}`,
        requireInteraction: true,
      })
    }
  }, [taskId])

  const handleComplete = useCallback((taskTitle: string) => {
    if (hasCompletedRef.current) return
    hasCompletedRef.current = true
    
    removeActiveTimer(taskId)
    playAlarm()
    showNotification(taskTitle)
    onComplete()
    
    // Reset state
    setIsRunning(false)
    setIsPaused(false)
    setRemaining(0)
    targetEndTimeRef.current = null
  }, [taskId, playAlarm, showNotification, onComplete])

  const start = useCallback(() => {
    const startRemaining = remaining > 0 ? remaining : totalDuration
    const targetEndTime = Date.now() + startRemaining * 1000
    
    targetEndTimeRef.current = targetEndTime
    setActiveTimer({ taskId, targetEndTime, totalDuration })
    
    hasCompletedRef.current = false
    setRemaining(startRemaining)
    setIsRunning(true)
    setIsPaused(false)
  }, [remaining, totalDuration, taskId])

  const pause = useCallback(() => {
    removeActiveTimer(taskId)
    targetEndTimeRef.current = null
    setIsPaused(true)
    setIsRunning(false)
  }, [taskId])

  const resume = useCallback(() => {
    const targetEndTime = Date.now() + remaining * 1000
    targetEndTimeRef.current = targetEndTime
    setActiveTimer({ taskId, targetEndTime, totalDuration })
    
    setIsPaused(false)
    setIsRunning(true)
  }, [remaining, taskId, totalDuration])

  const reset = useCallback(() => {
    removeActiveTimer(taskId)
    targetEndTimeRef.current = null
    setRemaining(totalDuration)
    setIsRunning(false)
    setIsPaused(false)
    hasCompletedRef.current = false
  }, [taskId, totalDuration])

  // Timer interval effect - uses timestamp comparison for accuracy
  useEffect(() => {
    if (!isInitialized) return
    
    if (isRunning && !isPaused && targetEndTimeRef.current) {
      intervalRef.current = setInterval(() => {
        const now = Date.now()
        const newRemaining = Math.max(0, Math.ceil((targetEndTimeRef.current! - now) / 1000))
        setRemaining(newRemaining)
      }, 1000)
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    }
  }, [isRunning, isPaused, isInitialized])

  return {
    remaining,
    isRunning,
    isPaused,
    isCompleted: remaining <= 0,
    start,
    pause,
    resume,
    reset,
    handleComplete,
    setRemaining,
  }
}

export function formatTime(seconds: number): string {
  const mins = Math.floor(Math.abs(seconds) / 60)
  const secs = Math.abs(seconds) % 60
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
}
