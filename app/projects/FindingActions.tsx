'use client'

import { useState, useTransition } from 'react'
import { acceptProjectFinding, dismissProjectFinding } from './actions'

interface FindingActionsProps {
  findingId: string
  acceptLabel: string
}

export default function FindingActions({ findingId, acceptLabel }: FindingActionsProps): JSX.Element {
  const [hasError, setHasError] = useState(false)
  const [isPending, startTransition] = useTransition()

  const run = (action: (id: string) => Promise<boolean>): void => {
    setHasError(false)
    startTransition(async () => {
      if (!(await action(findingId))) setHasError(true)
    })
  }

  const button =
    'rounded-md border border-[var(--color-border)] px-2.5 py-1 text-xs text-[var(--color-ink-muted)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)] disabled:opacity-50'

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" disabled={isPending} onClick={() => run(acceptProjectFinding)} className={button}>
        {acceptLabel}
      </button>
      <button type="button" disabled={isPending} onClick={() => run(dismissProjectFinding)} className={button}>
        Dismiss
      </button>
      {hasError && <span className="text-xs text-[var(--color-accent)]">Not saved.</span>}
    </div>
  )
}
