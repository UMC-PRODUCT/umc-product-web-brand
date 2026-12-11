import { api } from "./client"
import { ENDPOINTS } from "./endpoints"
import {
  createMockGeneration,
  GenerationCreateError,
  GenerationUpdateError,
  getSampleGeneration,
  listMockGenerations,
  removeMockGeneration,
  restoreMockGeneration,
  updateMockGeneration,
} from "./generation.mock"
import {
  type Generation,
  type GenerationInput,
  type RecruitingGisuV2Response,
} from "./generation.types"
import { toCreateGenerationRequest, toGeneration } from "./generationPeriod"
import { type ApiResponse } from "./response"

export { GenerationCreateError, GenerationUpdateError, getSampleGeneration }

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
    input: GenerationInput,
  ): Promise<Generation> => {
    if (import.meta.env.VITE_API_MOCK === "true")
      return createMockGeneration(input)
    const { data } = await api.post<ApiResponse<RecruitingGisuV2Response>>(
      ENDPOINTS.gisu.create,
      toCreateGenerationRequest(input),
      roleParams(challengerRoleId),
    )
    return toGeneration(data.result)
  },

  // 수정·삭제·되돌리기는 아직 서버 API가 없어 mock을 유지한다
  update: async (id: string, input: GenerationInput): Promise<void> => {
    updateMockGeneration(id, input)
  },

  remove: async (id: string): Promise<void> => {
    removeMockGeneration(id)
  },

  // 삭제 토스트의 "되돌리기"에서 부른다
  restore: async (id: string): Promise<void> => {
    restoreMockGeneration(id)
  },
}
