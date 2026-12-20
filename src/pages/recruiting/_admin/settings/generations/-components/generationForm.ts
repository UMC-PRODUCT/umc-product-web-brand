// 기수 관리 폼의 값, 자동 형식, 저장 전 검사
import { isWithinMaxRecruitingDays } from "@/api/generationPeriod"

export interface GenerationFormValues {
  generation: string
  startDate: string
  startTime: string
  endDate: string
  endTime: string
  // 공식 리크루팅 기간. 기간이 없는 기수는 네 칸이 모두 빈 문자열이다
  recruitingStartDate: string
  recruitingStartTime: string
  recruitingEndDate: string
  recruitingEndTime: string
}

export type GenerationFormField = keyof GenerationFormValues

// period는 활동 기간, recruitingPeriod는 공식 리크루팅 기간 전체에 대한 오류다
export type GenerationFormErrors = Partial<
  Record<GenerationFormField | "period" | "recruitingPeriod", string>
>

// Figma 기수 관리 error 시안 문구. required는 칸 아래가 아니라 토스트로 알린다
export const GENERATION_ERROR = {
  required: "항목을 모두 입력해 주세요.",
  // 시안에 없는 경우(0기 등). 날짜·시간 문구와 같은 형식으로 맞췄다
  generation: "올바른 기수를 입력해 주세요.",
  date: "올바른 날짜를 입력해 주세요.",
  time: "올바른 시간을 입력해 주세요.",
  period: "종료 일시는 시작 일시보다 늦어야 해요",
  // Figma 2691:155208 공식 리크루팅 기간 오류
  recruitingTooLong: "리크루팅 기간은 25일을 초과할 수 없어요.",
  // Figma 2656:147047 활동 기간 오류. 서버는 리크루팅 종료가 활동 시작보다 앞서야 받는다
  activityBeforeRecruitingEnd:
    "활동 시작일은 공식 리크루팅 종료일 이후로 설정해 주세요.",
} as const

// 숫자만 남겨 2026-03-01 형식으로 맞춘다. 시안은 달력 없이 직접 입력한다
export function formatDateInput(value: string): string {
  return formatMaskedInput(value, value.length, DATE_MASK).value
}

// 숫자만 남겨 09:00 형식으로 맞춘다
export function formatTimeInput(value: string): string {
  return formatMaskedInput(value, value.length, TIME_MASK).value
}

interface DigitMask {
  // 자리 묶음 길이 (날짜 4-2-2, 시간 2-2)
  groups: readonly number[]
  separator: string
}

export const DATE_MASK: DigitMask = { groups: [4, 2, 2], separator: "-" }
export const TIME_MASK: DigitMask = { groups: [2, 2], separator: ":" }

export interface MaskedInput {
  value: string
  caret: number
}

// 칸 중간에 커서를 두고 고칠 때 쓴다.
// 다 찬 칸에 숫자를 치면 커서 뒤 숫자를 덮어쓰고, 커서는 숫자 개수 기준으로 제자리를 지킨다.
// 예: 2026-|03-01에서 5를 치면 2026-5|3-01, 1을 더 치면 2026-15-|01
export function formatMaskedInput(
  raw: string,
  caret: number,
  { groups, separator }: DigitMask,
  { deleting = false }: { deleting?: boolean } = {},
): MaskedInput {
  const max = groups.reduce((sum, length) => sum + length, 0)
  const digitsBefore = raw.slice(0, caret).replace(/\D/g, "").length
  let digits = raw.replace(/\D/g, "")
  const overflow = digits.length - max
  if (overflow > 0) {
    digits =
      digits.slice(0, digitsBefore) + digits.slice(digitsBefore + overflow)
  }
  digits = digits.slice(0, max)

  const parts: string[] = []
  const boundaries: number[] = []
  let start = 0
  for (const length of groups) {
    if (start >= digits.length) break
    parts.push(digits.slice(start, start + length))
    start += length
    boundaries.push(start)
  }
  const value = parts.join(separator)

  const count = Math.min(digitsBefore, digits.length)
  let position = count + boundaries.filter((at) => at < count).length
  // 숫자를 쳐서 묶음 끝에 닿았으면 구분자 뒤로 넘겨 다음 묶음을 바로 고치게 한다.
  // 지워서 닿았으면 그대로 두어 백스페이스가 앞 묶음으로 이어지게 한다.
  // 09:|30에서 콜론을 지우면 커서 앞이 숫자 9라 입력 종류(deleting)로 가른다
  const typedDigit = !deleting && /\d/.test(raw[caret - 1] ?? "")
  if (typedDigit && boundaries.includes(count) && position < value.length) {
    position += 1
  }
  return { value, caret: position }
}

export function formatGenerationInput(value: string): string {
  return value.replace(/\D/g, "").slice(0, 3)
}

// 달력에 있는 날짜인지 (2026-02-30은 아니다)
export function isValidDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return false
  const [year, month, day] = match.slice(1).map(Number) as [
    number,
    number,
    number,
  ]
  const date = new Date(Date.UTC(year, month - 1, day))
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  )
}

export function isValidTime(value: string): boolean {
  const match = /^(\d{2}):(\d{2})$/.exec(value)
  if (!match) return false
  return Number(match[1]) <= 23 && Number(match[2]) <= 59
}

// 활동 년도는 활동 시작일의 연도로 자동 입력한다
export function getActivityYear(startDate: string): string {
  return isValidDate(startDate) ? startDate.slice(0, 4) : ""
}

export const RECRUITING_FIELDS = [
  "recruitingStartDate",
  "recruitingStartTime",
  "recruitingEndDate",
  "recruitingEndTime",
] as const satisfies readonly GenerationFormField[]

interface ValidateOptions {
  // 공식 리크루팅 기간 네 칸이 모두 비어 있어도 통과시킨다.
  // 기간이 없는 기존 기수를 관리 화면에서 고칠 때만 켠다. 새 기수 생성은 항상 필수다
  allowEmptyRecruiting?: boolean
}

export function validateGenerationForm(
  values: GenerationFormValues,
  { allowEmptyRecruiting = false }: ValidateOptions = {},
): GenerationFormErrors {
  const errors: GenerationFormErrors = {}
  const check = (
    field: GenerationFormField,
    isValid: (value: string) => boolean,
    message: string,
  ) => {
    if (values[field] === "") errors[field] = GENERATION_ERROR.required
    else if (!isValid(values[field])) errors[field] = message
  }
  check(
    "generation",
    (value) => /^[1-9]\d*$/.test(value),
    GENERATION_ERROR.generation,
  )
  check("startDate", isValidDate, GENERATION_ERROR.date)
  check("startTime", isValidTime, GENERATION_ERROR.time)
  check("endDate", isValidDate, GENERATION_ERROR.date)
  check("endTime", isValidTime, GENERATION_ERROR.time)

  // 같은 형식(YYYY-MM-DD HH:mm)이라 문자열 비교가 곧 시간 비교다
  const at = (date: string, time: string) => `${date} ${time}`

  const periodComplete =
    !errors.startDate && !errors.startTime && !errors.endDate && !errors.endTime
  const periodOrdered =
    periodComplete &&
    at(values.endDate, values.endTime) > at(values.startDate, values.startTime)
  if (periodComplete && !periodOrdered) errors.period = GENERATION_ERROR.period

  const skipRecruiting =
    allowEmptyRecruiting &&
    RECRUITING_FIELDS.every((field) => values[field] === "")
  if (skipRecruiting) return errors

  check("recruitingStartDate", isValidDate, GENERATION_ERROR.date)
  check("recruitingStartTime", isValidTime, GENERATION_ERROR.time)
  check("recruitingEndDate", isValidDate, GENERATION_ERROR.date)
  check("recruitingEndTime", isValidTime, GENERATION_ERROR.time)
  const recruitingComplete = RECRUITING_FIELDS.every((field) => !errors[field])
  if (!recruitingComplete) return errors

  if (
    at(values.recruitingEndDate, values.recruitingEndTime) <=
    at(values.recruitingStartDate, values.recruitingStartTime)
  ) {
    errors.recruitingPeriod = GENERATION_ERROR.period
  } else if (
    !isWithinMaxRecruitingDays(
      values.recruitingStartDate,
      values.recruitingEndDate,
    )
  ) {
    errors.recruitingPeriod = GENERATION_ERROR.recruitingTooLong
  }
  // 종료 시각은 분의 마지막 순간(59.999초)으로 나가므로 활동 시작과 같은 분도 서버가 거절한다
  if (
    periodOrdered &&
    at(values.startDate, values.startTime) <=
      at(values.recruitingEndDate, values.recruitingEndTime)
  ) {
    errors.period = GENERATION_ERROR.activityBeforeRecruitingEnd
  }
  return errors
}

export function hasErrors(errors: GenerationFormErrors): boolean {
  return Object.keys(errors).length > 0
}

export function hasRequiredError(errors: GenerationFormErrors): boolean {
  return Object.values(errors).includes(GENERATION_ERROR.required)
}

// 빈칸은 칸만 오류 모양으로 두고 문구는 토스트로 알린다. 칸 아래에 쓸 문구만 돌려준다
export function getCaptionError(message?: string): string | undefined {
  return message === GENERATION_ERROR.required ? undefined : message
}

const PERIOD_FIELDS: readonly GenerationFormField[] = [
  "startDate",
  "startTime",
  "endDate",
  "endTime",
]

// 고치기 시작한 칸의 오류를 지운다. 활동 기간 칸이면 활동 기간 오류를,
// 공식 리크루팅 기간 칸이면 리크루팅 기간 오류를 함께 지운다.
// 리크루팅 종료와 활동 시작을 견준 오류는 두 기간에 걸쳐 있어 어느 쪽 칸을 고쳐도 지운다
export function clearFieldError(
  errors: GenerationFormErrors,
  field: GenerationFormField,
): GenerationFormErrors {
  const { [field]: _removed, ...rest } = errors
  if (PERIOD_FIELDS.includes(field)) delete rest.period
  if ((RECRUITING_FIELDS as readonly string[]).includes(field)) {
    delete rest.recruitingPeriod
    if (rest.period === GENERATION_ERROR.activityBeforeRecruitingEnd)
      delete rest.period
  }
  return rest
}

export function isSameForm(
  a: GenerationFormValues,
  b: GenerationFormValues,
): boolean {
  return (Object.keys(a) as GenerationFormField[]).every(
    (key) => a[key] === b[key],
  )
}
