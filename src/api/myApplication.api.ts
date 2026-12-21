import { getMockMyApplications } from "./myApplication.mock"
import {
  type MyApplicationDetail,
  type MyApplicationSummary,
  type SubmittedAnswersResponse,
} from "./myApplication.types"
import { getMockSubmittedAnswers } from "./submittedAnswers.mock"

// 아직 모두 mock이다. API를 연결할 때 ENDPOINTS에 경로를 추가하고 이 파일의 함수만 실제 요청으로 바꾼다

// 없거나 본인 것이 아닌 지원서
export class MyApplicationNotFoundError extends Error {}

export async function getMyApplications(): Promise<MyApplicationSummary[]> {
  return getMockMyApplications()
}

export async function getMyApplication(
  applicationId: string,
): Promise<MyApplicationDetail> {
  const application = getMockMyApplications().find(
    (item) => item.applicationId === applicationId,
  )
  if (!application) {
    throw new MyApplicationNotFoundError("지원 내역을 찾을 수 없어요.")
  }
  return application
}

// GET /api/v2/recruiting/applications/{applicationId}/answers (RECRUITING-APPLICATION-205)
export async function getSubmittedAnswers(
  applicationId: string,
): Promise<SubmittedAnswersResponse> {
  const answers = getMockSubmittedAnswers(applicationId)
  if (!answers) {
    throw new MyApplicationNotFoundError("지원 내역을 찾을 수 없어요.")
  }
  return answers
}
