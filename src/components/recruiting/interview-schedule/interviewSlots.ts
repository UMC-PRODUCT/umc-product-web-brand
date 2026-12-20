// 면접 가능 일정 표의 날짜 열·시간 행 계산. 서버 interviewSlots(30분 칸 시작 시각, Instant)를
// 한국 시간(UTC+9, 서머타임 없음)으로 바꿔 표로 만든다. 실행 환경의 시간대와 무관하다

const KST_OFFSET_MS = 9 * 60 * 60 * 1000
const SLOT_MINUTES = 30
const MINUTES_PER_DAY = 24 * 60
// Figma 2188:303231 시간 행은 09:00 ~ 20:00 (30분 22칸)
const DEFAULT_FIRST_MINUTE = 9 * 60
const DEFAULT_END_MINUTE = 20 * 60
const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"] as const

export interface ScheduleDay {
  // 한국 날짜 "2026-10-24"
  key: string
  // "10월 24일 토"
  label: string
}

export interface ScheduleRow {
  // 한국 시각 "09:00"
  start: string
  // "09:00 ~ 09:30"
  label: string
}

export interface InterviewScheduleGrid {
  days: ScheduleDay[]
  rows: ScheduleRow[]
  // 날짜와 행 시작 시각에 해당하는 서버 칸 값. 면접 칸이 아니면 null
  cell: (dayKey: string, rowStart: string) => string | null
}

interface KstParts {
  dayKey: string
  month: number
  day: number
  weekday: string
  minuteOfDay: number
}

function pad(value: number): string {
  return String(value).padStart(2, "0")
}

function parseKst(iso: string): KstParts | null {
  const time = Date.parse(iso)
  if (Number.isNaN(time)) return null
  const kst = new Date(time + KST_OFFSET_MS)
  return {
    dayKey: `${kst.getUTCFullYear()}-${pad(kst.getUTCMonth() + 1)}-${pad(kst.getUTCDate())}`,
    month: kst.getUTCMonth() + 1,
    day: kst.getUTCDate(),
    weekday: WEEKDAYS[kst.getUTCDay()] ?? "",
    minuteOfDay: kst.getUTCHours() * 60 + kst.getUTCMinutes(),
  }
}

function formatMinute(minute: number): string {
  return `${pad(Math.floor(minute / 60))}:${pad(minute % 60)}`
}

function createRow(startMinute: number): ScheduleRow {
  return {
    start: formatMinute(startMinute),
    // 시안에는 "11:00 ~ 11:00"처럼 끝 시각이 잘못 적힌 행이 있어 실제 30분 범위로 적는다
    label: `${formatMinute(startMinute)} ~ ${formatMinute(startMinute + SLOT_MINUTES)}`,
  }
}

// 시간 순서로 정렬한 새 배열. 시각이 아닌 값은 뒤로 보낸다
export function sortSlots(values: readonly string[]): string[] {
  return [...values].sort((a, b) => {
    const left = Date.parse(a)
    const right = Date.parse(b)
    if (Number.isNaN(left) && Number.isNaN(right)) return 0
    if (Number.isNaN(left)) return 1
    if (Number.isNaN(right)) return -1
    return left - right
  })
}

export function buildInterviewScheduleGrid(
  slots: readonly string[],
): InterviewScheduleGrid {
  const dayMap = new Map<string, ScheduleDay>()
  const cellMap = new Map<string, string>()
  let firstMinute = DEFAULT_FIRST_MINUTE
  let endMinute = DEFAULT_END_MINUTE

  for (const slot of sortSlots(slots)) {
    const parts = parseKst(slot)
    if (!parts) continue
    if (!dayMap.has(parts.dayKey)) {
      dayMap.set(parts.dayKey, {
        key: parts.dayKey,
        label: `${parts.month}월 ${parts.day}일 ${parts.weekday}`,
      })
    }
    cellMap.set(`${parts.dayKey} ${formatMinute(parts.minuteOfDay)}`, slot)
    // 기본 범위 밖의 칸도 고를 수 있게 행을 넓힌다
    firstMinute = Math.min(firstMinute, parts.minuteOfDay)
    endMinute = Math.max(endMinute, parts.minuteOfDay + SLOT_MINUTES)
  }

  const rows: ScheduleRow[] = []
  for (
    let minute = Math.max(0, firstMinute);
    minute < Math.min(MINUTES_PER_DAY, endMinute);
    minute += SLOT_MINUTES
  ) {
    rows.push(createRow(minute))
  }

  return {
    days: [...dayMap.values()],
    rows,
    cell: (dayKey, rowStart) => cellMap.get(`${dayKey} ${rowStart}`) ?? null,
  }
}

// 화면 낭독기용 "10월 24일 토 09:00 ~ 09:30"
export function formatSlotLabel(iso: string): string {
  const parts = parseKst(iso)
  if (!parts) return ""
  const row = createRow(parts.minuteOfDay)
  return `${parts.month}월 ${parts.day}일 ${parts.weekday} ${row.label}`
}
