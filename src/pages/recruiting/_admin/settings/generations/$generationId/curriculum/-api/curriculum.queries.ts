import { queryOptions } from "@tanstack/react-query"

import { curriculumApi } from "@/api/curriculum.api"

export const curriculumKeys = {
  all: ["curriculum"] as const,
  part: (gisuId: string, challengerRoleId: string | null, partId: string) =>
    [...curriculumKeys.all, gisuId, challengerRoleId, "part", partId] as const,
}

export const partCurriculumQuery = (
  gisuId: string,
  challengerRoleId: string | null,
  partId: string,
) =>
  queryOptions({
    queryKey: curriculumKeys.part(gisuId, challengerRoleId, partId),
    queryFn: () =>
      curriculumApi.getPartCurriculum(gisuId, challengerRoleId, partId),
    refetchOnWindowFocus: false,
  })
