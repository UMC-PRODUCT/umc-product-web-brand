// 지원자 모집 공고 타입. 런타임 코드를 두지 않는다.
// 필드 이름은 서버 v2 공고 응답(RecruitingClosedNoticesV2Response, RecruitingNoticeDetailV2Response)을 따른다.
// 화면 값으로 바꿔 쓰는 parts(서버 recruitableTracks)와 sections(서버 announcement)만 이름이 다르다

export type NoticePart = "pm" | "design" | "web-pe" | "mobile-pe"

export type NoticeStatus = "open" | "closed"

// 서버 announcement는 문자열 하나다. 소제목을 구분하는 형식이 정해지면 변환 방법을 맞춘다
export interface NoticeSection {
  title: string
  lines: string[]
}

// 목록 카드에 필요한 값
export interface NoticeSummary {
  noticeId: string
  title: string
  schoolLogoImageUrl: string | null
  parts: NoticePart[]
  documentStartAt: string
  documentEndAt: string
}

export interface NoticeDetail extends NoticeSummary {
  // 서버 공고 본문 응답(GET /api/v2/recruiting/notices/{noticeId})의 schoolName(nullable)에 해당한다.
  // 지원서 헤더에서만 쓴다
  schoolName?: string
  createdAt: string
  sections: NoticeSection[]
  documentResultPublishedAt: string
  // 면접이 없는 모집이면 null
  interviewStartAt: string | null
  interviewEndAt: string | null
  finalResultPublishedAt: string
}

export interface PublicNoticePage {
  notices: NoticeSummary[]
  // 서버가 실제로 돌려준 페이지. 요청한 페이지가 범위를 넘으면 마지막 페이지다
  page: number
  totalPages: number
}

export type ApplyStatus = "available" | "already-applied" | "closed"
