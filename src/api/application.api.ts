import {
  submitMockApplication,
  uploadMockPortfolioFile,
} from "./application.mock"
import {
  type SubmitApplicationRequest,
  type SubmitApplicationResponse,
  type UploadedApplicationFile,
} from "./application.types"
import { createMockApplicationForm } from "./applicationForm.mock"
import { type RecruitingApplicationFormV2Response } from "./applicationForm.types"

// 지원서 양식 조회·제출 API 연결 전이라 mock으로 연결한다.
// 서버 경로는 ENDPOINTS.application에 있다. 연결할 때 이 파일의 함수만 실제 요청으로 바꾼다

// GET /api/v2/recruiting/notices/{noticeId}/application-form
export async function getApplicationForm(
  noticeId: string,
): Promise<RecruitingApplicationFormV2Response> {
  return createMockApplicationForm(noticeId)
}

// POST /api/v2/recruiting/applications (201)
export async function submitApplication(
  request: SubmitApplicationRequest,
): Promise<SubmitApplicationResponse> {
  return submitMockApplication(request)
}

// 포트폴리오(PORTFOLIO 카테고리, PDF, 200MB) 파일 업로드. v2 storage 업로드 경로를 확인하지 못해 mock이다
export async function uploadPortfolioFile(
  file: File,
): Promise<UploadedApplicationFile> {
  return uploadMockPortfolioFile(file)
}
