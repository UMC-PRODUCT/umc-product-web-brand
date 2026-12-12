export type AdminNoticeStatus = "OPEN" | "CLOSED"

export interface AdminNoticeSummary {
  noticeId: string
  schoolId: string
  schoolName: string
  title: string
  round: number | null
  status: AdminNoticeStatus
  startAt: string
  endAt: string
}

export interface AdminNoticeChapter {
  chapterId: string
  chapterName: string
  notices: AdminNoticeSummary[]
}

export interface AdminNoticeDetail {
  noticeId: string
  title: string
  content: string
}
