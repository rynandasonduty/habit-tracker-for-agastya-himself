'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Play, Pause, CheckCircle2, Circle, Pencil, Trash2, RotateCcw } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Task } from '@/lib/tasks-data'
import { useTimer, formatTime } from '@/hooks/use-timer'

interface TaskItemProps {
  task: Task
  completed: boolean
  onToggleComplete: () => void
  onSetCompleted: (completed: boolean) => void
  onEdit: () => void
  onDelete: () => void
}

const PRIORITY_STYLES: Record<Task['priority'], { badge: string; dot: string }> = {
  high: {
    badge: 'bg-red-500/15 text-red-400 ring-red-500/20',
    dot: 'bg-red-400',
  },
  medium: {
    badge: 'bg-amber-500/15 text-amber-400 ring-amber-500/20',
    dot: 'bg-amber-400',
  },
  low: {
    badge: 'bg-cyan-500/15 text-cyan-400 ring-cyan-500/20',
    dot: 'bg-cyan-400',
  },
}

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const h = Math.floor(m / 60)
  if (h > 0) return `${h}h ${m % 60}m`
  return `${m}m`
}

export function TaskItem({
  task,
  completed,
  onToggleComplete,
  onSetCompleted,
  onEdit,
  onDelete,
}: TaskItemProps) {
  const p = PRIORITY_STYLES[task.priority]
  const isTimer = task.type === 'timer'
  const totalDuration = task.timerDuration || 0

  const onTimerComplete = useCallback(() => {
    onSetCompleted(true)
  }, [onSetCompleted])

  const {
    remaining,
    isRunning,
    isPaused,
    start,
    pause,
    resume,
    reset,
    handleComplete,
  } = useTimer({
    taskId: task.id,
    totalDuration,
    onComplete: onTimerComplete,
  })

  // Check if timer reached zero
  useEffect(() => {
    if (isTimer && remaining <= 0 && isRunning && !completed) {
      handleComplete(task.title)
    }
  }, [isTimer, remaining, isRunning, completed, handleComplete, task.title])

  const handleStart = () => {
    start()
  }

  const handlePause = () => {
    pause()
  }

  const handleResume = () => {
    resume()
  }

  const handleReset = () => {
    reset()
    onSetCompleted(false)
  }

  // Calculate progress percentage for timer
  const progress = isTimer && totalDuration > 0 ? ((totalDuration - remaining) / totalDuration) * 100 : 0

  // Timer can only be manually checked if it has completed (remaining <= 0)
  const canCheckTimer = !isTimer || remaining <= 0 || completed

  return (
    <div
      className={cn(
        'group relative flex items-center gap-3 rounded-2xl px-4 py-3.5',
        'glass card-shadow hover-lift overflow-hidden',
        'transition-all duration-300 ease-out',
        completed && 'opacity-60',
        isRunning && 'ring-2 ring-primary/40'
      )}
    >
      {/* Progress bar for timer tasks - contained by overflow-hidden */}
      {isTimer && (isRunning || isPaused) && !completed && (
        <div
          className="absolute bottom-0 left-0 h-1 bg-gradient-to-r from-primary/70 to-primary transition-all duration-1000 ease-linear"
          style={{ width: `${progress}%` }}
        />
      )}

      {/* Action button */}
      <div className="shrink-0">
        {!isTimer ? (
          // Instant task - simple checkbox
          <button
            onClick={onToggleComplete}
            aria-label={completed ? 'Mark as incomplete' : 'Mark as complete'}
            className={cn(
              'w-6 h-6 rounded-full flex items-center justify-center transition-all duration-200',
              completed
                ? 'text-primary'
                : 'text-muted-foreground hover:text-primary'
            )}
          >
            {completed ? (
              <CheckCircle2 className="w-6 h-6" />
            ) : (
              <Circle className="w-6 h-6" />
            )}
          </button>
        ) : (
          // Timer task - play/pause/check controls
          <div className="flex items-center gap-1">
            {completed ? (
              // Completed - show reset button
              <button
                onClick={handleReset}
                aria-label="Reset timer"
                className="w-7 h-7 rounded-full flex items-center justify-center bg-secondary text-secondary-foreground hover:bg-secondary/80 transition-all"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            ) : isRunning ? (
              // Running - show pause button
              <button
                onClick={handlePause}
                aria-label="Pause timer"
                className="w-7 h-7 rounded-full flex items-center justify-center bg-amber-500/20 text-amber-400 hover:bg-amber-500/30 transition-all"
              >
                <Pause className="w-3.5 h-3.5 fill-current" />
              </button>
            ) : isPaused ? (
              // Paused - show resume button
              <button
                onClick={handleResume}
                aria-label="Resume timer"
                className="w-7 h-7 rounded-full flex items-center justify-center bg-primary/20 text-primary hover:bg-primary/30 transition-all animate-pulse"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
              </button>
            ) : (
              // Not started - show play button
              <button
                onClick={handleStart}
                aria-label="Start timer"
                className="w-7 h-7 rounded-full flex items-center justify-center bg-primary/10 text-primary hover:bg-primary/20 hover:scale-110 transition-all"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
              </button>
            )}
            
            {/* Checkbox for timer - only enabled when timer completes */}
            {!completed && canCheckTimer && remaining <= 0 && (
              <button
                onClick={() => onSetCompleted(true)}
                aria-label="Mark as complete"
                className="w-6 h-6 rounded-full flex items-center justify-center text-primary animate-bounce"
              >
                <CheckCircle2 className="w-6 h-6" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <p
          className={cn(
            'text-sm font-medium leading-snug text-foreground truncate',
            completed && 'line-through text-muted-foreground'
          )}
        >
          {task.title}
        </p>
        <div className="flex items-center gap-2 mt-0.5">
          <span className="text-xs text-muted-foreground font-mono">{task.scheduledTime}</span>
          {isTimer && (
            <>
              {(isRunning || isPaused) && !completed ? (
                // Show countdown
                <span className={cn(
                  'text-xs font-mono font-bold',
                  remaining <= 60 ? 'text-red-400' : 'text-primary'
                )}>
                  {formatTime(remaining)}
                </span>
              ) : completed ? (
                <span className="text-xs text-muted-foreground">Done!</span>
              ) : (
                <span className="text-xs text-muted-foreground">
                  {formatDuration(totalDuration)}
                </span>
              )}
            </>
          )}
        </div>
      </div>

      {/* Priority badge */}
      <div className="shrink-0 hidden sm:flex items-center">
        <span
          className={cn(
            'text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full ring-1',
            p.badge
          )}
        >
          {task.priority}
        </span>
      </div>

      {/* Priority dot (mobile) */}
      <div className="shrink-0 sm:hidden">
        <span className={cn('w-2 h-2 rounded-full inline-block', p.dot)} />
      </div>

      {/* Edit/Delete buttons */}
      <div className="shrink-0 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
        <button
          onClick={onEdit}
          aria-label="Edit task"
          className="w-7 h-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-all"
        >
          <Pencil className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={onDelete}
          aria-label="Delete task"
          className="w-7 h-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  )
}
