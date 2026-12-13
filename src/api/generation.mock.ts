import {
  type Generation,
  type GenerationActivityPart,
  type GenerationCreateInput,
  type GenerationDetail,
  type GenerationUpdateInput,
} from "./generation.types"

// 기수 목록·생성·상세·수정·삭제 mock (VITE_API_MOCK=true).
// 처음 목록의 id는 기수 번호와 같고, 새로 만든 기수는 번호와 상관없는 id를 받는다.
// 기수 번호는 수정할 수 있어 id로 쓰면 수정 뒤 만든 기수와 id가 겹친다. 실제 id(gisuId)와도 이어지지 않는다

// 화면 확인용 예시 값. 상반기 기수는 3~8월, 하반기 기수는 9월~다음 해 2월로 둔다
function createSampleGeneration(generation: number): Generation {
  const year = 2021 + Math.floor((generation - 1) / 2)
  const isFirstHalf = generation % 2 === 1
  return {
    id: String(generation),
    generation: String(generation),
    startDate: isFirstHalf ? `${year}-03-01` : `${year}-09-01`,
    startTime: "00:00",
    endDate: isFirstHalf ? `${year}-08-31` : `${year + 1}-02-28`,
    endTime: "23:59",
  }
}

// 생성·삭제가 목록에 바로 보이도록 모듈 안에 들고 있는다. 새로고침하면 처음 값으로 돌아간다
let sampleGenerations: Generation[] = Array.from({ length: 11 }, (_, index) =>
  createSampleGeneration(11 - index),
)
let createdCount = 0

// 기수별 활동 파트. partId는 서버(Long)처럼 숫자 문자열로 준다
const SAMPLE_PART_NAMES = ["PM", "Design", "Web", "Android"]
let createdPartCount = 0

function createSamplePart(name: string): GenerationActivityPart {
  createdPartCount += 1
  return { partId: String(createdPartCount), name }
}

const samplePartsByGisuId = new Map<string, GenerationActivityPart[]>(
  sampleGenerations.map((item) => [
    item.id,
    SAMPLE_PART_NAMES.map(createSamplePart),
  ]),
)

// 서버의 RECRUITING-0600(빈 이름, 같은 기수 안의 중복 이름)을 흉내 낸다
function hasInvalidPartNames(names: readonly string[]): boolean {
  return names.includes("") || new Set(names).size !== names.length
}

export class GenerationCreateError extends Error {}
export class GenerationUpdateError extends Error {}
// 서버 404 ORGANIZATION-0020(기수 없음)에 해당한다
export class GenerationNotFoundError extends Error {}

// 서버가 거절하는 경우(이미 있는 기수 번호)를 mock에서는 같은 기수 번호로 흉내 낸다. exceptId는 수정 중인 자기 자신
function hasGeneration(generation: string, exceptId?: string): boolean {
  return sampleGenerations.some(
    (item) => item.generation === generation && item.id !== exceptId,
  )
}

export function listMockGenerations(): Generation[] {
  return [...sampleGenerations].sort(
    (a, b) => Number(b.generation) - Number(a.generation),
  )
}

export function createMockGeneration(input: GenerationCreateInput): Generation {
  const { parts = [], ...info } = input
  if (hasGeneration(info.generation))
    throw new GenerationCreateError("이미 있는 기수예요.")
  const names = parts.map((name) => name.trim())
  if (hasInvalidPartNames(names))
    throw new GenerationCreateError("활동 파트 이름을 확인해주세요.")
  createdCount += 1
  const created = { ...info, id: `created-${createdCount}` }
  sampleGenerations = [...sampleGenerations, created]
  samplePartsByGisuId.set(created.id, names.map(createSamplePart))
  return created
}

// mock에서는 모든 기수를 수정·삭제할 수 있는 비활성 기수로 보여 준다
export function getMockGenerationDetail(id: string): GenerationDetail {
  const found = sampleGenerations.find((item) => item.id === id)
  if (!found) throw new GenerationNotFoundError("기수를 찾을 수 없어요.")
  return {
    ...found,
    active: false,
    canEdit: true,
    canEditParts: true,
    canDelete: true,
    parts: (samplePartsByGisuId.get(id) ?? []).map((part) => ({ ...part })),
  }
}

// 파트 이름 변경을 반영한 목록. 한 요청 안에서 두 파트의 이름을 맞바꿀 수 있어 최종 이름으로 검사한다
function renameSampleParts(
  id: string,
  renames: readonly GenerationActivityPart[],
): GenerationActivityPart[] {
  const stored = samplePartsByGisuId.get(id) ?? []
  const storedIds = new Set(stored.map((part) => part.partId))
  const nameById = new Map(
    renames.map((part) => [part.partId, part.name.trim()]),
  )
  if (renames.some((part) => !storedIds.has(part.partId)))
    throw new GenerationUpdateError("없는 활동 파트예요.")
  const renamed = stored.map((part) => ({
    ...part,
    name: nameById.get(part.partId) ?? part.name,
  }))
  if (
    nameById.size !== renames.length ||
    hasInvalidPartNames(renamed.map((part) => part.name))
  )
    throw new GenerationUpdateError("활동 파트 이름을 확인해주세요.")
  return renamed
}

export function updateMockGeneration(
  id: string,
  { info, parts }: GenerationUpdateInput,
): Generation {
  const found = sampleGenerations.find((item) => item.id === id)
  if (!found) throw new GenerationUpdateError("없는 기수예요.")
  if (info && hasGeneration(info.generation, id))
    throw new GenerationUpdateError("이미 있는 기수예요.")
  // 서버처럼 하나라도 거절되면 아무것도 바꾸지 않도록 검사를 모두 마친 뒤 반영한다
  const renamed = parts ? renameSampleParts(id, parts) : undefined
  const updated = info ? { ...info, id } : found
  sampleGenerations = sampleGenerations.map((item) =>
    item.id === id ? updated : item,
  )
  if (renamed) samplePartsByGisuId.set(id, renamed)
  return updated
}

// 되돌리기는 삭제 요청을 늦춰 보내는 방식(generationDeleteQueue.ts)이라 복구 mock은 두지 않는다
export function removeMockGeneration(id: string): void {
  sampleGenerations = sampleGenerations.filter((item) => item.id !== id)
  samplePartsByGisuId.delete(id)
}
