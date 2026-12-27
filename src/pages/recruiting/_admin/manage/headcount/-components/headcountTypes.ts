export interface PartApplicantCount {
  partId: string
  label: string
  applicantCount: number
}

export interface SchoolQuotaRow {
  schoolId: string
  schoolName: string
  hasApplicants: boolean
  quotaByPart: Readonly<Record<string, number>>
  applicantCountByPart: Readonly<Record<string, number>> | null
}

export interface QuotaSummary {
  quotaByPart: Readonly<Record<string, number>>
  total: number
}

export interface QuotaCellKey {
  schoolId: string
  partId: string
}

export type AssignmentStatus = "unset" | "auto" | "manual"

export interface ChapterQuota {
  chapterId: string
  chapterName: string
  status: AssignmentStatus
  updatedAt: Date
  parts: readonly PartApplicantCount[]
  rows: readonly SchoolQuotaRow[]
}

export interface AutoAssignedChapter {
  chapterId: string
  quotaBySchoolId: ReadonlyMap<string, Readonly<Record<string, number>>>
}

export interface QuotaSnapshot {
  chapters: readonly ChapterQuota[]
  revision: string | null
}
