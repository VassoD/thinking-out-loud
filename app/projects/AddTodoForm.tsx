'use client'

import { useState, useTransition, type FormEvent } from 'react'
import { addProjectTodo } from './actions'

export default function AddTodoForm({ project }: { project: string }): JSX.Element {
  const [text, setText] = useState('')
  const [hasError, setHasError] = useState(false)
  const [isPending, startTransition] = useTransition()

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    if (text.trim().length === 0) return
    setHasError(false)
    startTransition(async () => {
      if (await addProjectTodo(project, text)) setText('')
      else setHasError(true)
    })
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-1">
      <div className="flex gap-2">
        <input
          type="text"
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Add a todo"
          aria-label={`Add a todo to ${project}`}
          maxLength={500}
          className="min-w-0 flex-1 rounded-md border border-[var(--color-border)] bg-transparent px-3 py-1.5 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-faint)] focus:border-[var(--color-accent)] focus:outline-none"
        />
        <button
          type="submit"
          disabled={isPending || text.trim().length === 0}
          className="rounded-md border border-[var(--color-border)] px-3 py-1.5 text-sm text-[var(--color-ink-muted)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)] disabled:opacity-50"
        >
          Add
        </button>
      </div>
      {hasError && <p className="text-xs text-[var(--color-accent)]">Not saved. Is private/projects.json there?</p>}
    </form>
  )
}
