import { api } from "./client"
import { ENDPOINTS } from "./endpoints"
import {
  getErrorStatus,
  getServerErrorCode,
  getServerErrorMessage,
} from "./errors"
import {
  getMockPublicNotices,
  MOCK_CLOSED_NOTICES,
  MOCK_GENERATION,
  MOCK_OPEN_NOTICE,
} from "./notice.mock"
import {
  type ApplicationEligibility,
  type ApplyStatus,
  type ClosedNotices,
  type ClosedNoticesResponse,
  type IneligibleReason,
  type NoticeCardResponse,
  type NoticeDetail,
  type NoticeDetailResponse,
  type NoticeStatus,
  type NoticeStatusResponse,
  type NoticeSummary,
  type OpenNotice,
  type OpenNoticeResponse,
  type PublicNoticePage,
  type PublicNoticesResponse,
} from "./notice.types"
import { toNoticeParts } from "./noticePart"
import { type ApiResponse } from "./response"

// 서버 오류를 바꿔 던지는 클래스는 status를 남긴다. 없으면 재시도 조건(isRetryableError)이
// 응답을 받지 못한 오류로 보고 4xx를 한 번 더 요청한다

// 볼 수 없거나 없는 공고. 서버는 사유를 나누지 않고 404로 응답한다
export class NoticeNotFoundError extends Error {
  readonly status = 404
}
// 회원 정보에 학교가 없어 내 학교 공고를 볼 수 없다. message는 서버 문장
export class MemberSchoolMissingError extends Error {
  readonly status = 400
}

const MEMBER_SCHOOL_MISSING_CODE = "MEMBER-0009"

const NOTICE_NOT_FOUND_MESSAGE = "공고를 찾을 수 없어요."
const MEMBER_SCHOOL_MISSING_MESSAGE = "회원 정보에 학교가 없어요."

const STATUS_PARAM: Record<NoticeStatus, NoticeStatusResponse> = {
  open: "OPEN",
  closed: "CLOSED",
}

// 이미 지원한 것으로 안내하는 사유. 한 기수에는 결과와 상관없이 한 번만 지원할 수 있다
const APPLIED_REASONS: ReadonlySet<IneligibleReason> = new Set([
  "ALREADY_APPLIED",
  "ACTIVE_IN_OTHER_SCHOOL",
  "ACTIVE_IN_GISU",
])

const isMock = () => import.meta.env.VITE_API_MOCK === "true"

function toGeneration(generation: string | null): number | null {
  return generation === null ? null : Number(generation)
}

export function toNoticeSummary({
  recruitableTracks,
  ...notice
}: NoticeCardResponse): NoticeSummary {
  return { ...notice, parts: toNoticeParts(recruitableTracks) }
}

export function toNoticeDetail({
  recruitableTracks,
  ...notice
}: NoticeDetailResponse): NoticeDetail {
  return { ...notice, parts: toNoticeParts(recruitableTracks) }
}

// 공고 하나를 다루는 API가 함께 쓰는 오류 구분
export function toNoticeError(error: unknown): unknown {
  if (getServerErrorCode(error) === MEMBER_SCHOOL_MISSING_CODE) {
    return new MemberSchoolMissingError(
      getServerErrorMessage(error) ?? MEMBER_SCHOOL_MISSING_MESSAGE,
    )
  }
  if (getErrorStatus(error) === 404) {
    return new NoticeNotFoundError(NOTICE_NOT_FOUND_MESSAGE)
  }
  return error
}

// 로그인하지 않은 사람이 보는 전체 학교 공고 목록. 6개씩 온다
export async function getPublicNotices(
  status: NoticeStatus,
  page: number,
): Promise<PublicNoticePage> {
  if (isMock()) return getMockPublicNotices(status, page)
  const { data } = await api.get<ApiResponse<PublicNoticesResponse>>(
    ENDPOINTS.notice.public,
    { params: { status: STATUS_PARAM[status], page }, skipAuth: true },
  )
  const { result } = data
  return {
    generation: toGeneration(result.generation),
    notices: result.notices.map(toNoticeSummary),
    page: Number(result.page),
    totalPages: Number(result.totalPages),
  }
}

// 로그인한 지원자의 학교가 지금 접수 중인 공고. 서버가 한 건만 준다
export async function getOpenNotice(): Promise<OpenNotice> {
  if (isMock()) {
    return { generation: MOCK_GENERATION, notice: MOCK_OPEN_NOTICE }
  }
  try {
    const { data } = await api.get<ApiResponse<OpenNoticeResponse>>(
      ENDPOINTS.notice.open,
    )
    const { generation, notice } = data.result
    return {
      generation: toGeneration(generation),
      notice: notice && toNoticeDetail(notice),
    }
  } catch (error) {
    throw toNoticeError(error)
  }
}

// 로그인한 지원자의 학교에서 마감된 공고 목록
export async function getClosedNotices(): Promise<ClosedNotices> {
  if (isMock()) {
    return { generation: MOCK_GENERATION, notices: [...MOCK_CLOSED_NOTICES] }
  }
  try {
    const { data } = await api.get<ApiResponse<ClosedNoticesResponse>>(
      ENDPOINTS.notice.closed,
    )
    const { generation, notices } = data.result
    return {
      generation: toGeneration(generation),
      notices: notices.map(toNoticeSummary),
    }
  } catch (error) {
    throw toNoticeError(error)
  }
}

export async function getNotice(noticeId: string): Promise<NoticeDetail> {
  if (isMock()) {
    const notice = [MOCK_OPEN_NOTICE, ...MOCK_CLOSED_NOTICES].find(
      (item) => item.noticeId === noticeId,
    )
    if (!notice) throw new NoticeNotFoundError(NOTICE_NOT_FOUND_MESSAGE)
    return notice
  }
  try {
    const { data } = await api.get<ApiResponse<NoticeDetailResponse>>(
      ENDPOINTS.notice.detail(noticeId),
    )
    return toNoticeDetail(data.result)
  } catch (error) {
    throw toNoticeError(error)
  }
}

// 지원 가능 여부와 지원할 수 없는 사유 전부
export async function getEligibility(
  noticeId: string,
): Promise<ApplicationEligibility> {
  if (isMock()) {
    return {
      applicationState: "NONE",
      canApply: true,
      applicationId: null,
      reasons: [],
      serverTime: new Date().toISOString(),
    }
  }
  try {
    const { data } = await api.get<ApiResponse<ApplicationEligibility>>(
      ENDPOINTS.application.eligibility,
      { params: { noticeId } },
    )
    return data.result
  } catch (error) {
    throw toNoticeError(error)
  }
}

// 사유가 여러 개면 마감보다 이미 지원한 것을 먼저 알린다.
// 다른 학교 공고(NOT_MY_SCHOOL)는 내 학교 공고만 여는 화면에서는 나오지 않아 따로 나누지 않는다
export function toApplyStatus({
  canApply,
  reasons,
}: Pick<ApplicationEligibility, "canApply" | "reasons">): ApplyStatus {
  if (canApply) return "available"
  return reasons.some((reason) => APPLIED_REASONS.has(reason))
    ? "already-applied"
    : "closed"
}

export async function getApplyStatus(noticeId: string): Promise<ApplyStatus> {
  return toApplyStatus(await getEligibility(noticeId))
}
