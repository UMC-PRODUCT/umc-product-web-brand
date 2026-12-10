import { queryOptions, skipToken } from "@tanstack/react-query"

import { curriculumApi } from "@/api/curriculum.api"

import { toCurriculumCards } from "./curriculumCards"

export const curriculumKeys = {
  all: ["curriculum"] as const,
  list: (gisuId: string, challengerRoleId: string | null) =>
    [...curriculumKeys.all, gisuId, challengerRoleId, "list"] as const,
  detail: (
    gisuId: string,
    challengerRoleId: string | null,
    curriculumId: string | null,
  ) =>
    [
      ...curriculumKeys.all,
      gisuId,
      challengerRoleId,
      "detail",
      curriculumId,
    ] as const,
}

export const curriculumListQuery = (
  gisuId: string,
  challengerRoleId: string | null,
) =>
  queryOptions({
    queryKey: curriculumKeys.list(gisuId, challengerRoleId),
    queryFn: () => curriculumApi.getCurriculums(gisuId, challengerRoleId),
    refetchOnWindowFocus: false,
  })

export const curriculumCardsQuery = (
  gisuId: string,
  challengerRoleId: string | null,
  curriculumId: string | null,
) =>
  queryOptions({
    queryKey: curriculumKeys.detail(gisuId, challengerRoleId, curriculumId),
    queryFn:
      curriculumId === null
        ? skipToken
        : () =>
            curriculumApi.getCurriculum(gisuId, challengerRoleId, curriculumId),
    select: toCurriculumCards,
    refetchOnWindowFocus: false,
  })
