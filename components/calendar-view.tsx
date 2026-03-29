'use client'

import { useState, useMemo, useEffect } from 'react'
import { ChevronLeft, ChevronRight, Download } from 'lucide-react'
import { cn } from '@/lib/utils'
import { usePWA } from '@/hooks/use-pwa'

interface CalendarViewProps {
  onSelectDate: (date: string) => void
  hasDataForDate: (date: string) => boolean
  getDateStats: (date: string) => { total: number; completed: number } | null
  getCompletionPercentage: (date: string) => number | null
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
]

function formatDate(date: Date): string {
  return date.toISOString().split('T')[0]
}

function getMonthData(year: number, month: number) {
  const firstDay = new Date(year, month, 1)
  const lastDay = new Date(year, month + 1, 0)
  const startPadding = firstDay.getDay()
  const totalDays = lastDay.getDate()

  const days: (Date | null)[] = []
  
  // Previous month padding
  for (let i = 0; i < startPadding; i++) {
    days.push(null)
  }
  
  // Current month days
  for (let i = 1; i <= totalDays; i++) {
    days.push(new Date(year, month, i))
  }
  
  return days
}

function getProgressEmoji(percentage: number | null, dateStr: string, todayStr: string): string {
  if (percentage === null) return ''

  const dateTime = new Date(dateStr + 'T00:00:00').getTime()
  const todayTime = new Date(todayStr + 'T00:00:00').getTime()
  const isToday = dateStr === todayStr
  const isFuture = dateTime > todayTime
  const isPast = dateTime < todayTime

  // Never show emojis for future dates
  if (isFuture) return ''

  // For today: only show emoji if >= 70%
  if (isToday) {
    return percentage >= 70 ? '🔥' : ''
  }

  // For past dates
  if (isPast) {
    if (percentage >= 70) return '🔥'
    if (percentage >= 50) return '⭐'
    return '👎'
  }

  return ''
}

export function CalendarView({ onSelectDate, hasDataForDate, getDateStats, getCompletionPercentage }: CalendarViewProps) {
  const { isInstallable, installApp } = usePWA()
  const [currentDate, setCurrentDate] = useState<Date | null>(null)
  const [viewMonth, setViewMonth] = useState<number>(0)
  const [viewYear, setViewYear] = useState<number>(2026)

  // Initialize on client only to avoid hydration issues
  useEffect(() => {
    const now = new Date()
    setCurrentDate(now)
    setViewMonth(now.getMonth())
    setViewYear(now.getFullYear())
  }, [])

  const days = useMemo(() => {
    return getMonthData(viewYear, viewMonth)
  }, [viewYear, viewMonth])

  const goToPrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11)
      setViewYear(viewYear - 1)
    } else {
      setViewMonth(viewMonth - 1)
    }
  }

  const goToNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0)
      setViewYear(viewYear + 1)
    } else {
      setViewMonth(viewMonth + 1)
    }
  }

  const goToToday = () => {
    const now = new Date()
    setViewMonth(now.getMonth())
    setViewYear(now.getFullYear())
  }

  const todayStr = currentDate ? formatDate(currentDate) : ''

  if (!currentDate) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Loading calendar...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen view-fade-in">
      {/* Header */}
      <header className="sticky top-0 z-20 navbar-blur border-b border-border/50">
        <div className="max-w-lg mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold text-foreground tracking-tight">Daily Tracker Andiar</h1>
              <p className="text-xs text-muted-foreground mt-0.5">Select a date to view tasks</p>
            </div>
            {isInstallable && (
              <button
                onClick={installApp}
                className="flex items-center gap-2 px-4 py-2 rounded-xl glass hover-lift text-primary text-sm font-semibold transition-all duration-300"
                aria-label="Install app"
              >
                <Download className="w-4 h-4" />
                Install
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Calendar */}
      <main className="max-w-lg mx-auto px-4 py-6">
        {/* Month navigation */}
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={goToPrevMonth}
            className="p-2.5 rounded-xl glass hover-lift text-foreground transition-all duration-300"
            aria-label="Previous month"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          
          <div className="text-center">
            <h2 className="text-xl font-semibold text-foreground">
              {MONTHS[viewMonth]} {viewYear}
            </h2>
            <button
              onClick={goToToday}
              className="text-sm text-primary hover:text-primary/80 mt-1 font-medium transition-colors"
            >
              Go to Today
            </button>
          </div>
          
          <button
            onClick={goToNextMonth}
            className="p-2.5 rounded-xl glass hover-lift text-foreground transition-all duration-300"
            aria-label="Next month"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* Weekday headers */}
        <div className="grid grid-cols-7 gap-2 mb-3">
          {WEEKDAYS.map((day) => (
            <div
              key={day}
              className="text-center text-xs font-semibold text-muted-foreground py-2"
            >
              {day}
            </div>
          ))}
        </div>

        {/* Days grid */}
        <div className="grid grid-cols-7 gap-2">
          {days.map((day, idx) => {
            if (!day) {
              return <div key={`empty-${idx}`} className="aspect-square" />
            }

            const dateStr = formatDate(day)
            const isToday = dateStr === todayStr
            const hasData = hasDataForDate(dateStr)
            const stats = getDateStats(dateStr)
            const isComplete = stats && stats.total > 0 && stats.completed === stats.total
            const hasPartial = stats && stats.completed > 0 && stats.completed < stats.total
            const percentage = getCompletionPercentage(dateStr)
            const emoji = getProgressEmoji(percentage, dateStr, todayStr)

            return (
              <button
                key={dateStr}
                onClick={() => onSelectDate(dateStr)}
                className={cn(
                  'aspect-square rounded-2xl flex flex-col items-center justify-center gap-0.5',
                  'transition-all duration-300 ease-out',
                  'hover:scale-105 active:scale-95',
                  'focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
                  isToday
                    ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/30'
                    : hasData
                      ? 'glass card-shadow hover-lift'
                      : 'glass-subtle hover:glass'
                )}
              >
                <span className={cn('text-sm font-semibold', isToday && 'font-bold')}>
                  {day.getDate()}
                </span>
                {hasData && (
                  <div className="flex items-center gap-0.5">
                    {emoji ? (
                      <span className="text-[11px] leading-none">{emoji}</span>
                    ) : (
                      <span
                        className={cn(
                          'w-1.5 h-1.5 rounded-full',
                          isComplete
                            ? 'bg-green-500'
                            : hasPartial
                              ? 'bg-amber-500'
                              : 'bg-muted-foreground/40'
                        )}
                      />
                    )}
                    {stats && (
                      <span className={cn(
                        'text-[9px] font-semibold',
                        isToday ? 'text-primary-foreground/90' : 'text-muted-foreground'
                      )}>
                        {stats.completed}/{stats.total}
                      </span>
                    )}
                  </div>
                )}
              </button>
            )
          })}
        </div>

        {/* Legend */}
        <div className="mt-8 grid grid-cols-3 gap-3 text-sm text-muted-foreground">
          <span className="flex items-center gap-2 justify-center">
            <span className="text-base">🔥</span>
            ≥ 70%
          </span>
          <span className="flex items-center gap-2 justify-center">
            <span className="text-base">⭐</span>
            50–69%
          </span>
          <span className="flex items-center gap-2 justify-center">
            <span className="text-base">👎</span>
            &lt; 50%
          </span>
        </div>

        {/* Quick tip */}
        <div className="mt-6 p-5 glass rounded-2xl text-center card-shadow">
          <p className="text-sm text-foreground/80 font-medium">
            Tap any date to view or start your daily routine.
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            New dates are auto-populated with your default tasks.
          </p>
        </div>
      </main>
    </div>
  )
}
