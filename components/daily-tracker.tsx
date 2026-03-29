'use client'

import { useState, useMemo, useCallback, useEffect, useRef } from 'react'
import { CheckCircle2, Clock, ListTodo, Search, X, Plus, ArrowLeft } from 'lucide-react'
import { GROUP_META, type Group, type Task } from '@/lib/tasks-data'
import { TaskGroup } from '@/components/task-group'
import { TaskModal } from '@/components/task-modal'
import { CalendarView } from '@/components/calendar-view'
import { Confetti } from '@/components/confetti'
import { useTaskStorage } from '@/hooks/use-task-storage'
import { cn } from '@/lib/utils'

const GROUPS: Group[] = ['morning', 'afternoon', 'evening']

function formatDateLabel(dateStr: string): string {
  const date = new Date(dateStr + 'T00:00:00')
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })
}

function formatDate(date: Date): string {
  return date.toISOString().split('T')[0]
}

type ViewMode = 'calendar' | 'list'

export function DailyTracker() {
  const [viewMode, setViewMode] = useState<ViewMode>('calendar')
  const [selectedDate, setSelectedDate] = useState<string>('')
  const [mounted, setMounted] = useState(false)
  const [showConfetti, setShowConfetti] = useState(false)

  // Track completion percentage when entering list view for confetti detection
  const entryPercentageRef = useRef<number | null>(null)

  // Initialize selectedDate on client
  useEffect(() => {
    setSelectedDate(formatDate(new Date()))
    setMounted(true)
  }, [])

  const {
    tasks,
    isLoaded,
    getTaskState,
    toggleComplete,
    setTaskCompleted,
    addTask,
    updateTask,
    deleteTask,
    ensureDateExists,
    hasDataForDate,
    getDateStats,
    getCompletionPercentage,
  } = useTaskStorage(selectedDate)

  // Request notification permission on mount
  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'default') {
        Notification.requestPermission()
      }
    }
  }, [])

  const [search, setSearch] = useState('')
  const [filterGroup, setFilterGroup] = useState<Group | 'all'>('all')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null)

  const filtered = useMemo(() => {
    const q = search.toLowerCase()
    return tasks.filter((t) => {
      const matchSearch = !q || t.title.toLowerCase().includes(q)
      const matchGroup = filterGroup === 'all' || t.group === filterGroup
      return matchSearch && matchGroup
    })
  }, [tasks, search, filterGroup])

  const grouped = useMemo(() => {
    return GROUPS.reduce<Record<Group, Task[]>>(
      (acc, g) => {
        acc[g] = filtered.filter((t) => t.group === g)
        return acc
      },
      { morning: [], afternoon: [], evening: [] }
    )
  }, [filtered])

  const totalTasks = tasks.length
  const instantCount = tasks.filter((t) => t.type === 'instant').length
  const timerCount = tasks.filter((t) => t.type === 'timer').length
  const completedCount = mounted ? tasks.filter((t) => getTaskState(t.id).completed).length : 0

  const handleSelectDate = useCallback(
    (date: string) => {
      setSelectedDate(date)
      setViewMode('list')
      // Capture the percentage when entering list view
      const pct = getCompletionPercentage(date)
      entryPercentageRef.current = pct ?? 0
    },
    [getCompletionPercentage]
  )

  // When switching to list view, ensure date has tasks
  useEffect(() => {
    if (viewMode === 'list' && selectedDate && isLoaded) {
      ensureDateExists()
    }
  }, [viewMode, selectedDate, isLoaded, ensureDateExists])

  const handleBackToCalendar = useCallback(() => {
    // Check if we crossed the 70% threshold for confetti
    const currentPercentage = getCompletionPercentage(selectedDate) ?? 0
    const previousPercentage = entryPercentageRef.current ?? 0

    if (previousPercentage < 70 && currentPercentage >= 70) {
      setShowConfetti(true)
    }

    setViewMode('calendar')
    setSearch('')
    setFilterGroup('all')
  }, [getCompletionPercentage, selectedDate])

  const handleConfettiComplete = useCallback(() => {
    setShowConfetti(false)
  }, [])

  const handleAddClick = useCallback(() => {
    setEditingTask(null)
    setModalOpen(true)
  }, [])

  const handleEditClick = useCallback((task: Task) => {
    setEditingTask(task)
    setModalOpen(true)
  }, [])

  const handleDeleteClick = useCallback((taskId: string) => {
    setDeleteConfirm(taskId)
  }, [])

  const handleConfirmDelete = useCallback(() => {
    if (deleteConfirm) {
      deleteTask(deleteConfirm)
      setDeleteConfirm(null)
    }
  }, [deleteConfirm, deleteTask])

  const handleSaveTask = useCallback(
    (taskData: Omit<Task, 'id' | 'group'>) => {
      if (editingTask) {
        updateTask(editingTask.id, taskData)
      } else {
        addTask(taskData)
      }
    },
    [editingTask, addTask, updateTask]
  )

  // Show loading skeleton
  if (!mounted || !isLoaded) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    )
  }

  // Calendar view
  if (viewMode === 'calendar') {
    return (
      <>
        <Confetti active={showConfetti} onComplete={handleConfettiComplete} />
        <CalendarView
          onSelectDate={handleSelectDate}
          hasDataForDate={hasDataForDate}
          getDateStats={getDateStats}
          getCompletionPercentage={getCompletionPercentage}
        />
      </>
    )
  }

  // List view for selected date
  return (
    <div className="min-h-screen view-fade-in">
      {/* Header */}
      <header className="sticky top-0 z-20 navbar-blur border-b border-border/50">
        <div className="max-w-lg mx-auto px-4 py-3">
          {/* Back button and title */}
          <div className="flex items-start gap-3">
            <button
              onClick={handleBackToCalendar}
              className="mt-0.5 p-2 -ml-2 rounded-xl glass hover-lift transition-all duration-300"
              aria-label="Back to calendar"
            >
              <ArrowLeft className="w-5 h-5 text-foreground" />
            </button>
            <div className="flex-1 min-w-0">
              <h1 className="text-xl font-bold text-foreground tracking-tight text-balance">
                Daily Tasks
              </h1>
              <p className="text-xs text-muted-foreground mt-0.5" suppressHydrationWarning>
                {formatDateLabel(selectedDate)}
              </p>
            </div>
            {/* Mini stats */}
            <div className="flex items-center gap-2 text-xs text-muted-foreground shrink-0">
              <span className="flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-primary" />
                {completedCount}/{totalTasks}
              </span>
              <span className="w-px h-3 bg-border" />
              <span className="flex items-center gap-1">
                <ListTodo className="w-3.5 h-3.5" />
                {instantCount}
              </span>
              <span className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-accent" />
                {timerCount}
              </span>
            </div>
          </div>

          {/* Search */}
          <div className="relative mt-3">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="search"
              placeholder="Search tasks..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search tasks"
              className={cn(
                'w-full glass rounded-2xl',
                'pl-11 pr-11 py-2.5 text-sm text-foreground placeholder:text-muted-foreground',
                'focus:outline-none focus:ring-2 focus:ring-ring transition-all duration-300'
              )}
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                aria-label="Clear search"
                className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Group filter pills */}
          <div className="flex gap-2.5 mt-3 overflow-x-auto pb-0.5 scrollbar-none">
            <FilterPill
              active={filterGroup === 'all'}
              onClick={() => setFilterGroup('all')}
              label="All"
              count={tasks.length}
            />
            {GROUPS.map((g) => (
              <FilterPill
                key={g}
                active={filterGroup === g}
                onClick={() => setFilterGroup(g)}
                label={`${GROUP_META[g].icon} ${GROUP_META[g].label}`}
                count={tasks.filter((t) => t.group === g).length}
              />
            ))}
          </div>
        </div>
      </header>

      {/* Legend */}
      <div className="max-w-lg mx-auto px-4 pt-5">
        <div className="flex items-center gap-4 text-xs text-muted-foreground glass rounded-2xl px-4 py-3 card-shadow">
          <span className="flex items-center gap-1.5">
            <span className="w-4 h-4 rounded-full border-2 border-muted-foreground/40 flex items-center justify-center">
              <span className="sr-only">Checkbox</span>
            </span>
            Instant
          </span>
          <span className="w-px h-3 bg-border" />
          <span className="flex items-center gap-1.5">
            <span className="w-4 h-4 rounded-full bg-primary/20 flex items-center justify-center">
              <span className="w-2 h-2 rounded-full bg-primary" />
            </span>
            Timer
          </span>
          <span className="w-px h-3 bg-border" />
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-red-400" />
            High
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-amber-400" />
            Med
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-cyan-400" />
            Low
          </span>
        </div>
      </div>

      {/* Task groups */}
      <main className="max-w-lg mx-auto px-4 py-4 space-y-8 pb-28">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 gap-3 text-muted-foreground">
            <Search className="w-10 h-10 opacity-30" />
            <p className="text-sm">No tasks found for &ldquo;{search}&rdquo;</p>
            <button onClick={() => setSearch('')} className="text-xs text-primary hover:underline">
              Clear search
            </button>
          </div>
        ) : (
          GROUPS.map((g) => (
            <TaskGroup
              key={g}
              group={g}
              tasks={grouped[g]}
              getTaskState={getTaskState}
              onToggleComplete={toggleComplete}
              onSetCompleted={setTaskCompleted}
              onEdit={handleEditClick}
              onDelete={handleDeleteClick}
            />
          ))
        )}
      </main>

      {/* FAB - Add Task */}
      <button
        onClick={handleAddClick}
        aria-label="Add new task"
        className={cn(
          'fixed bottom-6 right-6 z-30',
          'w-16 h-16 rounded-2xl',
          'bg-primary text-primary-foreground',
          'flex items-center justify-center',
          'shadow-lg shadow-primary/30',
          'hover:scale-110 hover:shadow-xl hover:shadow-primary/40',
          'active:scale-95 transition-all duration-300 ease-out',
          'focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2'
        )}
      >
        <Plus className="w-7 h-7" />
      </button>

      {/* Task Add/Edit Modal */}
      <TaskModal isOpen={modalOpen} onClose={() => setModalOpen(false)} onSave={handleSaveTask} task={editingTask} />

      {/* Delete Confirmation Dialog */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div
            className="absolute inset-0 bg-foreground/20 backdrop-blur-sm"
            onClick={() => setDeleteConfirm(null)}
            aria-hidden="true"
          />
          <div className="relative glass-strong rounded-3xl card-shadow-lg p-6 max-w-sm mx-4 animate-in zoom-in-95 duration-300">
            <h3 className="text-lg font-semibold text-foreground">Delete Task?</h3>
            <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
              Are you sure you want to delete this task? This action cannot be undone.
            </p>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="flex-1 px-4 py-3 rounded-2xl text-sm font-medium glass text-muted-foreground hover:text-foreground transition-all duration-300"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDelete}
                className="flex-1 px-4 py-3 rounded-2xl text-sm font-semibold bg-destructive text-destructive-foreground hover:opacity-90 transition-all duration-300"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bottom safe area pad */}
      <div className="h-6" aria-hidden="true" />
    </div>
  )
}

function FilterPill({
  active,
  onClick,
  label,
  count,
}: {
  active: boolean
  onClick: () => void
  label: string
  count: number
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'shrink-0 flex items-center gap-2 px-4 py-2 rounded-2xl text-sm font-medium transition-all duration-300',
        active
          ? 'bg-primary text-primary-foreground shadow-md shadow-primary/20'
          : 'glass text-muted-foreground hover:text-foreground hover-lift'
      )}
    >
      {label}
      <span
        className={cn('px-2 py-0.5 rounded-full text-xs font-bold', active ? 'bg-primary-foreground/20' : 'bg-muted')}
      >
        {count}
      </span>
    </button>
  )
}
