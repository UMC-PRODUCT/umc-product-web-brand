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

export const GENERATION_ERROR = {
  generation: "기수를 숫자로 입력해 주세요.",
  date: "날짜를 YYYY-MM-DD 형식으로 입력해 주세요.",
  time: "시간을 00:00 형식으로 입력해 주세요.",
  period: "종료 일시는 시작 일시보다 뒤여야 해요.",
} as const

// 숫자만 남겨 2026-03-01 형식으로 맞춘다. 시안은 달력 없이 직접 입력한다
export function formatDateInput(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 8)
  if (digits.length <= 4) return digits
  if (digits.length <= 6) return `${digits.slice(0, 4)}-${digits.slice(4)}`
  return `${digits.slice(0, 4)}-${digits.slice(4, 6)}-${digits.slice(6)}`
}

// 숫자만 남겨 09:00 형식으로 맞춘다
export function formatTimeInput(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 4)
  if (digits.length <= 2) return digits
  return `${digits.slice(0, 2)}:${digits.slice(2)}`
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
  if (!/^[1-9]\d*$/.test(values.generation)) {
    errors.generation = GENERATION_ERROR.generation
  }
  if (!isValidDate(values.startDate)) errors.startDate = GENERATION_ERROR.date
  if (!isValidTime(values.startTime)) errors.startTime = GENERATION_ERROR.time
  if (!isValidDate(values.endDate)) errors.endDate = GENERATION_ERROR.date
  if (!isValidTime(values.endTime)) errors.endTime = GENERATION_ERROR.time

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

export function isSameForm(
  a: GenerationFormValues,
  b: GenerationFormValues,
): boolean {
  return (Object.keys(a) as GenerationFormField[]).every(
    (key) => a[key] === b[key],
  )
}
