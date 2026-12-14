import {
  type CreateRecruitingGisuV2Request,
  type Generation,
  type GenerationCreateInput,
  type GenerationDetail,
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
  }
  if (input.parts && input.parts.length > 0) {
    request.parts = input.parts.map((name) => ({ name: name.trim() }))
  }
  return request
}

// 수정 본문도 생성과 같은 규칙(시작 00초, 종료 59.999초)으로 보낸다.
// 운영 중인 기수는 기수 정보 칸이 하나라도 있으면 서버가 거절하므로 info가 있을 때만 담는다
export function toUpdateGenerationRequest({
  info,
  parts,
}: GenerationUpdateInput): UpdateRecruitingGisuV2Request {
  const request: UpdateRecruitingGisuV2Request = {}
  if (info) {
    request.generation = Number(info.generation)
    request.startAt = toKstIsoString(info.startDate, info.startTime, "start")
    request.endAt = toKstIsoString(info.endDate, info.endTime, "end")
  }
  if (parts && parts.length > 0) {
    request.parts = parts.map(({ partId, name }) => ({
      partId: Number(partId),
      name: name.trim(),
    }))
  }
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
  }
}

export function toGenerationDetail(
  response: RecruitingGisuDetailV2Response,
): GenerationDetail {
  return {
    ...toGeneration(response),
    active: response.active,
    canEdit: response.canEdit,
    canEditParts: response.canEditParts,
    canDelete: response.canDelete,
    parts: response.parts.map(({ partId, name }) => ({ partId, name })),
  }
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
