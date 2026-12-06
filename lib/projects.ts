import { randomBytes } from 'crypto'
import { promises as fs } from 'fs'
import path from 'path'

// All gitignored. projects.json is yours (written by this page); the other two are written by
// private/tools/review_projects.py (launchd agent fyi.vassi.project-review) and only read here.
const PRIVATE_DIR = path.join(process.cwd(), 'private')
const PROJECTS_FILE = path.join(PRIVATE_DIR, 'projects.json')
const FACTS_FILE = path.join(PRIVATE_DIR, 'project-facts.json')
const REVIEW_FILE = path.join(PRIVATE_DIR, 'project-review.json')

export const PROJECT_STATUSES = ['active', 'paused', 'archived'] as const
export type ProjectStatus = (typeof PROJECT_STATUSES)[number]
export const SEVERITIES = ['high', 'medium', 'low'] as const
export type Severity = (typeof SEVERITIES)[number]

export interface Project {
  slug: string
  name: string
  path: string
  status: ProjectStatus
  note?: string
}

export interface Todo {
  id: string
  project: string
  text: string
  done: boolean
  createdAt: string
  doneAt?: string
  fromFinding?: string
}

interface ProjectsData {
  projects: Project[]
  todos: Todo[]
  dismissed: string[]
}

export interface OutdatedPackage {
  dir: string
  name: string
  current: string | null
  latest: string
  major: boolean
}

export interface ProjectFacts {
  checkedAt: string
  error?: string
  lastCommit?: { date: string; subject: string }
  uncommitted?: number
  github?: {
    repo: string
    ci?: { conclusion: string; status: string; workflowName: string; url: string }
    openPullRequests?: number
    myPullRequests?: { number: number; title: string; url: string; isDraft: boolean }[]
  }
  outdated: OutdatedPackage[]
  vulnerabilities?: { critical: number; high: number; moderate: number; low: number }
  notes: string[]
}

export interface Finding {
  id: string
  project: string
  severity: Severity
  kind: string
  title: string
  detail: string
  evidence: string
  suggestedTodo: string | null
  todoId: string | null
  firstSeenAt: string
}

export interface Board {
  projects: Project[]
  todos: Todo[]
  findings: Finding[]
  factsBySlug: Record<string, ProjectFacts>
  factsCheckedAt?: string
  reviewedAt?: string
  reviewSummary?: string
  writable: boolean
}

const TODO_ID_PATTERN = /^t-[a-f0-9]{8}$/
const MAX_TODO_LENGTH = 500

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isString(value: unknown): value is string {
  return typeof value === 'string'
}

async function readJson(file: string): Promise<Record<string, unknown> | null> {
  try {
    const parsed: unknown = JSON.parse(await fs.readFile(file, 'utf8'))
    return isRecord(parsed) ? parsed : null
  } catch {
    return null
  }
}

function toProject(value: unknown): Project | null {
  if (!isRecord(value) || !isString(value.slug) || !isString(value.name) || !isString(value.path)) return null
  const status = (PROJECT_STATUSES as readonly unknown[]).includes(value.status) ? (value.status as ProjectStatus) : 'active'
  return { slug: value.slug, name: value.name, path: value.path, status, note: isString(value.note) ? value.note : undefined }
}

function toTodo(value: unknown): Todo | null {
  if (!isRecord(value) || !isString(value.id) || !isString(value.project) || !isString(value.text) || !isString(value.createdAt)) return null
  return {
    id: value.id,
    project: value.project,
    text: value.text,
    done: value.done === true,
    createdAt: value.createdAt,
    doneAt: isString(value.doneAt) ? value.doneAt : undefined,
    fromFinding: isString(value.fromFinding) ? value.fromFinding : undefined,
  }
}

function toFinding(value: unknown): Finding | null {
  if (!isRecord(value) || !isString(value.id) || !isString(value.project) || !isString(value.title)) return null
  if (!(SEVERITIES as readonly unknown[]).includes(value.severity)) return null
  return {
    id: value.id,
    project: value.project,
    severity: value.severity as Severity,
    kind: isString(value.kind) ? value.kind : 'other',
    title: value.title,
    detail: isString(value.detail) ? value.detail : '',
    evidence: isString(value.evidence) ? value.evidence : '',
    suggestedTodo: isString(value.suggestedTodo) ? value.suggestedTodo : null,
    todoId: isString(value.todoId) ? value.todoId : null,
    firstSeenAt: isString(value.firstSeenAt) ? value.firstSeenAt : '',
  }
}

function compact<T>(values: unknown, convert: (value: unknown) => T | null): T[] {
  return Array.isArray(values) ? values.map(convert).filter((value): value is T => value !== null) : []
}

async function readProjectsData(): Promise<{ raw: Record<string, unknown>; data: ProjectsData } | null> {
  const raw = await readJson(PROJECTS_FILE)
  if (!raw) return null
  return {
    raw,
    data: {
      projects: compact(raw.projects, toProject),
      todos: compact(raw.todos, toTodo),
      dismissed: Array.isArray(raw.dismissed) ? raw.dismissed.filter(isString) : [],
    },
  }
}

/** Writes only happen on your machine: on the deployed site the private files do not exist. */
export function canWrite(): boolean {
  return process.env.NODE_ENV !== 'production'
}

export async function readBoard(): Promise<Board | null> {
  const [projectsData, facts, review] = await Promise.all([readProjectsData(), readJson(FACTS_FILE), readJson(REVIEW_FILE)])
  if (!projectsData) return null
  const { data } = projectsData
  const dismissed = new Set(data.dismissed)
  const openTodoIds = new Set(data.todos.filter((todo) => !todo.done).map((todo) => todo.id))
  const adopted = new Set(data.todos.map((todo) => todo.fromFinding).filter(isString))
  const findings = compact(review?.findings, toFinding).filter(
    (finding) =>
      !dismissed.has(finding.id) &&
      !adopted.has(finding.id) &&
      (finding.kind !== 'todo-done' || (finding.todoId !== null && openTodoIds.has(finding.todoId)))
  )
  const factsBySlug = isRecord(facts?.projects) ? (facts.projects as Record<string, ProjectFacts>) : {}

  return {
    projects: data.projects,
    todos: data.todos,
    findings,
    factsBySlug,
    factsCheckedAt: isString(facts?.checkedAt) ? facts.checkedAt : undefined,
    reviewedAt: isString(review?.ranAt) ? review.ranAt : undefined,
    reviewSummary: isString(review?.summary) ? review.summary : undefined,
    writable: canWrite(),
  }
}

async function updateProjectsData(change: (data: ProjectsData) => boolean): Promise<boolean> {
  if (!canWrite()) return false
  const current = await readProjectsData()
  if (!current) return false
  if (!change(current.data)) return false
  const next = { ...current.raw, todos: current.data.todos, dismissed: current.data.dismissed }
  try {
    const temporary = `${PROJECTS_FILE}.${process.pid}.tmp`
    await fs.writeFile(temporary, `${JSON.stringify(next, null, 2)}\n`, 'utf8')
    await fs.rename(temporary, PROJECTS_FILE)
    return true
  } catch (error) {
    console.error('[projects] could not write private/projects.json', { error })
    return false
  }
}

function cleanText(text: string): string | null {
  const trimmed = text.replace(/\s+/g, ' ').trim()
  return trimmed.length > 0 && trimmed.length <= MAX_TODO_LENGTH ? trimmed : null
}

export async function addTodo(project: string, text: string, fromFinding?: string): Promise<boolean> {
  const cleaned = cleanText(text)
  if (!cleaned) return false
  return updateProjectsData((data) => {
    if (!data.projects.some((candidate) => candidate.slug === project)) return false
    data.todos.push({
      id: `t-${randomBytes(4).toString('hex')}`,
      project,
      text: cleaned,
      done: false,
      createdAt: new Date().toISOString(),
      fromFinding,
    })
    return true
  })
}

export async function setTodoDone(todoId: string, done: boolean): Promise<boolean> {
  if (!TODO_ID_PATTERN.test(todoId)) return false
  return updateProjectsData((data) => {
    const todo = data.todos.find((candidate) => candidate.id === todoId)
    if (!todo) return false
    todo.done = done
    todo.doneAt = done ? new Date().toISOString() : undefined
    return true
  })
}

export async function deleteTodo(todoId: string): Promise<boolean> {
  if (!TODO_ID_PATTERN.test(todoId)) return false
  return updateProjectsData((data) => {
    const before = data.todos.length
    data.todos = data.todos.filter((todo) => todo.id !== todoId)
    return data.todos.length < before
  })
}

export async function dismissFinding(findingId: string): Promise<boolean> {
  return updateProjectsData((data) => {
    if (data.dismissed.includes(findingId)) return false
    data.dismissed.push(findingId)
    return true
  })
}

/** Turns a review finding into one of your todos, or ticks the todo it says is done. */
export async function acceptFinding(findingId: string): Promise<boolean> {
  const review = await readJson(REVIEW_FILE)
  const finding = compact(review?.findings, toFinding).find((candidate) => candidate.id === findingId)
  if (!finding) return false
  if (finding.kind === 'todo-done' && finding.todoId) return setTodoDone(finding.todoId, true)
  return addTodo(finding.project, finding.suggestedTodo ?? finding.title, finding.id)
}
