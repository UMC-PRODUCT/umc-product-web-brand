import {
  type SubmitApplicationRequest,
  type SubmitApplicationResponse,
  type UploadedApplicationFile,
} from "./application.types"

// 서버 지원서 제출·파일 업로드 API 연결 전까지 쓰는 mock. 개인정보나 실제 파일은 다루지 않는다
const MOCK_DELAY_MS = 600

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export async function submitMockApplication(
  _request: SubmitApplicationRequest,
): Promise<SubmitApplicationResponse> {
  await wait(MOCK_DELAY_MS)
  return { applicationId: "mock-application-1" }
}

let mockFileSequence = 0

export async function uploadMockPortfolioFile(
  file: File,
): Promise<UploadedApplicationFile> {
  await wait(MOCK_DELAY_MS)
  mockFileSequence += 1
  return { fileId: `mock-file-${mockFileSequence}`, name: file.name }
}
