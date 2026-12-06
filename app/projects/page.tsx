import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { formatDistanceToNowStrict } from 'date-fns'
import Container from '@/components/layout/Container'
import { readBoard, type Board, type Finding, type Project, type ProjectFacts, type Severity, type Todo } from '@/lib/projects'
import AddTodoForm from './AddTodoForm'
import FindingActions from './FindingActions'
import TodoItem from './TodoItem'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Projects',
  robots: { index: false, follow: false },
}

const NEW_FINDING_DAYS = 7
const DAY_MS = 24 * 60 * 60 * 1000
const MAJORS_SHOWN = 12
const SECTION_TITLE = 'text-xs font-medium uppercase tracking-wider text-[var(--color-ink-faint)]'
const SEVERITY_ORDER: Record<Severity, number> = { high: 0, medium: 1, low: 2 }
const SEVERITY_STYLE: Record<Severity, string> = {
  high: 'border-[var(--color-accent)] text-[var(--color-accent)]',
  medium: 'border-[var(--color-border)] text-[var(--color-ink-muted)]',
  low: 'border-[var(--color-border)] text-[var(--color-ink-faint)]',
}

function ago(iso: string | undefined): string {
  if (!iso) return 'never'
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? 'unknown' : `${formatDistanceToNowStrict(date)} ago`
}

function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? '' : 's'}`
}

function factParts(facts: ProjectFacts): { text: string; href?: string; alert?: boolean }[] {
  if (facts.error) return [{ text: facts.error, alert: true }]
  const parts: { text: string; href?: string; alert?: boolean }[] = []
  if (facts.lastCommit) parts.push({ text: `Last commit ${ago(facts.lastCommit.date)}` })
  if (facts.uncommitted) parts.push({ text: `${plural(facts.uncommitted, 'uncommitted file')}` })
  const ci = facts.github?.ci
  if (ci?.conclusion === 'success') parts.push({ text: 'CI passing', href: ci.url })
  else if (ci?.conclusion) parts.push({ text: `CI ${ci.conclusion}`, href: ci.url, alert: true })
  const open = facts.github?.openPullRequests
  if (open) {
    const mine = facts.github?.myPullRequests?.length ?? 0
    parts.push({ text: `${plural(open, 'open PR')}${mine > 0 ? `, ${mine} yours` : ''}` })
  }
  const majors = facts.outdated.filter((pkg) => pkg.major).length
  if (majors > 0) parts.push({ text: plural(majors, 'major update') })
  const vulnerabilities = facts.vulnerabilities
  if (vulnerabilities && vulnerabilities.critical + vulnerabilities.high > 0) {
    const counts = [
      vulnerabilities.critical > 0 ? `${vulnerabilities.critical} critical` : '',
      vulnerabilities.high > 0 ? `${vulnerabilities.high} high` : '',
    ].filter(Boolean)
    parts.push({ text: `${counts.join(', ')} npm advisories`, alert: vulnerabilities.critical > 0 })
  }
  return parts
}

function FactsLine({ facts }: { facts?: ProjectFacts }): JSX.Element {
  if (!facts) return <p className="text-xs text-[var(--color-ink-faint)]">Not checked yet. Run private/tools/review_projects.py.</p>
  return (
    <p className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-[var(--color-ink-muted)]">
      {factParts(facts).map((part) => {
        const style = part.alert ? 'text-[var(--color-accent)]' : ''
        return part.href ? (
          <a key={part.text} href={part.href} className={`underline underline-offset-2 ${style}`}>
            {part.text}
          </a>
        ) : (
          <span key={part.text} className={style}>
            {part.text}
          </span>
        )
      })}
    </p>
  )
}

function FactsDetails({ facts }: { facts?: ProjectFacts }): JSX.Element | null {
  if (!facts || facts.error) return null
  const majors = facts.outdated.filter((pkg) => pkg.major)
  const mine = facts.github?.myPullRequests ?? []
  if (majors.length === 0 && mine.length === 0 && facts.notes.length === 0) return null
  return (
    <details className="text-xs text-[var(--color-ink-muted)]">
      <summary className="cursor-pointer text-[var(--color-ink-faint)] hover:text-[var(--color-accent)]">Details from the last check</summary>
      <div className="mt-2 flex flex-col gap-3">
        {mine.length > 0 && (
          <ul className="flex flex-col gap-1">
            {mine.map((pull) => (
              <li key={pull.number}>
                <a href={pull.url} className="underline underline-offset-2">
                  #{pull.number} {pull.title}
                </a>
                {pull.isDraft && ' (draft)'}
              </li>
            ))}
          </ul>
        )}
        {majors.length > 0 && (
          <ul className="flex flex-col gap-0.5 font-mono">
            {majors.slice(0, MAJORS_SHOWN).map((pkg) => (
              <li key={`${pkg.dir}/${pkg.name}`}>
                {pkg.dir === '.' ? '' : `${pkg.dir}: `}
                {pkg.name} {pkg.current ?? '?'} → {pkg.latest}
              </li>
            ))}
            {majors.length > MAJORS_SHOWN && <li>and {majors.length - MAJORS_SHOWN} more</li>}
          </ul>
        )}
        {facts.notes.length > 0 && (
          <ul className="flex flex-col gap-0.5">
            {facts.notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        )}
      </div>
    </details>
  )
}

function FindingItem({ finding, todos, writable }: { finding: Finding; todos: Todo[]; writable: boolean }): JSX.Element {
  const isNew = finding.firstSeenAt !== '' && Date.now() - new Date(finding.firstSeenAt).getTime() < NEW_FINDING_DAYS * DAY_MS
  const doneTodo = finding.kind === 'todo-done' ? todos.find((todo) => todo.id === finding.todoId) : undefined
  return (
    <li className="flex flex-col gap-1.5 rounded-md border border-[var(--color-border)] px-3 py-2">
      <p className="flex flex-wrap items-center gap-2 text-sm text-[var(--color-ink)]">
        <span className={`rounded-full border px-2 text-[10px] uppercase tracking-wider ${SEVERITY_STYLE[finding.severity]}`}>{finding.severity}</span>
        {isNew && <span className="text-[10px] uppercase tracking-wider text-[var(--color-accent)]">New</span>}
        <span className="font-medium">{finding.title}</span>
      </p>
      {doneTodo && <p className="text-xs text-[var(--color-ink-muted)]">Todo: {doneTodo.text}</p>}
      {finding.detail && <p className="text-sm text-[var(--color-ink-muted)]">{finding.detail}</p>}
      {finding.evidence && <p className="break-words font-mono text-xs text-[var(--color-ink-faint)]">{finding.evidence}</p>}
      {writable && <FindingActions findingId={finding.id} acceptLabel={doneTodo ? 'Tick the todo' : 'Add as todo'} />}
    </li>
  )
}

function ProjectCard({ project, board }: { project: Project; board: Board }): JSX.Element {
  const todos = board.todos.filter((todo) => todo.project === project.slug)
  const open = todos.filter((todo) => !todo.done)
  const done = todos.filter((todo) => todo.done)
  const findings = board.findings
    .filter((finding) => finding.project === project.slug)
    .sort((first, second) => SEVERITY_ORDER[first.severity] - SEVERITY_ORDER[second.severity])
  const facts = board.factsBySlug[project.slug]

  return (
    <section id={project.slug} className="flex flex-col gap-4 rounded-md border border-[var(--color-border)] px-5 py-4">
      <header className="flex flex-col gap-1.5">
        <h2 className="font-serif text-xl font-semibold text-[var(--color-ink)]">{project.name}</h2>
        <p className="font-mono text-xs text-[var(--color-ink-faint)]">{project.path}</p>
        {project.note && <p className="text-xs text-[var(--color-ink-muted)]">{project.note}</p>}
        <FactsLine facts={facts} />
      </header>

      <div className="flex flex-col gap-2">
        <h3 className={SECTION_TITLE}>Todos{open.length > 0 ? ` · ${open.length} open` : ''}</h3>
        {open.length === 0 && <p className="text-sm text-[var(--color-ink-faint)]">Nothing open.</p>}
        <ul className="flex flex-col gap-2">
          {open.map((todo) => (
            <TodoItem key={todo.id} todoId={todo.id} text={todo.text} initialDone={false} writable={board.writable} />
          ))}
        </ul>
        {board.writable && <AddTodoForm project={project.slug} />}
        {done.length > 0 && (
          <details>
            <summary className="cursor-pointer text-xs text-[var(--color-ink-faint)] hover:text-[var(--color-accent)]">{done.length} done</summary>
            <ul className="mt-2 flex flex-col gap-2">
              {done.map((todo) => (
                <TodoItem key={todo.id} todoId={todo.id} text={todo.text} initialDone writable={board.writable} />
              ))}
            </ul>
          </details>
        )}
      </div>

      {findings.length > 0 && (
        <div className="flex flex-col gap-2">
          <h3 className={SECTION_TITLE}>From the review · {findings.length}</h3>
          <ul className="flex flex-col gap-2">
            {findings.map((finding) => (
              <FindingItem key={finding.id} finding={finding} todos={todos} writable={board.writable} />
            ))}
          </ul>
        </div>
      )}

      <FactsDetails facts={facts} />
    </section>
  )
}

export default async function ProjectsPage(): Promise<JSX.Element> {
  const board = await readBoard()
  if (!board) notFound()

  const active = board.projects.filter((project) => project.status === 'active')
  const resting = board.projects.filter((project) => project.status !== 'active')
  const openTodos = board.todos.filter((todo) => !todo.done).length
  const highFindings = board.findings.filter((finding) => finding.severity === 'high').length

  return (
    <div className="py-12">
      <Container size="wide" className="flex flex-col gap-8">
        <header className="flex flex-col gap-3">
          <h1 className="font-serif text-3xl font-semibold text-[var(--color-ink)]">Projects</h1>
          <p className="text-sm text-[var(--color-ink-muted)]">
            {plural(openTodos, 'open todo')} · {plural(board.findings.length, 'review finding')}
            {highFindings > 0 && <span className="text-[var(--color-accent)]"> · {highFindings} high</span>}
          </p>
          <p className="text-xs text-[var(--color-ink-faint)]">
            Checked {ago(board.factsCheckedAt)} · reviewed {ago(board.reviewedAt)} · from private/projects.json, local only ·{' '}
            <Link href="/architecture" className="underline underline-offset-2 hover:text-[var(--color-accent)]">
              Architecture
            </Link>
          </p>
          {board.reviewSummary && <p className="max-w-[68ch] text-sm text-[var(--color-ink)]">{board.reviewSummary}</p>}
          {active.length > 1 && (
            <nav aria-label="Projects" className="flex flex-wrap gap-2">
              {active.map((project) => (
                <a
                  key={project.slug}
                  href={`#${project.slug}`}
                  className="rounded-full border border-[var(--color-border)] px-3 py-1 text-sm text-[var(--color-ink-muted)] hover:text-[var(--color-accent)]"
                >
                  {project.name}
                </a>
              ))}
            </nav>
          )}
        </header>

        <div className="grid gap-5 lg:grid-cols-2">
          {active.map((project) => (
            <ProjectCard key={project.slug} project={project} board={board} />
          ))}
        </div>

        {resting.length > 0 && (
          <details className="flex flex-col gap-4">
            <summary className="cursor-pointer text-sm text-[var(--color-ink-muted)] hover:text-[var(--color-accent)]">
              Paused and archived · {resting.length}
            </summary>
            <div className="mt-4 grid gap-5 lg:grid-cols-2">
              {resting.map((project) => (
                <ProjectCard key={project.slug} project={project} board={board} />
              ))}
            </div>
          </details>
        )}
      </Container>
    </div>
  )
}
