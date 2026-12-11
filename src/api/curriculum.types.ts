export type ChallengerPart =
  | "PLAN"
  | "DESIGN"
  | "WEB_PRODUCT_ENGINEER"
  | "MOBILE_PRODUCT_ENGINEER"
  | "WEB"
  | "ANDROID"
  | "IOS"
  | "NODEJS"
  | "SPRINGBOOT"
  | "ADMIN"

export type WorkbookType = "MAIN" | "EXTRA"

export type WorkbookStatus = "DRAFT" | "READY" | "RELEASED"

export type MissionType = "LINK" | "MEMO" | "PLAIN"

export interface CurriculumWeekSummaryResponse {
  weekId: string
  weekNo: string
  extra: boolean
  title: string
  workbookCount: string
  missionCount: string
}

export interface CurriculumSummaryResponse {
  curriculumId: string
  part: ChallengerPart
  title: string
  workbookCount: string
  missionCount: string
  weeks: CurriculumWeekSummaryResponse[]
}

export interface CurriculumMissionResponse {
  missionId: string
  title: string
  description: string | null
  missionType: MissionType | null
  necessary: boolean
}

export interface CurriculumWorkbookResponse {
  workbookId: string
  title: string
  description: string | null
  url: string | null
  content: string | null
  type: WorkbookType | null
  status: WorkbookStatus | null
  missions: CurriculumMissionResponse[]
}

export interface CurriculumWeekResponse {
  weekId: string
  weekNo: string
  extra: boolean
  title: string
  startAt: string
  endAt: string
  workbooks: CurriculumWorkbookResponse[]
}

export interface CurriculumDetailResponse {
  curriculumId: string
  part: ChallengerPart
  title: string
  weeks: CurriculumWeekResponse[]
}
