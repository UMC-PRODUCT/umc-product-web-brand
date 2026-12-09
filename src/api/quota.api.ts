import { api } from "./client"
import { ENDPOINTS } from "./endpoints"
import { createMockQuotaOverview, saveMockQuotas } from "./quota.mock"
import {
  type RecruitingQuotaSaveV2Request,
  type RecruitingQuotaV2Response,
} from "./quota.types"
import { type ApiResponse } from "./response"

export const quotaApi = {
  getQuotas: async (gisuId: string): Promise<RecruitingQuotaV2Response> => {
    if (import.meta.env.VITE_API_MOCK === "true")
      return createMockQuotaOverview()
    const { data } = await api.get<ApiResponse<RecruitingQuotaV2Response>>(
      ENDPOINTS.quota.list(gisuId),
    )
    return data.result
  },

  saveQuotas: async (
    gisuId: string,
    request: RecruitingQuotaSaveV2Request,
  ): Promise<void> => {
    if (import.meta.env.VITE_API_MOCK === "true") {
      saveMockQuotas(request)
      return
    }
    await api.patch(ENDPOINTS.quota.save(gisuId), request)
  },
}
