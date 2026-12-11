// 기수 설정 폼의 활동 파트 줄 목록 상태와 검사 순수 함수

export interface GenerationPart {
  key: string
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

export function isSameGenerationParts(
  a: readonly GenerationPart[],
  b: readonly GenerationPart[],
): boolean {
  return (
    a.length === b.length &&
    a.every((part, index) => part.name === b[index]?.name)
  )
}

export function formatGenerationPartNumber(index: number): string {
  return String(index + 1).padStart(2, "0")
}
