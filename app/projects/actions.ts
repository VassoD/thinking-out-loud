'use server'

import { revalidatePath } from 'next/cache'
import { acceptFinding, addTodo, deleteTodo, dismissFinding, setTodoDone } from '@/lib/projects'

const SLUG_PATTERN = /^[a-z0-9-]{1,60}$/
const FINDING_ID_PATTERN = /^[a-z0-9-]{1,60}\/[a-z0-9:._-]{1,120}$/

async function saved(result: Promise<boolean>): Promise<boolean> {
  const ok = await result
  if (ok) revalidatePath('/projects')
  return ok
}

export async function addProjectTodo(project: string, text: string): Promise<boolean> {
  if (!SLUG_PATTERN.test(project)) return false
  return saved(addTodo(project, text))
}

export async function toggleProjectTodo(todoId: string, done: boolean): Promise<boolean> {
  return saved(setTodoDone(todoId, done))
}

export async function removeProjectTodo(todoId: string): Promise<boolean> {
  return saved(deleteTodo(todoId))
}

export async function acceptProjectFinding(findingId: string): Promise<boolean> {
  if (!FINDING_ID_PATTERN.test(findingId)) return false
  return saved(acceptFinding(findingId))
}

export async function dismissProjectFinding(findingId: string): Promise<boolean> {
  if (!FINDING_ID_PATTERN.test(findingId)) return false
  return saved(dismissFinding(findingId))
}
