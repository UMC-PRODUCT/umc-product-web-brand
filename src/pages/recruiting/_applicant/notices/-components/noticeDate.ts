const KST_FORMATTER = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  weekday: "short",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
})

export interface KstDateParts {
  year: string
  month: string
  day: string
  weekday: string
  hour: string
  minute: string
}

export function getKstDateParts(iso: string): KstDateParts | null {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return null

  const parts = Object.fromEntries(
    KST_FORMATTER.formatToParts(date).map((part) => [part.type, part.value]),
  )

  return {
    year: parts.year ?? "",
    month: parts.month ?? "",
    day: parts.day ?? "",
    weekday: parts.weekday ?? "",
    hour: parts.hour ?? "",
    minute: parts.minute ?? "",
  }
}

export interface FormattedScheduleDateTime {
  date: string
  time: string
}

// Figma 2188:285879 작성 일자 형식: "YYYY.MM.DD" (KST)
export function formatNoticeCreatedDate(iso: string): string {
  const parts = getKstDateParts(iso)
  if (!parts) return ""
  return `${parts.year}.${parts.month}.${parts.day}`
}

// Figma 2188:311333 일정 박스 형식: "YYYY. MM. DD (요일)" + "HH:mm" (KST)
export function formatScheduleDateTime(iso: string): FormattedScheduleDateTime {
  const parts = getKstDateParts(iso)
  if (!parts) return { date: "", time: "" }
  return {
    date: `${parts.year}. ${parts.month}. ${parts.day} (${parts.weekday})`,
    time: `${parts.hour}:${parts.minute}`,
  }
}

// Figma 1766:279148 마감 공고 목록 카드 기간 형식: "YYYY-MM-DD HH:mm ~ MM-DD HH:mm" (KST)
export function formatNoticePeriod(startIso: string, endIso: string): string {
  const start = getKstDateParts(startIso)
  const end = getKstDateParts(endIso)
  if (!start || !end) return ""
  return `${start.year}-${start.month}-${start.day} ${start.hour}:${start.minute} ~ ${end.month}-${end.day} ${end.hour}:${end.minute}`
}
