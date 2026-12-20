import {
  type Generation,
  type GenerationActivityPart,
  type GenerationCreateInput,
  type GenerationCreationEligibility,
  type GenerationDetail,
  type GenerationInput,
  type GenerationPartChanges,
  type GenerationUpdateInput,
  type RecruitingPeriodInput,
} from "./generation.types"
import { isWithinMaxRecruitingDays, toKstIsoString } from "./generationPeriod"

// 기수 목록·생성·상세·수정·삭제 mock (VITE_API_MOCK=true).
// 처음 목록의 id는 기수 번호와 같고, 새로 만든 기수는 번호와 상관없는 id를 받는다.
// 기수 번호는 수정할 수 있어 id로 쓰면 수정 뒤 만든 기수와 id가 겹친다. 실제 id(gisuId)와도 이어지지 않는다.
// 수정·삭제 가능 여부는 서버처럼 지금 시각(Date.now())과 공식 리크루팅 기간으로 계산한다.
// 처음 예시 기수는 모두 지난 기수라 읽기 전용이고, 새로 만든 기수만 고칠 수 있다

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
    active: false,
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

// 기수별 공식 리크루팅 기간. 목록 응답에는 없고 상세에만 있어 따로 둔다. 처음 예시 기수는 기간이 없다
const NO_RECRUITING_PERIOD: RecruitingPeriodInput = {
  recruitingStartDate: "",
  recruitingStartTime: "",
  recruitingEndDate: "",
  recruitingEndTime: "",
}
const recruitingPeriodByGisuId = new Map<string, RecruitingPeriodInput>()

// 서버의 RECRUITING-0600(빈 이름, 같은 기수 안의 중복 이름)을 흉내 낸다
function hasInvalidPartNames(names: readonly string[]): boolean {
  return names.includes("") || new Set(names).size !== names.length
}

const DAY_MS = 24 * 60 * 60 * 1000
// 가장 최근 기수의 활동 종료일 50일 전부터 새 기수를 만들 수 있다 (Figma 2656:148683)
const CREATION_OPEN_DAYS = 50

function toMs(date: string, time: string, boundary: "start" | "end"): number {
  return Date.parse(toKstIsoString(date, time, boundary))
}

function isRecruitingSet(date: string, time: string): boolean {
  return date !== "" && time !== ""
}

// 서버의 ORGANIZATION-0107을 흉내 낸다. 둘 다 비면 통과, 하나만 있으면 거절한다.
// 시작이 종료보다 앞이고, 종료가 활동 시작보다 앞이며, 한국 날짜로 포함해 25일 이내여야 한다
function isValidRecruitingPeriod(
  activity: GenerationInput,
  recruiting: RecruitingPeriodInput,
): boolean {
  const hasStart = isRecruitingSet(
    recruiting.recruitingStartDate,
    recruiting.recruitingStartTime,
  )
  const hasEnd = isRecruitingSet(
    recruiting.recruitingEndDate,
    recruiting.recruitingEndTime,
  )
  if (!hasStart && !hasEnd) return true
  if (!hasStart || !hasEnd) return false
  const start = toMs(
    recruiting.recruitingStartDate,
    recruiting.recruitingStartTime,
    "start",
  )
  const end = toMs(
    recruiting.recruitingEndDate,
    recruiting.recruitingEndTime,
    "end",
  )
  const activityStart = toMs(activity.startDate, activity.startTime, "start")
  return (
    start < end &&
    end < activityStart &&
    isWithinMaxRecruitingDays(
      recruiting.recruitingStartDate,
      recruiting.recruitingEndDate,
    )
  )
}

// 서버 권한 계산을 같은 식으로 흉내 낸다 (관리 권한은 있는 것으로 본다).
// 설정은 공식 리크루팅 종료(없으면 활동 종료)에 닫히고, 삭제는 공식 리크루팅 시작(없으면 활동 종료) 전까지다
function getMockAccess(
  item: Generation,
  recruiting: RecruitingPeriodInput,
  nowMs: number,
) {
  const hasRecruiting = isRecruitingSet(
    recruiting.recruitingStartDate,
    recruiting.recruitingStartTime,
  )
  const recruitingStartMs = hasRecruiting
    ? toMs(
        recruiting.recruitingStartDate,
        recruiting.recruitingStartTime,
        "start",
      )
    : null
  const settingsEndMs = isRecruitingSet(
    recruiting.recruitingEndDate,
    recruiting.recruitingEndTime,
  )
    ? toMs(recruiting.recruitingEndDate, recruiting.recruitingEndTime, "end")
    : toMs(item.endDate, item.endTime, "end")
  const open = nowMs < settingsEndMs
  const canEdit = open && (recruitingStartMs !== null || !item.active)
  const beforeRecruiting =
    recruitingStartMs === null || nowMs < recruitingStartMs
  return {
    canEdit,
    canEditRecruitingStart: canEdit && beforeRecruiting,
    canEditParts: open,
    canDeleteParts: open && recruitingStartMs !== null && beforeRecruiting,
    canDelete:
      nowMs < (recruitingStartMs ?? toMs(item.endDate, item.endTime, "end")),
  }
}

export class GenerationCreateError extends Error {}
// status와 code가 있으면 errors.ts가 서버 오류와 같은 방식으로 읽는다.
// 화면이 code로 폼을 되돌릴지 정하므로 잠금 때문에 거절할 때는 서버와 같은 값을 넣는다
export class GenerationUpdateError extends Error {
  readonly status?: number
  readonly code?: string

  constructor(message: string, server?: { status: number; code: string }) {
    super(message)
    this.status = server?.status
    this.code = server?.code
  }
}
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

// 서버의 creation-eligibility를 흉내 낸다. 번호가 가장 큰 기수의 활동 종료일 50일 전 0시(한국 시간)부터 만들 수 있다.
// 기수가 없으면 막을 기준이 없어 만들 수 있다
export function getMockCreationEligibility(
  nowMs = Date.now(),
): GenerationCreationEligibility {
  const last = sampleGenerations.reduce<Generation | undefined>(
    (max, item) =>
      max === undefined || Number(item.generation) > Number(max.generation)
        ? item
        : max,
    undefined,
  )
  if (!last) return { canCreate: true, creatableAt: null }
  const creatableMs =
    Date.parse(toKstIsoString(last.endDate, "00:00")) -
    CREATION_OPEN_DAYS * DAY_MS
  return {
    canCreate: nowMs >= creatableMs,
    creatableAt: new Date(creatableMs).toISOString().replace(".000Z", "Z"),
  }
}

export function createMockGeneration(input: GenerationCreateInput): Generation {
  const {
    parts = [],
    recruitingStartDate,
    recruitingStartTime,
    recruitingEndDate,
    recruitingEndTime,
    ...info
  } = input
  const recruiting = {
    recruitingStartDate,
    recruitingStartTime,
    recruitingEndDate,
    recruitingEndTime,
  }
  if (!getMockCreationEligibility().canCreate)
    throw new GenerationCreateError("아직 새 기수를 생성할 수 없어요.")
  if (hasGeneration(info.generation))
    throw new GenerationCreateError("이미 있는 기수예요.")
  // 생성할 때는 공식 리크루팅 기간이 필수다
  if (
    !isRecruitingSet(recruitingStartDate, recruitingStartTime) ||
    !isRecruitingSet(recruitingEndDate, recruitingEndTime) ||
    !isValidRecruitingPeriod(info, recruiting)
  )
    throw new GenerationCreateError("공식 리크루팅 기간을 확인해주세요.")
  const names = parts.map((name) => name.trim())
  if (hasInvalidPartNames(names))
    throw new GenerationCreateError("활동 파트 이름을 확인해주세요.")
  createdCount += 1
  const created = { ...info, id: `created-${createdCount}`, active: false }
  sampleGenerations = [...sampleGenerations, created]
  recruitingPeriodByGisuId.set(created.id, recruiting)
  samplePartsByGisuId.set(created.id, names.map(createSamplePart))
  return created
}

export function getMockGenerationDetail(id: string): GenerationDetail {
  const found = sampleGenerations.find((item) => item.id === id)
  if (!found) throw new GenerationNotFoundError("기수를 찾을 수 없어요.")
  const recruiting = recruitingPeriodByGisuId.get(id) ?? NO_RECRUITING_PERIOD
  return {
    ...found,
    ...recruiting,
    ...getMockAccess(found, recruiting, Date.now()),
    parts: (samplePartsByGisuId.get(id) ?? []).map((part) => ({ ...part })),
  }
}

// 파트 변경을 반영한 목록. 한 요청 안에서 두 파트의 이름을 맞바꿀 수 있어 최종 이름으로 검사한다.
// 새 파트는 검사를 모두 통과한 뒤에 partId를 받는다
function applySamplePartChanges(
  id: string,
  { renamed, added, deletedIds }: GenerationPartChanges,
  access: ReturnType<typeof getMockAccess>,
): GenerationActivityPart[] {
  if (!access.canEditParts)
    throw new GenerationUpdateError("활동 파트를 수정할 수 없어요.", {
      status: 409,
      code: "ORGANIZATION-0109",
    })
  const stored = samplePartsByGisuId.get(id) ?? []
  const storedIds = new Set(stored.map((part) => part.partId))
  if (
    renamed.some((part) => !storedIds.has(part.partId)) ||
    deletedIds.some((partId) => !storedIds.has(partId))
  )
    throw new GenerationUpdateError("없는 활동 파트예요.", {
      status: 404,
      code: "RECRUITING-0601",
    })
  // 같은 파트를 이름 변경과 삭제에 함께 담을 수 없다 (RECRUITING-0603)
  if (renamed.some((part) => deletedIds.includes(part.partId)))
    throw new GenerationUpdateError("같은 활동 파트를 고치면서 지울 수 없어요.")
  if (deletedIds.length > 0 && !access.canDeleteParts)
    throw new GenerationUpdateError("활동 파트를 지울 수 없어요.", {
      status: 409,
      code: "RECRUITING-0602",
    })
  const nameById = new Map(
    renamed.map((part) => [part.partId, part.name.trim()]),
  )
  const kept = stored
    .filter((part) => !deletedIds.includes(part.partId))
    .map((part) => ({ ...part, name: nameById.get(part.partId) ?? part.name }))
  const addedNames = added.map((name) => name.trim())
  if (
    nameById.size !== renamed.length ||
    hasInvalidPartNames([...kept.map((part) => part.name), ...addedNames])
  )
    throw new GenerationUpdateError("활동 파트 이름을 확인해주세요.")
  return [...kept, ...addedNames.map(createSamplePart)]
}

export function updateMockGeneration(
  id: string,
  { info, parts }: GenerationUpdateInput,
): Generation {
  const found = sampleGenerations.find((item) => item.id === id)
  if (!found) throw new GenerationUpdateError("없는 기수예요.")
  const savedRecruiting =
    recruitingPeriodByGisuId.get(id) ?? NO_RECRUITING_PERIOD
  const access = getMockAccess(found, savedRecruiting, Date.now())
  // 서버처럼 하나라도 거절되면 아무것도 바꾸지 않도록 검사를 모두 마친 뒤 반영한다
  let updated = found
  let recruiting = savedRecruiting
  if (info) {
    if (!access.canEdit)
      throw new GenerationUpdateError("기수 정보를 수정할 수 없어요.", {
        status: 409,
        // 설정이 아직 열려 있으면(파트는 고칠 수 있으면) 운영 중이라서, 아니면 종료돼서 막힌 것이다
        code: access.canEditParts ? "ORGANIZATION-0101" : "ORGANIZATION-0109",
      })
    if (hasGeneration(info.generation, id))
      throw new GenerationUpdateError("이미 있는 기수예요.")
    const hasStart = isRecruitingSet(
      info.recruitingStartDate ?? "",
      info.recruitingStartTime ?? "",
    )
    const hasEnd = isRecruitingSet(
      info.recruitingEndDate ?? "",
      info.recruitingEndTime ?? "",
    )
    // 서버는 시작된 리크루팅의 시작 시각이 달라질 때만 거절한다 (ORGANIZATION-0108).
    // mock은 화면이 시작 시각을 빼고 보내는지 드러나도록 보내기만 해도 거절한다
    if (hasStart && !access.canEditRecruitingStart)
      throw new GenerationUpdateError(
        "공식 리크루팅 시작 일시는 수정할 수 없어요.",
        { status: 409, code: "ORGANIZATION-0108" },
      )
    const {
      recruitingStartDate,
      recruitingStartTime,
      recruitingEndDate,
      recruitingEndTime,
      ...activity
    } = info
    updated = { ...found, ...activity }
    recruiting = {
      ...savedRecruiting,
      ...(hasStart && {
        recruitingStartDate: recruitingStartDate ?? "",
        recruitingStartTime: recruitingStartTime ?? "",
      }),
      ...(hasEnd && {
        recruitingEndDate: recruitingEndDate ?? "",
        recruitingEndTime: recruitingEndTime ?? "",
      }),
    }
    if (!isValidRecruitingPeriod(updated, recruiting))
      throw new GenerationUpdateError("공식 리크루팅 기간을 확인해주세요.")
  }
  const nextParts = parts
    ? applySamplePartChanges(id, parts, access)
    : undefined
  sampleGenerations = sampleGenerations.map((item) =>
    item.id === id ? updated : item,
  )
  recruitingPeriodByGisuId.set(id, recruiting)
  if (nextParts) samplePartsByGisuId.set(id, nextParts)
  return updated
}

export function removeMockGeneration(id: string): void {
  const found = sampleGenerations.find((item) => item.id === id)
  if (!found) throw new GenerationNotFoundError("기수를 찾을 수 없어요.")
  const recruiting = recruitingPeriodByGisuId.get(id) ?? NO_RECRUITING_PERIOD
  // 확인 모달을 연 사이 리크루팅이 시작될 수 있어 지우는 시점의 권한으로 다시 검사한다
  if (!getMockAccess(found, recruiting, Date.now()).canDelete)
    throw new GenerationUpdateError("기수를 삭제할 수 없어요.", {
      status: 409,
      code: isRecruitingSet(
        recruiting.recruitingStartDate,
        recruiting.recruitingStartTime,
      )
        ? "ORGANIZATION-0111"
        : "ORGANIZATION-0106",
    })
  sampleGenerations = sampleGenerations.filter((item) => item.id !== id)
  samplePartsByGisuId.delete(id)
  recruitingPeriodByGisuId.delete(id)
}
