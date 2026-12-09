import { useMutation, useQueryClient } from "@tanstack/react-query"

import { quotaApi } from "@/api/quota.api"
import { type RecruitingQuotaSaveV2Request } from "@/api/quota.types"

import { headcountKeys } from "./headcount.queries"

export function useSaveQuotas(gisuId: string, onSaved: () => void) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (request: RecruitingQuotaSaveV2Request) =>
      quotaApi.saveQuotas(gisuId, request),
    onSuccess: async () => {
      onSaved()
      await queryClient.invalidateQueries({
        queryKey: headcountKeys.overview(gisuId),
      })
    },
  })
}
