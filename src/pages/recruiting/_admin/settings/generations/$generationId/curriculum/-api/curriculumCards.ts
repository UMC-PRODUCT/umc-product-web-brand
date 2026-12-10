import {
  type ChallengerPart,
  type CurriculumDetailResponse,
  type CurriculumSummaryResponse,
} from "@/api/curriculum.types"

import { type CurriculumPart } from "../-components/curriculumParts"
import { type Curriculum } from "../-components/curriculumTypes"

const API_PART_BY_PART: Record<CurriculumPart, ChallengerPart> = {
  pm: "PLAN",
  design: "DESIGN",
  web: "WEB_PRODUCT_ENGINEER",
  mobile: "MOBILE_PRODUCT_ENGINEER",
}

export function findCurriculumId(
  curriculums: readonly CurriculumSummaryResponse[],
  part: CurriculumPart,
): string | null {
  const apiPart = API_PART_BY_PART[part]
  return (
    curriculums.find((curriculum) => curriculum.part === apiPart)
      ?.curriculumId ?? null
  )
}

export function toCurriculumCards(
  detail: CurriculumDetailResponse,
): Curriculum[] {
  return detail.weeks.map((week) => ({
    id: week.weekId,
    title: week.title,
    workbooks: week.workbooks.map((workbook) => ({
      id: workbook.workbookId,
      title: workbook.title,
      missions: workbook.missions.map((mission) => ({
        id: mission.missionId,
        title: mission.title,
      })),
    })),
  }))
}
