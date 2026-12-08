'use client'

import { useState } from 'react'

type Reader = 'client' | 'gate'

interface RequestLine {
  text: string
  indent: number
  isArgument: boolean
}

// An illustrative order: the whole record travels as one argument.
const REQUEST_LINES: RequestLine[] = [
  { text: 'mutation SaveOrder {', indent: 0, isArgument: false },
  { text: 'order: updateOrder(', indent: 1, isArgument: false },
  { text: 'id: "…"', indent: 2, isArgument: true },
  { text: 'order: {', indent: 2, isArgument: true },
  { text: 'items: [{ sku: "…", quantity: 2 }]', indent: 3, isArgument: true },
  { text: 'shippingAddress: { … }', indent: 3, isArgument: true },
  { text: 'paymentMethod: { … }', indent: 3, isArgument: true },
  { text: 'deliverySlot: { … }', indent: 3, isArgument: true },
  { text: 'giftMessage: "…"', indent: 3, isArgument: true },
  { text: 'invoiceRecipient: { … }', indent: 3, isArgument: true },
  { text: '}', indent: 2, isArgument: true },
  { text: ') { id }', indent: 1, isArgument: false },
  { text: '}', indent: 0, isArgument: false },
]

const READERS: { id: Reader; label: string }[] = [
  { id: 'client', label: 'What the client sends' },
  { id: 'gate', label: 'What the gate reads' },
]

const INDENT_CH = 2

function MaskedLine({ text }: { text: string }): React.ReactElement {
  return (
    <span
      aria-hidden="true"
      className="inline-block h-[0.9em] translate-y-[0.1em] rounded-sm bg-[repeating-linear-gradient(135deg,var(--color-border)_0_4px,transparent_4px_8px)]"
      style={{ width: `${text.length}ch` }}
    />
  )
}

function GateLine({ line }: { line: RequestLine }): React.ReactElement {
  if (line.isArgument) return <MaskedLine text={line.text} />

  // The gate ignores the operation name and the alias: only the schema field counts.
  if (line.text.startsWith('mutation')) {
    return (
      <>
        mutation <span className="text-ink-faint line-through decoration-ink-faint">SaveOrder</span> {'{'}
      </>
    )
  }
  if (line.text.startsWith('order: updateOrder')) {
    return (
      <>
        <span className="text-ink-faint line-through decoration-ink-faint">order:</span>{' '}
        <span className="rounded-sm bg-[color-mix(in_srgb,var(--color-accent)_15%,transparent)] px-1 font-semibold text-accent">updateOrder</span>(
      </>
    )
  }
  return <>{line.text}</>
}

export function GateView(): React.ReactElement {
  const [reader, setReader] = useState<Reader>('gate')
  const isGate = reader === 'gate'

  return (
    <figure className="not-prose my-10">
      <div className="overflow-hidden rounded-xl border border-border bg-surface-elevated">
        <div role="group" aria-label="Choose who reads the request" className="flex border-b border-border">
          {READERS.map((option) => (
            <button
              key={option.id}
              type="button"
              aria-pressed={reader === option.id}
              onClick={() => setReader(option.id)}
              className={[
                'flex-1 px-3 py-2.5 text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent',
                reader === option.id ? 'bg-surface font-medium text-ink' : 'text-ink-muted hover:text-ink',
              ].join(' ')}
            >
              {option.label}
            </button>
          ))}
        </div>

        <pre className="overflow-x-auto px-4 py-5 font-mono text-[12.5px] leading-[1.75] text-ink sm:px-6" aria-live="polite">
          <code>
            {REQUEST_LINES.map((line, index) => (
              <span key={index} className="block whitespace-pre" style={{ paddingLeft: `${line.indent * INDENT_CH}ch` }}>
                {isGate ? <GateLine line={line} /> : line.text}
              </span>
            ))}
          </code>
          {isGate && (
            <span className="sr-only">
              The gate reads only the field name updateOrder. It ignores the operation name and the alias, and never reads the arguments.
            </span>
          )}
        </pre>

        <div className="border-t border-border bg-surface px-4 py-3 text-sm sm:px-6">
          {isGate ? (
            <p className="text-ink-muted">
              Looks up <code className="font-mono text-[12.5px] text-ink">updateOrder</code> in the table, finds{' '}
              <code className="font-mono text-[12.5px] text-ink">order.update</code>, and lets the call through, whatever it carries.
            </p>
          ) : (
            <p className="text-ink-muted">Every block of an order, in one call.</p>
          )}
        </div>
      </div>
      <figcaption className="mt-3 text-center text-sm text-ink-faint">
        Same request, two readers. The name the client chose and the alias don&apos;t count either.
        <span className="mt-1 block italic">Illustrative example: our system doesn&apos;t handle orders. The names are invented.</span>
      </figcaption>
    </figure>
  )
}
