import { api } from "./client"
import { ENDPOINTS } from "./endpoints"
import { getErrorStatus } from "./errors"
import { getMockMyApplications } from "./myApplication.mock"
import {
  type ApplicationResult,
  type ApplicationResultResponse,
  type AppliedNoticeResponse,
  type MyApplicationCardResponse,
  type MyApplicationDetail,
  type MyApplicationSummary,
  type MyApplicationsResponse,
  type SubmittedAnswersResponse,
} from "./myApplication.types"
import { toNoticeDetail, toNoticeSummary } from "./notice.api"
import { toNoticePart } from "./noticePart"
import { type ApiResponse } from "./response"
import { getMockSubmittedAnswers } from "./submittedAnswers.mock"

// 없거나 본인 것이 아닌 지원서. 서버는 둘을 구분하지 않고 404로 응답한다.
// status는 재시도를 막으려고 남긴다(notice.api.ts 참고)
export class MyApplicationNotFoundError extends Error {
  readonly status = 404
}

const NOT_FOUND_MESSAGE = "지원 내역을 찾을 수 없어요."

const RESULTS: Record<ApplicationResultResponse, ApplicationResult> = {
  PENDING: "pending",
  DOCUMENT_PASSED: "document-passed",
  ACCEPTED: "passed",
  REJECTED: "failed",
}

const isMock = () => import.meta.env.VITE_API_MOCK === "true"

// 목록과 상세가 함께 갖는 값
function toCommonFields({
  applicationId,
  submittedAt,
  result,
  noticeStatus,
}: Omit<MyApplicationCardResponse, "notice">): Omit<
  MyApplicationSummary,
  "notice"
> {
  return {
    applicationId,
    submittedAt,
    // 서버에 결과 값이 늘어나면 발표 전으로 보여 준다
    result: RESULTS[result] ?? "pending",
    noticeStatus: noticeStatus === "OPEN" ? "open" : "closed",
    // 면접 일정은 v2 조회 API가 나오면 연결한다
    interview: null,
  }
}

function toMyApplicationError(error: unknown): unknown {
  return getErrorStatus(error) === 404
    ? new MyApplicationNotFoundError(NOT_FOUND_MESSAGE)
    : error
}

// 제출한 지원서 전부. 서버가 제출 최신순으로 준다
export async function getMyApplications(): Promise<MyApplicationSummary[]> {
  if (isMock()) return getMockMyApplications()
  const { data } = await api.get<ApiResponse<MyApplicationsResponse>>(
    ENDPOINTS.myApplication.list,
  )
  return data.result.applications.map((application) => ({
    ...toCommonFields(application),
    notice: toNoticeSummary(application.notice),
  }))
}

export async function getMyApplication(
  applicationId: string,
): Promise<MyApplicationDetail> {
  if (isMock()) {
    const application = getMockMyApplications().find(
      (item) => item.applicationId === applicationId,
    )
    if (!application) throw new MyApplicationNotFoundError(NOT_FOUND_MESSAGE)
    return application
  }
  try {
    const { data } = await api.get<ApiResponse<AppliedNoticeResponse>>(
      ENDPOINTS.myApplication.detail(applicationId),
    )
    return {
      ...toCommonFields(data.result),
      part: toNoticePart(data.result.appliedTrack),
      notice: toNoticeDetail(data.result.notice),
    }
  } catch (error) {
    throw toMyApplicationError(error)
  }
}

export async function getSubmittedAnswers(
  applicationId: string,
): Promise<SubmittedAnswersResponse> {
  if (isMock()) {
    const answers = getMockSubmittedAnswers(applicationId)
    if (!answers) throw new MyApplicationNotFoundError(NOT_FOUND_MESSAGE)
    return answers
  }
  try {
    const { data } = await api.get<ApiResponse<SubmittedAnswersResponse>>(
      ENDPOINTS.myApplication.answers(applicationId),
    )
    return data.result
  } catch (error) {
    throw toMyApplicationError(error)
  }
}
