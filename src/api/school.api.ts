import { MOCK_SCHOOLS } from "./school.mock"
import { type SchoolSummary } from "./school.types"

export const schoolApi = {
  // 서버 v2 학교 목록 API가 나오면 ENDPOINTS.school.list(generationId) 호출로 바꾼다
  list: async (_generationId: string): Promise<readonly SchoolSummary[]> =>
    MOCK_SCHOOLS,
}
