// 기수 설정 폼의 활동 파트 줄 목록 상태와 검사 순수 함수
import { type GenerationActivityPart } from "@/api/generation.types"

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

// 저장한 값과 이름이 달라진 파트만 돌려준다. 두 파트의 이름을 맞바꾸면 둘 다 담겨 한 요청으로 간다
export function getChangedGenerationPartRenames(
  current: readonly GenerationPart[],
  saved: readonly GenerationPart[],
): GenerationActivityPart[] {
  const savedNames = new Map(
    saved.map((part) => [part.partId, part.name.trim()]),
  )
  return current.flatMap(({ partId, name }) => {
    const trimmed = name.trim()
    return partId === undefined || trimmed === savedNames.get(partId)
      ? []
      : [{ partId, name: trimmed }]
  })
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

// 앞뒤 공백만 다른 이름은 같게 본다. 보낼 것이 없는데 저장이 켜지지 않게 한다
export function isSameGenerationParts(
  a: readonly GenerationPart[],
  b: readonly GenerationPart[],
): boolean {
  return (
    a.length === b.length &&
    a.every((part, index) => part.name.trim() === b[index]?.name.trim())
  )
}

export function formatGenerationPartNumber(index: number): string {
  return String(index + 1).padStart(2, "0")
}
