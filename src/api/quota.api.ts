import { api } from "./client"
import { ENDPOINTS } from "./endpoints"
import { createMockQuotaOverview } from "./quota.mock"
import { type RecruitingQuotaV2Response } from "./quota.types"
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
}
