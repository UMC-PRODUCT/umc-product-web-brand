import { type Curriculum, type Mission, type Workbook } from "./curriculumTypes"

const NEW_WORKBOOK_MISSION_COUNT = 3

function createId() {
  return crypto.randomUUID()
}

function createEmptyMission(): Mission {
  return { id: createId(), serverId: null, title: "" }
}

export function createEmptyCurriculum(): Curriculum {
  return { id: createId(), serverId: null, title: "", workbooks: [] }
}

export function createEmptyWorkbook(): Workbook {
  return {
    id: createId(),
    serverId: null,
    title: "",
    missions: Array.from(
      { length: NEW_WORKBOOK_MISSION_COUNT },
      createEmptyMission,
    ),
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
