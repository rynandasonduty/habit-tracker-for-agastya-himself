'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { TASKS as DEFAULT_TASKS, type Task, type Group } from '@/lib/tasks-data'
import { removeActiveTimer } from '@/hooks/use-timer'

const STORAGE_KEY = 'daily-tracker-data'

interface TaskState {
  completed: boolean
}

interface DateEntry {
  tasks: Task[]
  taskStates: Record<string, TaskState>
}

// Storage structure: { "2026-03-30": DateEntry, "2026-03-31": DateEntry, ... }
type StorageData = Record<string, DateEntry>

function formatDate(date: Date): string {
  return date.toISOString().split('T')[0] // YYYY-MM-DD
}

function getDefaultTaskStates(tasks: Task[]): Record<string, TaskState> {
  return tasks.reduce((acc, task) => {
    acc[task.id] = { completed: false }
    return acc
  }, {} as Record<string, TaskState>)
}

function createDefaultDateEntry(): DateEntry {
  // Clone default tasks with new IDs for each day
  const tasks = DEFAULT_TASKS.map((t) => ({
    ...t,
    id: crypto.randomUUID(),
  }))
  return {
    tasks,
    taskStates: getDefaultTaskStates(tasks),
  }
}

function determineGroup(scheduledTime: string): Group {
  const [hours] = scheduledTime.split(':').map(Number)
  if (hours >= 3 && hours < 12) return 'morning'
  if (hours >= 12 && hours < 18) return 'afternoon'
  return 'evening'
}

function loadAllData(): StorageData {
  if (typeof window === 'undefined') return {}
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored) {
      return JSON.parse(stored) as StorageData
    }
  } catch {
    // ignore
  }
  return {}
}

function saveAllData(data: StorageData) {
  if (typeof window === 'undefined') return
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
}

export function useTaskStorage(selectedDate: string) {
  const [allData, setAllData] = useState<StorageData>({})
  const [isLoaded, setIsLoaded] = useState(false)

  // Load all data from localStorage on mount
  useEffect(() => {
    const data = loadAllData()
    setAllData(data)
    setIsLoaded(true)
  }, [])

  // Get or create entry for selected date
  const dateEntry = useMemo<DateEntry>(() => {
    if (!isLoaded) {
      return { tasks: [], taskStates: {} }
    }
    if (allData[selectedDate]) {
      return allData[selectedDate]
    }
    // Will be populated when getOrCreateDateEntry is called
    return { tasks: [], taskStates: {} }
  }, [allData, selectedDate, isLoaded])

  const tasks = dateEntry.tasks
  const taskStates = dateEntry.taskStates

  // Initialize date with default tasks if it doesn't exist
  const ensureDateExists = useCallback(() => {
    if (!isLoaded) return
    if (!allData[selectedDate]) {
      const newEntry = createDefaultDateEntry()
      const newData = { ...allData, [selectedDate]: newEntry }
      setAllData(newData)
      saveAllData(newData)
    }
  }, [allData, selectedDate, isLoaded])

  // Check if a date has any data
  const hasDataForDate = useCallback(
    (date: string): boolean => {
      return !!allData[date]
    },
    [allData]
  )

  // Get completion stats for a date (for calendar display)
  const getDateStats = useCallback(
    (date: string): { total: number; completed: number } | null => {
      const entry = allData[date]
      if (!entry) return null
      const total = entry.tasks.length
      const completed = entry.tasks.filter((t) => entry.taskStates[t.id]?.completed).length
      return { total, completed }
    },
    [allData]
  )

  // Get completion percentage for a date (for emoji display)
  const getCompletionPercentage = useCallback(
    (date: string): number | null => {
      const entry = allData[date]
      if (!entry) return null
      const total = entry.tasks.length
      if (total === 0) return null
      const completed = entry.tasks.filter((t) => entry.taskStates[t.id]?.completed).length
      return (completed / total) * 100
    },
    [allData]
  )

  // Save helper
  const saveEntry = useCallback(
    (newTasks: Task[], newStates: Record<string, TaskState>) => {
      const newData = {
        ...allData,
        [selectedDate]: { tasks: newTasks, taskStates: newStates },
      }
      setAllData(newData)
      saveAllData(newData)
    },
    [allData, selectedDate]
  )

  const toggleComplete = useCallback(
    (taskId: string) => {
      const newStates = {
        ...taskStates,
        [taskId]: {
          ...taskStates[taskId],
          completed: !taskStates[taskId]?.completed,
        },
      }
      saveEntry(tasks, newStates)
    },
    [tasks, taskStates, saveEntry]
  )

  const setTaskCompleted = useCallback(
    (taskId: string, completed: boolean) => {
      const newStates = {
        ...taskStates,
        [taskId]: {
          ...taskStates[taskId],
          completed,
        },
      }
      saveEntry(tasks, newStates)
    },
    [tasks, taskStates, saveEntry]
  )

  const addTask = useCallback(
    (task: Omit<Task, 'id' | 'group'>) => {
      const newTask: Task = {
        ...task,
        id: crypto.randomUUID(),
        group: determineGroup(task.scheduledTime),
      }
      const newTasks = [...tasks, newTask]
      const newStates = {
        ...taskStates,
        [newTask.id]: { completed: false },
      }
      saveEntry(newTasks, newStates)
    },
    [tasks, taskStates, saveEntry]
  )

  const updateTask = useCallback(
    (taskId: string, updates: Partial<Omit<Task, 'id'>>) => {
      const existingTask = tasks.find((t) => t.id === taskId)
      
      // If duration changed, clear the active timer for this task
      if (existingTask && updates.timerDuration !== undefined && updates.timerDuration !== existingTask.timerDuration) {
        removeActiveTimer(taskId)
      }
      
      const newTasks = tasks.map((t) => {
        if (t.id !== taskId) return t
        const updated = { ...t, ...updates }
        if (updates.scheduledTime) {
          updated.group = determineGroup(updates.scheduledTime)
        }
        return updated
      })
      
      // Also reset completion state if timer duration changed
      let newStates = taskStates
      if (existingTask && updates.timerDuration !== undefined && updates.timerDuration !== existingTask.timerDuration) {
        newStates = {
          ...taskStates,
          [taskId]: { completed: false },
        }
      }
      
      saveEntry(newTasks, newStates)
    },
    [tasks, taskStates, saveEntry]
  )

  const deleteTask = useCallback(
    (taskId: string) => {
      // Clear any active timer for this task
      removeActiveTimer(taskId)
      
      const newTasks = tasks.filter((t) => t.id !== taskId)
      const newStates = { ...taskStates }
      delete newStates[taskId]
      saveEntry(newTasks, newStates)
    },
    [tasks, taskStates, saveEntry]
  )

  const getTaskState = useCallback(
    (taskId: string): TaskState => {
      return taskStates[taskId] || { completed: false }
    },
    [taskStates]
  )

  return {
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
  }
}
