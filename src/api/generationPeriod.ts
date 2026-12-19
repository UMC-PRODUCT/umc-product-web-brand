import {
  type CreateRecruitingGisuV2Request,
  type Generation,
  type GenerationCreateInput,
  type GenerationDetail,
  type GenerationPartChanges,
  type GenerationUpdateInput,
  type RecruitingGisuDetailV2Response,
  type RecruitingGisuV2Response,
  type UpdateRecruitingGisuV2Request,
} from "./generation.types"

// 한국 시간은 서머타임이 없어 고정 +9시간으로 계산한다. 실행 환경의 TZ와 무관하게 getUTC* 계열만 쓴다
const KST_OFFSET_MS = 9 * 60 * 60 * 1000

function pad2(value: number): string {
  return String(value).padStart(2, "0")
}

// 화면 값(한국 시간 YYYY-MM-DD + HH:mm) → 서버 Java Instant ISO 문자열(UTC Z).
// boundary="end"는 기존 서버 데이터의 종료 시각(분의 마지막 순간)과 맞추기 위해 59.999초로 보낸다
export function toKstIsoString(
  date: string,
  time: string,
  boundary: "start" | "end" = "start",
): string {
  const [year = 0, month = 1, day = 1] = date.split("-").map(Number)
  const [hour = 0, minute = 0] = time.split(":").map(Number)
  const second = boundary === "end" ? 59 : 0
  const millisecond = boundary === "end" ? 999 : 0
  const utcMs =
    Date.UTC(year, month - 1, day, hour, minute, second, millisecond) -
    KST_OFFSET_MS
  return new Date(utcMs).toISOString().replace(".000Z", "Z")
}

// 서버 ISO 시각 문자열 → 한국 시간 기준 화면 날짜(YYYY-MM-DD)와 시간(HH:mm)
export function fromIsoToKst(iso: string): { date: string; time: string } {
  const kst = new Date(Date.parse(iso) + KST_OFFSET_MS)
  const date = `${kst.getUTCFullYear()}-${pad2(kst.getUTCMonth() + 1)}-${pad2(kst.getUTCDate())}`
  const time = `${pad2(kst.getUTCHours())}:${pad2(kst.getUTCMinutes())}`
  return { date, time }
}

export function toCreateGenerationRequest(
  input: GenerationCreateInput,
): CreateRecruitingGisuV2Request {
  const request: CreateRecruitingGisuV2Request = {
    generation: Number(input.generation),
    startAt: toKstIsoString(input.startDate, input.startTime, "start"),
    // 기존 서버 데이터의 종료 시각(분의 마지막 순간)과 맞춘다
    endAt: toKstIsoString(input.endDate, input.endTime, "end"),
    // 공식 리크루팅 기간도 활동 기간과 같은 규칙(시작 00초, 종료 59.999초)으로 보낸다
    recruitingStartAt: toKstIsoString(
      input.recruitingStartDate,
      input.recruitingStartTime,
      "start",
    ),
    recruitingEndAt: toKstIsoString(
      input.recruitingEndDate,
      input.recruitingEndTime,
      "end",
    ),
  }
  if (input.parts && input.parts.length > 0) {
    request.parts = input.parts.map((name) => ({ name: name.trim() }))
  }
  return request
}

// 날짜와 시간이 모두 있을 때만 변환한다. 비어 있으면 보내지 않아 서버 값을 그대로 둔다
function toOptionalKstIsoString(
  date: string | undefined,
  time: string | undefined,
  boundary: "start" | "end",
): string | undefined {
  return date && time ? toKstIsoString(date, time, boundary) : undefined
}

// 파트 변경을 PATCH 본문의 parts·deletePartIds로 바꾼다.
// 이름을 바꾼 파트는 partId와 함께, 새 파트는 이름만 담는다 (서버가 맨 뒤에 더한다).
// 빈 목록은 키를 만들지 않는다
function toPartRequest({
  renamed,
  added,
  deletedIds,
}: GenerationPartChanges): Pick<
  UpdateRecruitingGisuV2Request,
  "parts" | "deletePartIds"
> {
  const parts: NonNullable<UpdateRecruitingGisuV2Request["parts"]> = [
    ...renamed.map(({ partId, name }) => ({
      partId: Number(partId),
      name: name.trim(),
    })),
    ...added.map((name) => ({ name: name.trim() })),
  ]
  return {
    ...(parts.length > 0 && { parts }),
    ...(deletedIds.length > 0 && { deletePartIds: deletedIds.map(Number) }),
  }
}

// 수정 본문도 생성과 같은 규칙(시작 00초, 종료 59.999초)으로 보낸다.
// 고칠 수 없는 기수는 기수 정보 칸이 하나라도 있으면 서버가 거절하므로 info가 있을 때만 담는다.
// 공식 리크루팅이 시작된 뒤에는 시작 시각이 같아도 보내면 거절당하므로,
// 시작 날짜·시간이 비어 있으면 recruitingStartAt을 아예 담지 않는다
export function toUpdateGenerationRequest({
  info,
  parts,
}: GenerationUpdateInput): UpdateRecruitingGisuV2Request {
  const request: UpdateRecruitingGisuV2Request = {}
  if (info) {
    request.generation = Number(info.generation)
    request.startAt = toKstIsoString(info.startDate, info.startTime, "start")
    request.endAt = toKstIsoString(info.endDate, info.endTime, "end")
    const recruitingStartAt = toOptionalKstIsoString(
      info.recruitingStartDate,
      info.recruitingStartTime,
      "start",
    )
    const recruitingEndAt = toOptionalKstIsoString(
      info.recruitingEndDate,
      info.recruitingEndTime,
      "end",
    )
    if (recruitingStartAt) request.recruitingStartAt = recruitingStartAt
    if (recruitingEndAt) request.recruitingEndAt = recruitingEndAt
  }
  if (parts) Object.assign(request, toPartRequest(parts))
  return request
}

export function toGeneration(response: RecruitingGisuV2Response): Generation {
  const start = fromIsoToKst(response.startAt)
  const end = fromIsoToKst(response.endAt)
  return {
    id: response.gisuId,
    generation: response.generation,
    startDate: start.date,
    startTime: start.time,
    endDate: end.date,
    endTime: end.time,
    active: response.active,
  }
}

// 공식 리크루팅 기간이 없으면(null) 날짜·시간을 빈 문자열로 둔다
function fromOptionalIsoToKst(iso: string | null): {
  date: string
  time: string
} {
  return iso === null ? { date: "", time: "" } : fromIsoToKst(iso)
}

export function toGenerationDetail(
  response: RecruitingGisuDetailV2Response,
): GenerationDetail {
  const recruitingStart = fromOptionalIsoToKst(response.recruitingStartAt)
  const recruitingEnd = fromOptionalIsoToKst(response.recruitingEndAt)
  return {
    ...toGeneration(response),
    recruitingStartDate: recruitingStart.date,
    recruitingStartTime: recruitingStart.time,
    recruitingEndDate: recruitingEnd.date,
    recruitingEndTime: recruitingEnd.time,
    canEdit: response.canEdit,
    canEditRecruitingStart: response.canEditRecruitingStart,
    canEditParts: response.canEditParts,
    canDeleteParts: response.canDeleteParts,
    canDelete: response.canDelete,
    parts: response.parts.map(({ partId, name }) => ({ partId, name })),
  }
}

// 공식 리크루팅 기간은 한국 날짜로 시작일과 종료일을 포함해 최대 25일이다.
// 서버는 날짜 차이가 25일 이상이면 거절한다 (02-04~02-28은 되고 02-03~02-28은 안 된다)
export const MAX_RECRUITING_DAYS = 25

const DAY_MS = 24 * 60 * 60 * 1000

// 두 화면 날짜(YYYY-MM-DD)가 포함해 최대 25일 안인지. 날짜만 보므로 시간과 서머타임에 영향받지 않는다
export function isWithinMaxRecruitingDays(
  startDate: string,
  endDate: string,
): boolean {
  const toUtcMs = (date: string) => {
    const [year = 0, month = 1, day = 1] = date.split("-").map(Number)
    return Date.UTC(year, month - 1, day)
  }
  return (toUtcMs(endDate) - toUtcMs(startDate)) / DAY_MS < MAX_RECRUITING_DAYS
}

// 활동 종료 시각에 도달한 기수(과거 기수)인지 판별한다.
// 서버 삭제 제한(#1668)과 같은 기준(now >= endAt)을 쓴다
export function isGenerationEnded(
  period: Pick<Generation, "endDate" | "endTime">,
  nowMs = Date.now(),
): boolean {
  const endMs = Date.parse(
    toKstIsoString(period.endDate, period.endTime, "end"),
  )
  return !Number.isNaN(endMs) && nowMs >= endMs
}

// Figma 1766:291494 "현재 기수의 활동 종료일 50일 전부터 UMC의 새 기수를 생성할 수 있어요."
const NEXT_GENERATION_OPEN_DAYS = 50

// 새 기수를 만들 수 있는 시점인지 판별한다. 종료일에서 50일을 뺀 날의 0시(한국 시간)부터 만들 수 있다.
// 현재 기수가 없으면 막을 기준이 없어 만들 수 있는 것으로 본다
export function canCreateNextGeneration(
  generations: readonly Generation[],
  nowMs = Date.now(),
): boolean {
  const current = generations.find((item) => item.active)
  if (!current) return true
  const endDateMs = Date.parse(toKstIsoString(current.endDate, "00:00"))
  return nowMs >= endDateMs - NEXT_GENERATION_OPEN_DAYS * DAY_MS
}
