import { MOCK_SCHOOLS } from "./school.mock"
import { type SchoolSummary } from "./school.types"

export const schoolApi = {
  // 학교 API가 나오면 ENDPOINTS에 경로를 추가하고 이 함수만 실제 요청으로 바꾼다
  list: async (_generationId: string): Promise<readonly SchoolSummary[]> =>
    MOCK_SCHOOLS,
}
