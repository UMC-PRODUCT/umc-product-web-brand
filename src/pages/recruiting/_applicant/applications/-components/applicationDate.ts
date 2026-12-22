import { type NoticeStatus } from "@/api/notice.types"
import {
  getKstDateParts,
  type KstDateParts,
} from "@/pages/recruiting/_applicant/notices/-components/noticeDate"

const DAY_MS = 24 * 60 * 60 * 1000

// Figma Brand/Recruiting/Time stamp 형식: "YY-MM-DD" + "HH:mm" (KST)
export function formatTimestamp(iso: string): { date: string; time: string } {
  const parts = getKstDateParts(iso)
  if (!parts) return { date: "", time: "" }
  return {
    date: `${parts.year.slice(-2)}-${parts.month}-${parts.day}`,
    time: `${parts.hour}:${parts.minute}`,
  }
}

// Figma 2210:341440 지원서 머리글의 제출 시각 형식: "YYYY-MM-DD HH:mm" (KST)
export function formatSubmittedAt(iso: string): string {
  const parts = getKstDateParts(iso)
  if (!parts) return ""
  return `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute}`
}

// Figma 2586:146925 면접 일시 형식: "YYYY년 MM월 DD일 월요일" + "HH:mm ~ HH:mm" (KST)
export function formatInterviewDateTime(
  startIso: string,
  endIso: string,
): { date: string; time: string } {
  const start = getKstDateParts(startIso)
  const end = getKstDateParts(endIso)
  if (!start || !end) return { date: "", time: "" }
  return {
    date: `${start.year}년 ${start.month}월 ${start.day}일 ${start.weekday}요일`,
    time: `${start.hour}:${start.minute} ~ ${end.hour}:${end.minute}`,
  }
}

function toDayNumber({ year, month, day }: KstDateParts): number {
  return Date.UTC(Number(year), Number(month) - 1, Number(day)) / DAY_MS
}

export interface RecruitmentState {
  status: NoticeStatus
  label: string
}

// 서류 접수 마감 시각으로 모집 상태를 정한다. 남은 날짜는 한국 날짜로 센다.
// Figma Brand/Recruiting/Tag: "모집 마감 D-10"(모집 중), "모집 마감"(마감 뒤). 마감 당일 문구는 시안에 없어 D-Day로 쓴다
export function getRecruitmentState(
  documentEndAt: string,
  now: Date = new Date(),
): RecruitmentState {
  const end = getKstDateParts(documentEndAt)
  const today = getKstDateParts(now.toISOString())
  if (!end || !today || now.getTime() > new Date(documentEndAt).getTime()) {
    return { status: "closed", label: "모집 마감" }
  }
  const daysLeft = toDayNumber(end) - toDayNumber(today)
  return {
    status: "open",
    label: `모집 마감 ${daysLeft === 0 ? "D-Day" : `D-${daysLeft}`}`,
  }
}
