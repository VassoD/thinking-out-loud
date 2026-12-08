'use client'

import { useState } from 'react'

interface Door {
  mutation: string
  code: string
  label: string
}

interface Role {
  id: string
  label: string
  grants: string[]
  summary: string
}

// An illustrative order split into blocks, with the same matching rule as the real policy.
const BIG_DOOR: Door = { mutation: 'updateOrder', code: 'order.update', label: 'The whole order' }

const SMALL_DOORS: Door[] = [
  { mutation: 'updateOrderItems', code: 'order.update.items', label: 'Items' },
  { mutation: 'updateOrderShippingAddress', code: 'order.update.shipping_address', label: 'Shipping address' },
  { mutation: 'updateOrderPaymentMethod', code: 'order.update.payment_method', label: 'Payment method' },
  { mutation: 'updateOrderDeliverySlot', code: 'order.update.delivery_slot', label: 'Delivery slot' },
  { mutation: 'updateOrderGiftMessage', code: 'order.update.gift_message', label: 'Gift message' },
  { mutation: 'updateOrderInvoiceRecipient', code: 'billing.update_recipient', label: 'Invoice recipient' },
]

const ROLES: Role[] = [
  {
    id: 'whole',
    label: 'Whole order',
    grants: ['order.update'],
    summary:
      'One code opens every door that starts with its name, so roles that held order.update before the split lost nothing. The invoice recipient belongs to billing: its code starts elsewhere, so it stays shut.',
  },
  {
    id: 'delivery',
    label: 'Delivery team',
    grants: ['order.update.shipping_address', 'order.update.delivery_slot'],
    summary: 'Two codes, two doors. The gate still only reads names, but now each name means one thing.',
  },
  {
    id: 'payments',
    label: 'Payments only',
    grants: ['order.update.payment_method'],
    summary: 'A smaller code opens its own door and nothing else. Never its neighbours, never the big door above it.',
  },
]

// Same rule as the policy: a granted code covers itself and every code that starts with it plus a dot.
function opens(door: Door, grants: string[]): boolean {
  return grants.some((granted) => door.code === granted || door.code.startsWith(`${granted}.`))
}

function DoorRow({ door, isOpen, isBig }: { door: Door; isOpen: boolean; isBig: boolean }): React.ReactElement {
  return (
    <li
      className={[
        'grid grid-cols-[1rem_1fr] gap-x-3 px-4 py-2.5 transition-opacity motion-reduce:transition-none sm:grid-cols-[1rem_15rem_1fr] sm:px-6',
        isOpen ? 'opacity-100' : 'opacity-50',
        isBig ? 'border-b border-border' : '',
      ].join(' ')}
    >
      <span
        aria-hidden="true"
        className={[
          'mt-[0.35rem] h-2.5 w-2.5 rounded-full border',
          isOpen ? 'border-accent bg-accent' : 'border-ink-faint bg-transparent',
        ].join(' ')}
      />
      <span className={['text-sm', isOpen ? 'text-ink' : 'text-ink-muted'].join(' ')}>
        {door.label}
        <span className="sr-only">{isOpen ? ': opens' : ': stays shut'}</span>
      </span>
      <span className="col-start-2 min-w-0 truncate font-mono text-[12px] text-ink-faint sm:col-start-3" title={door.code}>
        {door.mutation}
      </span>
    </li>
  )
}

export function SmallerDoors(): React.ReactElement {
  const [roleId, setRoleId] = useState(ROLES[1].id)
  const role = ROLES.find((candidate) => candidate.id === roleId) ?? ROLES[0]

  return (
    <figure className="not-prose my-10">
      <div className="overflow-hidden rounded-xl border border-border bg-surface-elevated">
        <div role="group" aria-label="Choose a role" className="flex flex-wrap gap-2 border-b border-border px-4 py-3 sm:px-6">
          {ROLES.map((candidate) => (
            <button
              key={candidate.id}
              type="button"
              aria-pressed={candidate.id === roleId}
              onClick={() => setRoleId(candidate.id)}
              className={[
                'rounded-full border px-3 py-1 text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
                candidate.id === roleId
                  ? 'border-accent bg-surface text-ink'
                  : 'border-border text-ink-muted hover:text-ink',
              ].join(' ')}
            >
              {candidate.label}
            </button>
          ))}
        </div>

        <p className="px-4 pt-4 font-mono text-[12px] text-ink-muted sm:px-6">
          holds {role.grants.join(', ')}
        </p>

        <ul className="py-2" aria-label={`Doors for the role ${role.label}`}>
          <DoorRow door={BIG_DOOR} isOpen={opens(BIG_DOOR, role.grants)} isBig />
          {SMALL_DOORS.map((door) => (
            <DoorRow key={door.mutation} door={door} isOpen={opens(door, role.grants)} isBig={false} />
          ))}
        </ul>

        <p className="border-t border-border bg-surface px-4 py-3 text-sm text-ink-muted sm:px-6" aria-live="polite">
          {role.summary}
        </p>
      </div>
      <figcaption className="mt-3 text-center text-sm text-ink-faint">
        One door per block. Pick a role and see which doors open.
      </figcaption>
    </figure>
  )
}
