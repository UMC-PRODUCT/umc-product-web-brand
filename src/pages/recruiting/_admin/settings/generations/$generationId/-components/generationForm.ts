// 기수 관리 폼의 값, 자동 형식, 저장 전 검사

export interface GenerationFormValues {
  generation: string
  startDate: string
  startTime: string
  endDate: string
  endTime: string
}

export type GenerationFormField = keyof GenerationFormValues

export type GenerationFormErrors = Partial<
  Record<GenerationFormField | "period", string>
>

// Figma 기수 관리 error 시안 문구. required는 칸 아래가 아니라 토스트로 알린다
export const GENERATION_ERROR = {
  required: "항목을 모두 입력해 주세요.",
  // 시안에 없는 경우(0기 등). 날짜·시간 문구와 같은 형식으로 맞췄다
  generation: "올바른 기수를 입력해 주세요.",
  date: "올바른 날짜를 입력해 주세요.",
  time: "올바른 시간을 입력해 주세요.",
  period: "종료 일시는 시작 일시보다 늦어야 해요",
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

export function validateGenerationForm(
  values: GenerationFormValues,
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

  const periodComplete =
    !errors.startDate && !errors.startTime && !errors.endDate && !errors.endTime
  // 같은 형식(YYYY-MM-DD HH:mm)이라 문자열 비교가 곧 시간 비교다
  if (
    periodComplete &&
    `${values.endDate} ${values.endTime}` <=
      `${values.startDate} ${values.startTime}`
  ) {
    errors.period = GENERATION_ERROR.period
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

// 고치기 시작한 칸의 오류를 지운다. 활동 기간 칸이면 기간 오류도 함께 지운다
export function clearFieldError(
  errors: GenerationFormErrors,
  field: GenerationFormField,
): GenerationFormErrors {
  const { [field]: _removed, ...rest } = errors
  if (PERIOD_FIELDS.includes(field)) delete rest.period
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
