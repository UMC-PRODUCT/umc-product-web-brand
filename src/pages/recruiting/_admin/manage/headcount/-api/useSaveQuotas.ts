import { useMutation, useQueryClient } from "@tanstack/react-query"

import { quotaApi } from "@/api/quota.api"

import {
  type ChapterQuota,
  type QuotaSnapshot,
} from "../-components/headcountTypes"
import { headcountKeys } from "./headcount.queries"
import { toQuotaSaveRequest } from "./quotaSaveRequest"

interface QuotaDraftToSave {
  chapters: readonly ChapterQuota[]
  base: QuotaSnapshot
}

export function useSaveQuotas(
  gisuId: string,
  onSaved: (savedChapters: readonly ChapterQuota[]) => void,
) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ chapters, base }: QuotaDraftToSave) =>
      quotaApi.saveQuotas(gisuId, toQuotaSaveRequest(chapters, base)),
    onSuccess: async (_, { chapters }) => {
      onSaved(chapters)
      await queryClient.invalidateQueries({
        queryKey: headcountKeys.overview(gisuId),
      })
    },
  })
}
