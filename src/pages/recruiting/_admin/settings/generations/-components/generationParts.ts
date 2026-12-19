// 기수 설정 폼의 활동 파트 줄 목록 상태와 검사 순수 함수
import {
  type GenerationActivityPart,
  type GenerationPartChanges,
} from "@/api/generation.types"

export interface GenerationPart {
  key: string
  // 서버에 등록된 파트의 ID. 화면에서 새로 더한 줄에는 없다
  partId?: string
  name: string
}

// Figma 2524:140396 새 기수 생성 빈 상태는 빈 줄 4개로 시작한다
export const INITIAL_CREATE_PART_COUNT = 4

let partKeySequence = 0

function createPartKey(): string {
  partKeySequence += 1
  return `generation-part-${partKeySequence}`
}

export function createInitialGenerationParts(count: number): GenerationPart[] {
  if (count <= 0) return []
  return Array.from({ length: count }, () => ({
    key: createPartKey(),
    name: "",
  }))
}

export function fromServerGenerationParts(
  parts: readonly GenerationActivityPart[],
): GenerationPart[] {
  return parts.map((part) => ({
    key: part.partId,
    partId: part.partId,
    name: part.name,
  }))
}

// 저장한 값과 달라진 점을 돌려준다. 바뀐 것이 없으면 undefined다.
// 저장된 줄은 partId로 짝을 지어 이름이 달라졌으면 renamed, 현재 목록에 없으면 deletedIds에 담고,
// partId가 없는 줄은 새 파트라서 이름을 added에 담는다.
// 두 파트의 이름을 맞바꾸면 둘 다 renamed에 담겨 한 요청으로 간다
export function getGenerationPartChanges(
  current: readonly GenerationPart[],
  saved: readonly GenerationPart[],
): GenerationPartChanges | undefined {
  const savedNames = new Map(
    saved.flatMap(({ partId, name }) =>
      partId === undefined ? [] : [[partId, name.trim()] as const],
    ),
  )
  const currentIds = new Set(current.flatMap((part) => part.partId ?? []))
  const renamed: GenerationActivityPart[] = []
  const added: string[] = []
  for (const { partId, name } of current) {
    const trimmed = name.trim()
    if (partId === undefined) added.push(trimmed)
    else if (savedNames.has(partId) && trimmed !== savedNames.get(partId))
      renamed.push({ partId, name: trimmed })
  }
  const deletedIds = [...savedNames.keys()].filter(
    (partId) => !currentIds.has(partId),
  )
  return renamed.length + added.length + deletedIds.length > 0
    ? { renamed, added, deletedIds }
    : undefined
}

// 서버가 앞뒤 공백을 빼고 저장하므로 저장한 뒤 폼 값도 같게 맞춘다
export function normalizeGenerationPartNames(
  parts: readonly GenerationPart[],
): GenerationPart[] {
  return parts.map((part) => ({ ...part, name: part.name.trim() }))
}

export function appendGenerationPart(
  parts: readonly GenerationPart[],
): GenerationPart[] {
  return [...parts, { key: createPartKey(), name: "" }]
}

export function removeGenerationPart(
  parts: readonly GenerationPart[],
  key: string,
): GenerationPart[] {
  return parts.filter((part) => part.key !== key)
}

export function renameGenerationPart(
  parts: readonly GenerationPart[],
  key: string,
  name: string,
): GenerationPart[] {
  return parts.map((part) => (part.key === key ? { ...part, name } : part))
}

// 앞뒤 공백을 뺀 값이 비어 있는 파트 줄의 key를 돌려준다
export function getEmptyGenerationPartKeys(
  parts: readonly GenerationPart[],
): string[] {
  return parts.filter((part) => part.name.trim() === "").map((part) => part.key)
}

// 앞뒤 공백만 다른 이름은 같게 본다. 보낼 것이 없는데 저장이 켜지지 않게 한다.
// 저장된 줄을 지우고 같은 이름을 새로 더한 경우도 바뀐 것이라서 partId도 함께 견준다
export function isSameGenerationParts(
  a: readonly GenerationPart[],
  b: readonly GenerationPart[],
): boolean {
  return (
    a.length === b.length &&
    a.every(
      (part, index) =>
        part.name.trim() === b[index]?.name.trim() &&
        part.partId === b[index]?.partId,
    )
  )
}

// 방금 저장한 새 파트의 partId를 이름으로 찾아 붙인다. PATCH 응답에는 새 파트의 partId가 없어서
// 상세를 다시 받은 뒤에야 알 수 있다. 이름은 기수 안에서 유일하다.
// 상세가 아직 오래된 값일 때 엉뚱한 파트에 붙지 않도록 이미 쓰는 partId와 방금 지운 partId는 후보에서 뺀다
// (지운 파트와 같은 이름을 새로 더한 경우). 아직 partId가 없는 줄 중 하나라도 찾지 못하면 undefined다.
// 반환값은 줄 key → partId다
export function findPartIdsByName(
  saved: readonly GenerationPart[],
  serverParts: readonly GenerationActivityPart[],
  excludedIds: ReadonlySet<string>,
): Map<string, string> | undefined {
  const taken = new Set([
    ...excludedIds,
    ...saved.flatMap((p) => p.partId ?? []),
  ])
  const idByName = new Map(
    serverParts
      .filter((part) => !taken.has(part.partId))
      .map((part) => [part.name, part.partId]),
  )
  const links = new Map<string, string>()
  for (const part of saved) {
    if (part.partId !== undefined) continue
    const partId = idByName.get(part.name.trim())
    if (partId === undefined) return undefined
    links.set(part.key, partId)
  }
  return links
}

// links에 있는 key의 줄에 partId를 붙인다. 이름은 그대로 두어 요청 중에 더 고친 값을 덮지 않는다
export function linkGenerationPartIds(
  parts: readonly GenerationPart[],
  links: ReadonlyMap<string, string>,
): GenerationPart[] {
  return parts.map((part) => {
    const partId = links.get(part.key)
    return part.partId === undefined && partId !== undefined
      ? { ...part, partId }
      : part
  })
}

export function formatGenerationPartNumber(index: number): string {
  return String(index + 1).padStart(2, "0")
}
