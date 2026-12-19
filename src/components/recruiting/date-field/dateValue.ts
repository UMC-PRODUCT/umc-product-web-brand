// 날짜 입력 칸의 문자열(YYYY-MM-DD)과 Date를 오가는 순수 함수.
// `new Date("YYYY-MM-DD")`는 UTC로 읽혀 한국 시간에서 하루가 어긋날 수 있어 쓰지 않고,
// 연·월·일을 숫자로 나눠 로컬 시간 Date를 만든다

export const DATE_TEXT_LENGTH = 10
const DATE_TEXT_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/
const MAX_DIGITS = 8
// 이보다 이른 해는 오타로 본다
export const MIN_DATE_YEAR = 1900

// 입력한 글자·붙여넣은 글자에서 숫자만 남기고 YYYY-MM-DD 모양으로 하이픈을 넣는다(숫자 최대 8자리).
// 하이픈은 뒤에 숫자가 있을 때만 넣는다. "2024-"에서 Backspace로 하이픈을 지우면 "2024"가 되어
// 그대로 두므로, 하이픈 위에서 지워지지 않고 멈추는 일이 없다
export function formatDateInput(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, MAX_DIGITS)
  const year = digits.slice(0, 4)
  const month = digits.slice(4, 6)
  const day = digits.slice(6, 8)
  return [year, month, day].filter((part) => part !== "").join("-")
}

// 하이픈을 다시 넣은 뒤 커서를 둘 자리. 커서 앞에 있던 숫자 개수를 그대로 지킨다
export function caretAfterFormat(raw: string, rawCaret: number): number {
  const digits = Math.min(
    raw.slice(0, rawCaret).replace(/\D/g, "").length,
    MAX_DIGITS,
  )
  return digits + (digits > 4 ? 1 : 0) + (digits > 6 ? 1 : 0)
}

// 년·월·일이 모두 들어 있는 완성된 글자 모양인지 (달력에 있는 날짜인지는 보지 않는다)
export function isCompleteDateText(text: string): boolean {
  return DATE_TEXT_PATTERN.test(text)
}

// 비어 있지 않지만 아직 다 쓰지 않은 글자
export function isPartialDateText(text: string): boolean {
  return text.length > 0 && text.length < DATE_TEXT_LENGTH
}

// 엄격하게 읽어 로컬 시간 Date로 돌려준다. 모양이 틀리거나 없는 날짜(2025-02-30),
// 1900년 이전은 null
export function parseDateText(text: string): Date | null {
  const match = DATE_TEXT_PATTERN.exec(text)
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (year < MIN_DATE_YEAR) return null
  const date = new Date(year, month - 1, day)
  const isSameDate =
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  return isSameDate ? date : null
}

export function formatDate(date: Date): string {
  const year = String(date.getFullYear()).padStart(4, "0")
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

// 시각은 무시하고 로컬 달력 날짜만 비교해 date가 today보다 뒤인지 본다.
// today는 부를 때 읽는다(모듈을 불러온 시점의 날짜로 굳지 않게)
export function isFutureDate(date: Date, today: Date = new Date()): boolean {
  return formatDate(date) > formatDate(today)
}

// 달력에 있는 날짜이고 오늘 이전(오늘 포함)인 글자
export function isSelectableDateText(
  text: string,
  today: Date = new Date(),
): boolean {
  const date = parseDateText(text)
  return date !== null && !isFutureDate(date, today)
}
