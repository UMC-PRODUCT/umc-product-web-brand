import { useMutation } from "@tanstack/react-query"

import { quotaApi } from "@/api/quota.api"

import { toAutoAssignedChapters } from "./autoAssignment"

export function useAutoAssignQuotas(gisuId: string) {
  return useMutation({
    mutationFn: async (chapterId: string | null) =>
      toAutoAssignedChapters(
        await quotaApi.previewQuotas(gisuId, {
          chapterId: chapterId === null ? null : Number(chapterId),
        }),
      ),
  })
}
