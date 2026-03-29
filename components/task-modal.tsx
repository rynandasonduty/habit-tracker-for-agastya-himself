'use client'

import { useState, useEffect } from 'react'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Task, TaskType, Priority } from '@/lib/tasks-data'

interface TaskModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (task: Omit<Task, 'id' | 'group'>) => void
  task?: Task | null // null for add, Task for edit
}

const TYPE_OPTIONS: { value: TaskType; label: string }[] = [
  { value: 'instant', label: 'Instant (Checkbox)' },
  { value: 'timer', label: 'Timer (Countdown)' },
]

const PRIORITY_OPTIONS: { value: Priority; label: string; color: string }[] = [
  { value: 'high', label: 'High', color: 'bg-red-500' },
  { value: 'medium', label: 'Medium', color: 'bg-amber-500' },
  { value: 'low', label: 'Low', color: 'bg-cyan-500' },
]

export function TaskModal({ isOpen, onClose, onSave, task }: TaskModalProps) {
  const [title, setTitle] = useState('')
  const [type, setType] = useState<TaskType>('instant')
  const [priority, setPriority] = useState<Priority>('medium')
  const [scheduledTime, setScheduledTime] = useState('08:00')
  const [durationMinutes, setDurationMinutes] = useState(30)

  // Reset form when modal opens/closes or task changes
  useEffect(() => {
    if (isOpen) {
      if (task) {
        setTitle(task.title)
        setType(task.type)
        setPriority(task.priority)
        setScheduledTime(task.scheduledTime)
        setDurationMinutes(task.timerDuration ? Math.floor(task.timerDuration / 60) : 30)
      } else {
        setTitle('')
        setType('instant')
        setPriority('medium')
        setScheduledTime('08:00')
        setDurationMinutes(30)
      }
    }
  }, [isOpen, task])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return

    onSave({
      title: title.trim(),
      type,
      priority,
      scheduledTime,
      timerDuration: type === 'timer' ? durationMinutes * 60 : undefined,
    })
    onClose()
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-foreground/20 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      
      {/* Modal */}
      <div className="relative w-full max-w-md glass-strong rounded-t-3xl sm:rounded-3xl card-shadow-lg animate-in slide-in-from-bottom-4 duration-300">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-border/50">
          <h2 className="text-xl font-semibold text-foreground">
            {task ? 'Edit Task' : 'Add New Task'}
          </h2>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-muted-foreground hover:text-foreground glass transition-all duration-300"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Title */}
          <div className="space-y-2">
            <label htmlFor="task-title" className="text-sm font-semibold text-foreground">
              Task Title
            </label>
            <input
              id="task-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Morning workout"
              className={cn(
                'w-full glass rounded-2xl',
                'px-4 py-3.5 text-sm text-foreground placeholder:text-muted-foreground',
                'focus:outline-none focus:ring-2 focus:ring-ring transition-all duration-300'
              )}
              autoFocus
            />
          </div>

          {/* Type */}
          <div className="space-y-2">
            <label className="text-sm font-semibold text-foreground">Task Type</label>
            <div className="flex gap-3">
              {TYPE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setType(opt.value)}
                  className={cn(
                    'flex-1 px-4 py-3 rounded-2xl text-sm font-medium transition-all duration-300',
                    type === opt.value
                      ? 'bg-primary text-primary-foreground shadow-md shadow-primary/20'
                      : 'glass text-muted-foreground hover:text-foreground hover-lift'
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Duration (only for timer) */}
          {type === 'timer' && (
            <div className="space-y-2">
              <label htmlFor="task-duration" className="text-sm font-semibold text-foreground">
                Duration (minutes)
              </label>
              <input
                id="task-duration"
                type="number"
                min={1}
                max={480}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Math.max(1, parseInt(e.target.value) || 1))}
                className={cn(
                  'w-full glass rounded-2xl',
                  'px-4 py-3.5 text-sm text-foreground font-mono',
                  'focus:outline-none focus:ring-2 focus:ring-ring transition-all duration-300'
                )}
              />
            </div>
          )}

          {/* Scheduled Time */}
          <div className="space-y-2">
            <label htmlFor="task-time" className="text-sm font-semibold text-foreground">
              Scheduled Time
            </label>
            <input
              id="task-time"
              type="time"
              value={scheduledTime}
              onChange={(e) => setScheduledTime(e.target.value)}
              className={cn(
                'w-full glass rounded-2xl',
                'px-4 py-3.5 text-sm text-foreground font-mono',
                'focus:outline-none focus:ring-2 focus:ring-ring transition-all duration-300'
              )}
            />
          </div>

          {/* Priority */}
          <div className="space-y-2">
            <label className="text-sm font-semibold text-foreground">Priority</label>
            <div className="flex gap-3">
              {PRIORITY_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setPriority(opt.value)}
                  className={cn(
                    'flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-2xl text-sm font-medium transition-all duration-300',
                    priority === opt.value
                      ? 'bg-primary text-primary-foreground shadow-md shadow-primary/20'
                      : 'glass text-muted-foreground hover:text-foreground hover-lift'
                  )}
                >
                  <span className={cn('w-2.5 h-2.5 rounded-full', opt.color)} />
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-3.5 rounded-2xl text-sm font-medium glass text-muted-foreground hover:text-foreground transition-all duration-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!title.trim()}
              className={cn(
                'flex-1 px-4 py-3.5 rounded-2xl text-sm font-semibold transition-all duration-300',
                'bg-primary text-primary-foreground shadow-md shadow-primary/20',
                'disabled:opacity-50 disabled:cursor-not-allowed',
                'hover:shadow-lg hover:shadow-primary/30'
              )}
            >
              {task ? 'Save Changes' : 'Add Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
