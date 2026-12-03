import { type Curriculum, type Workbook } from "./curriculumTypes"

const NEW_WORKBOOK_MISSION_COUNT = 3

function createId() {
  return crypto.randomUUID()
}

export function createEmptyCurriculum(): Curriculum {
  return { id: createId(), title: "", workbooks: [] }
}

export function createEmptyWorkbook(): Workbook {
  return {
    id: createId(),
    title: "",
    missions: Array.from({ length: NEW_WORKBOOK_MISSION_COUNT }, () => ({
      id: createId(),
      title: "",
    })),
  }
}

export function updateById<T extends { id: string }>(
  items: readonly T[],
  id: string,
  update: (item: T) => T,
): T[] {
  return items.map((item) => (item.id === id ? update(item) : item))
}

export function removeById<T extends { id: string }>(
  items: readonly T[],
  id: string,
): T[] {
  return items.filter((item) => item.id !== id)
}

export function insertAt<T>(items: readonly T[], index: number, item: T): T[] {
  return [...items.slice(0, index), item, ...items.slice(index)]
}
