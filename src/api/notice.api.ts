import {
  getMockPublicNotices,
  MOCK_CLOSED_NOTICES,
  MOCK_OPEN_NOTICE,
} from "./notice.mock"
import {
  type ApplyStatus,
  type NoticeDetail,
  type NoticeStatus,
  type NoticeSummary,
  type PublicNoticePage,
} from "./notice.types"

// 아직 모두 mock이다. API를 연결할 때 ENDPOINTS에 경로를 추가하고 이 파일의 함수만 실제 요청으로 바꾼다.
// 로그인용 API는 서버에 있고(/recruiting/notices/open, /closed, /{noticeId}, /recruiting/applications/eligibility),
// 비로그인 목록 API는 아직 없다

// 볼 수 없거나 없는 공고. 서버는 사유를 나누지 않고 404로 응답한다
export class NoticeNotFoundError extends Error {}

// 로그인하지 않은 사람이 보는 전체 학교 공고 목록
export async function getPublicNotices(
  status: NoticeStatus,
  page: number,
): Promise<PublicNoticePage> {
  return getMockPublicNotices(status, page)
}

// 로그인한 지원자의 학교가 지금 접수 중인 공고. 서버가 한 건만 주고, 없으면 null이다
export async function getOpenNotice(): Promise<NoticeDetail | null> {
  return MOCK_OPEN_NOTICE
}

// 로그인한 지원자의 학교에서 마감된 공고 목록
export async function getClosedNotices(): Promise<NoticeSummary[]> {
  return [...MOCK_CLOSED_NOTICES]
}

export async function getNotice(noticeId: string): Promise<NoticeDetail> {
  const notice = [MOCK_OPEN_NOTICE, ...MOCK_CLOSED_NOTICES].find(
    (item) => item.noticeId === noticeId,
  )
  if (!notice) throw new NoticeNotFoundError("공고를 찾을 수 없어요.")
  return notice
}

export async function getApplyStatus(_noticeId: string): Promise<ApplyStatus> {
  return "available"
}
