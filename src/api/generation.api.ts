import { api } from "./client"
import { ENDPOINTS } from "./endpoints"
import {
  createMockGeneration,
  GenerationCreateError,
  GenerationNotFoundError,
  GenerationUpdateError,
  getMockGenerationDetail,
  listMockGenerations,
  removeMockGeneration,
  updateMockGeneration,
} from "./generation.mock"
import {
  type Generation,
  type GenerationCreateInput,
  type GenerationDetail,
  type GenerationUpdateInput,
  type RecruitingGisuDetailV2Response,
  type RecruitingGisuV2Response,
  type RecruitingGisuWithPartsV2Response,
} from "./generation.types"
import {
  toCreateGenerationRequest,
  toGeneration,
  toGenerationDetail,
  toUpdateGenerationRequest,
} from "./generationPeriod"
import { type ApiResponse } from "./response"

export { GenerationCreateError, GenerationNotFoundError, GenerationUpdateError }

function roleParams(challengerRoleId: string | null) {
  return challengerRoleId === null ? {} : { params: { challengerRoleId } }
}

function sortByGenerationDesc(generations: Generation[]): Generation[] {
  return [...generations].sort(
    (a, b) => Number(b.generation) - Number(a.generation),
  )
}

export const generationApi = {
  // 최근 기수부터
  list: async (challengerRoleId: string | null): Promise<Generation[]> => {
    if (import.meta.env.VITE_API_MOCK === "true") return listMockGenerations()
    const { data } = await api.get<ApiResponse<RecruitingGisuV2Response[]>>(
      ENDPOINTS.gisu.list,
      roleParams(challengerRoleId),
    )
    return sortByGenerationDesc(data.result.map(toGeneration))
  },

  create: async (
    challengerRoleId: string | null,
    input: GenerationCreateInput,
  ): Promise<Generation> => {
    if (import.meta.env.VITE_API_MOCK === "true")
      return createMockGeneration(input)
    const { data } = await api.post<
      ApiResponse<RecruitingGisuWithPartsV2Response>
    >(
      ENDPOINTS.gisu.create,
      toCreateGenerationRequest(input),
      roleParams(challengerRoleId),
    )
    return toGeneration(data.result)
  },

  // 기수 관리 화면. 활동 파트와 수정·삭제 가능 여부(canEdit, canEditParts, canDelete)를 함께 받는다
  detail: async (
    gisuId: string,
    challengerRoleId: string | null,
  ): Promise<GenerationDetail> => {
    if (import.meta.env.VITE_API_MOCK === "true")
      return getMockGenerationDetail(gisuId)
    const { data } = await api.get<ApiResponse<RecruitingGisuDetailV2Response>>(
      ENDPOINTS.gisu.detail(gisuId),
      roleParams(challengerRoleId),
    )
    return toGenerationDetail(data.result)
  },

  update: async (
    gisuId: string,
    challengerRoleId: string | null,
    input: GenerationUpdateInput,
  ): Promise<Generation> => {
    if (import.meta.env.VITE_API_MOCK === "true")
      return updateMockGeneration(gisuId, input)
    const { data } = await api.patch<ApiResponse<RecruitingGisuV2Response>>(
      ENDPOINTS.gisu.update(gisuId),
      toUpdateGenerationRequest(input),
      roleParams(challengerRoleId),
    )
    return toGeneration(data.result)
  },

  // 서버에 복구 API가 없어 "되돌리기"는 이 요청을 늦춰 보내는 식으로 처리한다 (generationDeleteQueue.ts)
  remove: async (
    gisuId: string,
    challengerRoleId: string | null,
  ): Promise<void> => {
    if (import.meta.env.VITE_API_MOCK === "true") {
      removeMockGeneration(gisuId)
      return
    }
    await api.delete(
      ENDPOINTS.gisu.remove(gisuId),
      roleParams(challengerRoleId),
    )
  },
}
