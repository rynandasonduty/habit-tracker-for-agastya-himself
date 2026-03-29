'use client'

import { TaskItem } from './task-item'
import type { Task, Group } from '@/lib/tasks-data'
import { GROUP_META } from '@/lib/tasks-data'
import { cn } from '@/lib/utils'

interface TaskState {
  completed: boolean
}

interface TaskGroupProps {
  group: Group
  tasks: Task[]
  getTaskState: (id: string) => TaskState
  onToggleComplete: (id: string) => void
  onSetCompleted: (id: string, completed: boolean) => void
  onEdit: (task: Task) => void
  onDelete: (id: string) => void
}

export function TaskGroup({
  group,
  tasks,
  getTaskState,
  onToggleComplete,
  onSetCompleted,
  onEdit,
  onDelete,
}: TaskGroupProps) {
  const meta = GROUP_META[group]

  if (tasks.length === 0) return null

  const completedCount = tasks.filter((t) => getTaskState(t.id).completed).length

  return (
    <section aria-labelledby={`group-${group}`} className="space-y-2">
      {/* Group header */}
      <div className="flex items-center gap-3 px-1 py-2">
        <div
          className="w-1 h-8 rounded-full"
          style={{ background: meta.accentVar }}
          aria-hidden="true"
        />
        <div>
          <h2
            id={`group-${group}`}
            className={cn('text-base font-semibold leading-tight', meta.colorClass)}
          >
            <span aria-hidden="true">{meta.icon}</span>{' '}
            {meta.label}
          </h2>
          <p className="text-xs text-muted-foreground font-mono">{meta.timeRange}</p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <span className="text-xs font-medium text-muted-foreground bg-secondary px-2.5 py-1 rounded-full">
            {completedCount}/{tasks.length}
          </span>
        </div>
      </div>

      {/* Task list */}
      <ul className="space-y-2" role="list">
        {tasks.map((task) => {
          const state = getTaskState(task.id)
          return (
            <li key={task.id}>
              <TaskItem
                task={task}
                completed={state.completed}
                onToggleComplete={() => onToggleComplete(task.id)}
                onSetCompleted={(completed) => onSetCompleted(task.id, completed)}
                onEdit={() => onEdit(task)}
                onDelete={() => onDelete(task.id)}
              />
            </li>
          )
        })}
      </ul>
    </section>
  )
}
