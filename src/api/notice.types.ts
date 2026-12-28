import { type ChallengerTrack } from "./applicationForm.types"

// 지원자 모집 공고 타입. 런타임 코드를 두지 않는다.
// 필드 이름은 서버 v2 공고 응답(RecruitingClosedNoticesV2Response, RecruitingNoticeDetailV2Response)을 따른다.
// 화면 값으로 바꿔 쓰는 parts(서버 recruitableTracks)만 이름이 다르다

export type NoticePart = "pm" | "design" | "web-pe" | "mobile-pe"

export type NoticeStatus = "open" | "closed"

// 서버 RecruitingNoticeStatus
export type NoticeStatusResponse = "OPEN" | "CLOSED"

// 목록 카드에 필요한 값
export interface NoticeSummary {
  noticeId: string
  title: string
  // 학교가 지워졌을 때만 null
  schoolName: string | null
  schoolLogoImageUrl: string | null
  parts: NoticePart[]
  documentStartAt: string
  documentEndAt: string
}

export interface NoticeDetail extends NoticeSummary {
  createdAt: string
  // 공고 본문. 소제목을 구분하는 형식이 정해지지 않아 서버 문자열을 그대로 둔다
  announcement: string | null
  documentResultPublishedAt: string
  // 면접이 없는 모집이면 null
  interviewStartAt: string | null
  interviewEndAt: string | null
  finalResultPublishedAt: string
}

// 로그인한 지원자의 학교 공고. generation은 오늘 날짜의 기수이고, 기수 사이 공백기면 null이다
export interface OpenNotice {
  generation: number | null
  // 접수 중인 공고가 없으면 null
  notice: NoticeDetail | null
}

export interface ClosedNotices {
  generation: number | null
  notices: NoticeSummary[]
}

export interface PublicNoticePage {
  generation: number | null
  notices: NoticeSummary[]
  // 서버가 실제로 돌려준 페이지. 요청한 페이지가 범위를 넘으면 마지막 페이지다
  page: number
  totalPages: number
}

// 서버 RecruitingIneligibleReason. 판정 순서대로 적었다
export type IneligibleReason =
  | "NOT_MY_SCHOOL"
  | "ALREADY_APPLIED"
  | "APPLICATION_CLOSED"
  | "ACTIVE_IN_OTHER_SCHOOL"
  | "ACTIVE_IN_GISU"

// 지원 가능 여부 응답 (RecruitingApplicationEligibilityV2Response)
export interface ApplicationEligibility {
  applicationState: "NONE" | "SUBMITTED"
  canApply: boolean
  // 이 공고에 제출한 지원서가 있을 때만 있다
  applicationId: string | null
  // 지원할 수 없는 사유 전부. 지원할 수 있으면 빈 배열
  reasons: IneligibleReason[]
  serverTime: string
}

// 지금 화면이 구분하는 지원 상태. 사유별 안내가 필요하면 ApplicationEligibility를 쓴다
export type ApplyStatus = "available" | "already-applied" | "closed"

// 서버 응답 모양. 서버는 숫자를 모두 문자열로 보낸다

// 공고 카드 (RecruitingNoticeCardV2Response). 마감 공고, 비로그인 목록, 내 지원서 목록이 함께 쓴다
export interface NoticeCardResponse extends Omit<NoticeSummary, "parts"> {
  recruitableTracks: ChallengerTrack[]
}

// 공고 본문 (RecruitingNoticeDetailV2Response)
export interface NoticeDetailResponse extends Omit<NoticeDetail, "parts"> {
  recruitableTracks: ChallengerTrack[]
}

export interface OpenNoticeResponse {
  generation: string | null
  notice: NoticeDetailResponse | null
}

export interface ClosedNoticesResponse {
  generation: string | null
  notices: NoticeCardResponse[]
}

export interface PublicNoticesResponse extends ClosedNoticesResponse {
  page: string
  totalPages: string
}
