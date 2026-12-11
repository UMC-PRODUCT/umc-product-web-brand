import { api } from "./client"
import {
  createMockCurriculumDetail,
  createMockCurriculumList,
} from "./curriculum.mock"
import {
  type CurriculumDetailResponse,
  type CurriculumSummaryResponse,
} from "./curriculum.types"
import { ENDPOINTS } from "./endpoints"
import { type ApiResponse } from "./response"

function roleParams(challengerRoleId: string | null) {
  return challengerRoleId === null ? {} : { params: { challengerRoleId } }
}

export const curriculumApi = {
  getCurriculums: async (
    gisuId: string,
    challengerRoleId: string | null,
  ): Promise<CurriculumSummaryResponse[]> => {
    if (import.meta.env.VITE_API_MOCK === "true")
      return createMockCurriculumList()
    const { data } = await api.get<ApiResponse<CurriculumSummaryResponse[]>>(
      ENDPOINTS.curriculum.list(gisuId),
      roleParams(challengerRoleId),
    )
    return data.result
  },

  getCurriculum: async (
    gisuId: string,
    challengerRoleId: string | null,
    curriculumId: string,
  ): Promise<CurriculumDetailResponse> => {
    if (import.meta.env.VITE_API_MOCK === "true")
      return createMockCurriculumDetail(curriculumId)
    const { data } = await api.get<ApiResponse<CurriculumDetailResponse>>(
      ENDPOINTS.curriculum.detail(gisuId, curriculumId),
      roleParams(challengerRoleId),
    )
    return data.result
  },
}
