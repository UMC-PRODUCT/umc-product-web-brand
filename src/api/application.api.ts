import {
  createMockApplyForm,
  submitMockApplication,
  uploadMockPortfolioFile,
} from "./application.mock"
import {
  type ApplyFormResponse,
  type SubmitApplicationRequest,
  type SubmitApplicationResponse,
  type SubmitFailure,
  type UploadedApplicationFile,
} from "./application.types"
import { type RecruitingApplicationFormV2Response } from "./applicationForm.types"
import { api } from "./client"
import { ENDPOINTS } from "./endpoints"
import {
  getErrorStatus,
  getServerErrorCode,
  getServerErrorMessage,
} from "./errors"
import { toNoticeError } from "./notice.api"
import { type ApiResponse } from "./response"

// 마감된 공고라 양식을 받을 수 없다. status는 재시도를 막으려고 남긴다(notice.api.ts 참고)
export class NoticeClosedError extends Error {
  readonly status = 409
}

export class SubmitApplicationError extends Error {
  readonly failure: SubmitFailure

  constructor(failure: SubmitFailure, message: string) {
    super(message)
    this.failure = failure
  }
}

const NOTICE_CLOSED_CODE = "RECRUITING-0332"

const NOTICE_CLOSED_MESSAGE = "모집이 마감되어 지원할 수 없어요."
const SUBMIT_FAILED_MESSAGE = "지원서를 제출하지 못했어요."

const SUBMIT_FAILURE_BY_CODE: Record<string, SubmitFailure> = {
  // 이 공고, 같은 기수의 다른 학교, 같은 기수의 다른 회차에 낸 지원서가 있다
  "RECRUITING-0301": "already-applied",
  "RECRUITING-0302": "already-applied",
  "RECRUITING-0303": "already-applied",
  [NOTICE_CLOSED_CODE]: "closed",
  "RECRUITING-0334": "processing",
  "RECRUITING-0322": "busy",
}

// 서버가 락을 최대 10초 기다린다. 기본값(15초)이면 저장된 제출도 응답 없음으로 끝날 수 있어 넉넉히 둔다
const SUBMIT_TIMEOUT_MS = 30_000

const isMock = () => import.meta.env.VITE_API_MOCK === "true"

export async function getApplicationForm(
  noticeId: string,
): Promise<ApplyFormResponse> {
  if (isMock()) return createMockApplyForm(noticeId)
  try {
    const { data } = await api.get<
      ApiResponse<RecruitingApplicationFormV2Response>
    >(ENDPOINTS.application.form(noticeId))
    return data.result
  } catch (error) {
    if (getServerErrorCode(error) === NOTICE_CLOSED_CODE) {
      throw new NoticeClosedError(
        getServerErrorMessage(error) ?? NOTICE_CLOSED_MESSAGE,
      )
    }
    throw toNoticeError(error)
  }
}

function toSubmitFailure(error: unknown): SubmitFailure {
  const failure = SUBMIT_FAILURE_BY_CODE[getServerErrorCode(error) ?? ""]
  if (failure) return failure
  const status = getErrorStatus(error)
  // 응답이 없거나 게이트웨이가 끊었으면(502·504) 서버에는 저장됐을 수 있다
  return status === undefined || status === 502 || status === 504
    ? "unknown"
    : "rejected"
}

// 지원서를 실제로 제출한다. 한 기수에 한 번뿐이고 취소할 수 없으므로 실패해도 자동으로 다시 보내지 않는다.
// 401만 예외로, 공통 클라이언트가 토큰을 갱신한 뒤 한 번 더 보낸다. 서버가 저장하기 전 인증 단계에서
// 거절한 요청이라 중복으로 제출되지 않는다.
// 아직 화면에 연결하지 않았다(submitApplicationPreview 참고)
export async function submitApplication(
  request: SubmitApplicationRequest,
): Promise<SubmitApplicationResponse> {
  if (isMock()) return submitMockApplication(request)
  try {
    const { data } = await api.post<ApiResponse<SubmitApplicationResponse>>(
      ENDPOINTS.application.submit,
      request,
      { timeout: SUBMIT_TIMEOUT_MS },
    )
    return data.result
  } catch (error) {
    throw new SubmitApplicationError(
      toSubmitFailure(error),
      getServerErrorMessage(error) ?? SUBMIT_FAILED_MESSAGE,
    )
  }
}

// 지원하기 화면이 쓰는 가짜 제출. 서버로 보내지 않는다.
// TODO: 포트폴리오 업로드 API와 제출 오류별 안내가 준비되면 화면을 submitApplication으로 바꾸고 지운다
export async function submitApplicationPreview(
  request: SubmitApplicationRequest,
): Promise<SubmitApplicationResponse> {
  return submitMockApplication(request)
}

// 포트폴리오(PDF, 10MB) 파일 업로드. 지원자용 v2 업로드 API가 없어 mock이다
export async function uploadPortfolioFile(
  file: File,
): Promise<UploadedApplicationFile> {
  return uploadMockPortfolioFile(file)
}
