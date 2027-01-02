export interface TrackCounts {
  plan: string
  design: string
  webPe: string
  mobilePe: string
}

export type QuotaTrack = keyof TrackCounts

export interface SchoolQuotaResponse extends TrackCounts {
  schoolId: string
  schoolName: string
  totalCount: string
  isSet: boolean
  lastModifiedAt: string | null
  applicantCount?: TrackCounts
}

export interface ChapterQuotaResponse {
  chapterId: string
  chapterName: string
  chapterApplicantCount: TrackCounts
  schools: SchoolQuotaResponse[]
}

export interface RecruitingQuotaV2Response {
  totalApplicantCount: TrackCounts
  aggregatedAt: string
  chapters: ChapterQuotaResponse[]
  revision: string | null
  editableSchoolIds: string[]
  autoAssignableChapterIds: string[]
}

export interface SchoolQuotaEntry extends Record<QuotaTrack, number> {
  schoolId: number
}

export interface RecruitingQuotaSaveV2Request {
  revision: string | null
  schools: SchoolQuotaEntry[]
}

export interface RecruitingQuotaPreviewV2Request {
  chapterId: number | null
}

export interface SchoolQuotaPreviewResponse extends TrackCounts {
  schoolId: string
  schoolName: string
}

export interface ChapterQuotaPreviewResponse {
  chapterId: string
  chapterName: string
  schools: SchoolQuotaPreviewResponse[]
}

export interface RecruitingQuotaPreviewV2Response {
  chapters: ChapterQuotaPreviewResponse[]
}
