'use client'

import { useState, useTransition } from 'react'
import { removeProjectTodo, toggleProjectTodo } from './actions'

interface TodoItemProps {
  todoId: string
  text: string
  initialDone: boolean
  writable: boolean
}

export default function TodoItem({ todoId, text, initialDone, writable }: TodoItemProps): JSX.Element {
  const [isDone, setIsDone] = useState(initialDone)
  const [hasError, setHasError] = useState(false)
  const [isPending, startTransition] = useTransition()

  const handleChange = (next: boolean): void => {
    setIsDone(next)
    setHasError(false)
    startTransition(async () => {
      if (!(await toggleProjectTodo(todoId, next))) {
        setIsDone(!next)
        setHasError(true)
      }
    })
  }

  const handleDelete = (): void => {
    setHasError(false)
    startTransition(async () => {
      if (!(await removeProjectTodo(todoId))) setHasError(true)
    })
  }

  return (
    <li className={`group flex items-start gap-3 ${isPending ? 'opacity-60' : ''}`}>
      <label className="flex min-w-0 flex-1 cursor-pointer gap-3">
        <input
          type="checkbox"
          checked={isDone}
          disabled={!writable}
          onChange={(event) => handleChange(event.target.checked)}
          className="mt-1 h-4 w-4 shrink-0 accent-[var(--color-accent)]"
        />
        <span className={`min-w-0 text-sm ${isDone ? 'text-[var(--color-ink-faint)] line-through' : 'text-[var(--color-ink)]'}`}>
          {text}
          {hasError && <span className="block text-xs text-[var(--color-accent)]">Not saved. Is private/projects.json there?</span>}
        </span>
      </label>
      {writable && (
        <button
          type="button"
          onClick={handleDelete}
          aria-label={`Delete todo: ${text}`}
          className="text-xs text-[var(--color-ink-faint)] opacity-0 hover:text-[var(--color-accent)] focus:opacity-100 group-hover:opacity-100"
        >
          Delete
        </button>
      )}
    </li>
  )
}
