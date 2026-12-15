export interface ActivityPartCurriculumMissionResponse {
  missionId: string
  title: string
}

export interface ActivityPartCurriculumWorkbookResponse {
  workbookId: string
  title: string
  missions: ActivityPartCurriculumMissionResponse[]
}

export interface ActivityPartCurriculumItemResponse {
  curriculumId: string
  title: string
  workbookCount: number
  missionCount: number
  workbooks: ActivityPartCurriculumWorkbookResponse[]
}

export interface ActivityPartCurriculumPublicationResponse {
  revision: string
  updatedAt: string
  requestedAt: string
  effectiveAt: string
}

export interface ActivityPartCurriculumResponse {
  partId: string
  partName: string
  revision: string
  updatedAt: string | null
  canEdit: boolean
  currentPublication: ActivityPartCurriculumPublicationResponse | null
  pendingPublication: ActivityPartCurriculumPublicationResponse | null
  curriculums: ActivityPartCurriculumItemResponse[]
}

export interface ActivityPartCurriculumMissionRequest {
  missionId: string | null
  title: string
}

export interface ActivityPartCurriculumWorkbookRequest {
  workbookId: string | null
  title: string
  missions: ActivityPartCurriculumMissionRequest[]
}

export interface ActivityPartCurriculumItemRequest {
  curriculumId: string | null
  title: string
  workbooks: ActivityPartCurriculumWorkbookRequest[]
}

export interface ReplaceActivityPartCurriculumRequest {
  revision: string
  curriculums: ActivityPartCurriculumItemRequest[]
}

export interface PublishActivityPartCurriculumRequest {
  revision: string
}
