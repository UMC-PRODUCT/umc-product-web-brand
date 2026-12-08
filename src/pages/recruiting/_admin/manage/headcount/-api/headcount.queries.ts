import { queryOptions } from "@tanstack/react-query"

import { quotaApi } from "@/api/quota.api"

import { toHeadcountOverview } from "./headcountOverview"

export const headcountKeys = {
  all: ["headcount"] as const,
  overview: (gisuId: string) => [...headcountKeys.all, gisuId] as const,
}

export const headcountOverviewQuery = (gisuId: string) =>
  queryOptions({
    queryKey: headcountKeys.overview(gisuId),
    queryFn: () => quotaApi.getQuotas(gisuId),
    select: toHeadcountOverview,
    refetchOnWindowFocus: false,
  })
