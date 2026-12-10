import { type RecruitingQuotaPreviewV2Response } from "@/api/quota.types"

import { type AutoAssignedChapter } from "../-components/headcountTypes"
import { toQuotaByPart } from "./headcountOverview"

export function toAutoAssignedChapters({
  chapters,
}: RecruitingQuotaPreviewV2Response): AutoAssignedChapter[] {
  return chapters.map(({ chapterId, schools }) => ({
    chapterId,
    quotaBySchoolId: new Map(
      schools.map((school) => [school.schoolId, toQuotaByPart(school)]),
    ),
  }))
}
