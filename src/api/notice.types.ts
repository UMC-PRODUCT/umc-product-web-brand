// 지원자 모집 공고 타입. 런타임 코드를 두지 않는다.
// 서버 모집 공고 API 응답 확정 시 DTO 기준으로 필드를 맞춘다

export type NoticePart = "pm" | "design" | "web-pe" | "mobile-pe"

export interface NoticeSchedule {
  documentStart: string
  documentEnd: string
  documentResult: string
  interviewStart: string
  interviewEnd: string
  interviewResult: string
}

export interface NoticeSection {
  title: string
  lines: string[]
}

export interface RecruitmentNotice {
  noticeId: string
  title: string
  parts: NoticePart[]
  createdAt: string
  sections: NoticeSection[]
  schedule: NoticeSchedule
  schoolLogoUrl?: string
}

export type ApplyStatus = "available" | "already-applied" | "closed"
