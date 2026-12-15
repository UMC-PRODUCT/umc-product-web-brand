import { api } from "./client"
import {
  getMockPartCurriculum,
  publishMockPartCurriculum,
  replaceMockPartCurriculum,
} from "./curriculum.mock"
import {
  type ActivityPartCurriculumPublicationResponse,
  type ActivityPartCurriculumResponse,
  type PublishActivityPartCurriculumRequest,
  type ReplaceActivityPartCurriculumRequest,
} from "./curriculum.types"
import { ENDPOINTS } from "./endpoints"
import { type ApiResponse } from "./response"

function roleParams(challengerRoleId: string | null) {
  return challengerRoleId === null ? {} : { params: { challengerRoleId } }
}

export const curriculumApi = {
  getPartCurriculum: async (
    gisuId: string,
    challengerRoleId: string | null,
    partId: string,
  ): Promise<ActivityPartCurriculumResponse> => {
    if (import.meta.env.VITE_API_MOCK === "true")
      return getMockPartCurriculum(gisuId, partId)
    const { data } = await api.get<ApiResponse<ActivityPartCurriculumResponse>>(
      ENDPOINTS.curriculum.part(gisuId, partId),
      roleParams(challengerRoleId),
    )
    return data.result
  },

  replacePartCurriculum: async (
    gisuId: string,
    challengerRoleId: string | null,
    partId: string,
    request: ReplaceActivityPartCurriculumRequest,
  ): Promise<ActivityPartCurriculumResponse> => {
    if (import.meta.env.VITE_API_MOCK === "true")
      return replaceMockPartCurriculum(gisuId, partId, request)
    const { data } = await api.put<ApiResponse<ActivityPartCurriculumResponse>>(
      ENDPOINTS.curriculum.part(gisuId, partId),
      request,
      roleParams(challengerRoleId),
    )
    return data.result
  },

  publishPartCurriculum: async (
    gisuId: string,
    challengerRoleId: string | null,
    partId: string,
    request: PublishActivityPartCurriculumRequest,
  ): Promise<ActivityPartCurriculumPublicationResponse> => {
    if (import.meta.env.VITE_API_MOCK === "true")
      return publishMockPartCurriculum(gisuId, partId, request)
    const { data } = await api.post<
      ApiResponse<ActivityPartCurriculumPublicationResponse>
    >(
      ENDPOINTS.curriculum.publish(gisuId, partId),
      request,
      roleParams(challengerRoleId),
    )
    return data.result
  },
}
