import {
  type ChapterQuotaResponse,
  type QuotaTrack,
  type RecruitingQuotaV2Response,
  type SchoolQuotaResponse,
  type TrackCounts,
} from "@/api/quota.types"

import {
  type AssignmentStatus,
  type ChapterQuota,
  type PartApplicantCount,
  type SchoolQuotaRow,
} from "../-components/headcountTypes"

export interface HeadcountOverview {
  applicants: readonly PartApplicantCount[]
  applicantsAggregatedAt: Date
  chapters: readonly ChapterQuota[]
  revision: string | null
  editableSchoolIds: readonly string[]
  autoAssignableChapterIds: readonly string[]
}

const QUOTA_PARTS: readonly { track: QuotaTrack; label: string }[] = [
  { track: "plan", label: "PM" },
  { track: "design", label: "Design" },
  { track: "webPe", label: "Web PE" },
  { track: "mobilePe", label: "Mobile PE" },
]

const SAVED_QUOTA_STATUS: AssignmentStatus = "manual"
const MILLISECOND_FRACTION = /(\.\d{3})\d+/

export function parseInstant(value: string) {
  return new Date(value.replace(MILLISECOND_FRACTION, "$1"))
}

function toPartCounts(counts: TrackCounts): PartApplicantCount[] {
  return QUOTA_PARTS.map(({ track, label }) => ({
    partId: track,
    label,
    applicantCount: Number(counts[track]),
  }))
}

export function toQuotaByPart(counts: TrackCounts): Record<string, number> {
  return Object.fromEntries(
    QUOTA_PARTS.map(({ track }) => [track, Number(counts[track])]),
  )
}

function hasAnyCount(countByPart: Readonly<Record<string, number>>) {
  return Object.values(countByPart).some((count) => count > 0)
}

function toSchoolRow(school: SchoolQuotaResponse): SchoolQuotaRow {
  const applicantCountByPart = school.applicantCount
    ? toQuotaByPart(school.applicantCount)
    : null
  const quotaByPart = toQuotaByPart(school)
  const mayHaveApplicants =
    applicantCountByPart === null || hasAnyCount(applicantCountByPart)
  return {
    schoolId: school.schoolId,
    schoolName: school.schoolName,
    isAssignable: mayHaveApplicants || hasAnyCount(quotaByPart),
    quotaByPart,
    applicantCountByPart,
  }
}

function findLatestModifiedAt(schools: readonly SchoolQuotaResponse[]) {
  const times = schools.flatMap(({ lastModifiedAt }) =>
    lastModifiedAt ? [parseInstant(lastModifiedAt).getTime()] : [],
  )
  return times.length > 0 ? new Date(Math.max(...times)) : null
}

function toChapterQuota(
  chapter: ChapterQuotaResponse,
  applicantsAggregatedAt: Date,
): ChapterQuota {
  const hasSavedQuota = chapter.schools.some(({ isSet }) => isSet)
  return {
    chapterId: chapter.chapterId,
    chapterName: chapter.chapterName,
    status: hasSavedQuota ? SAVED_QUOTA_STATUS : "unset",
    updatedAt: findLatestModifiedAt(chapter.schools) ?? applicantsAggregatedAt,
    parts: toPartCounts(chapter.chapterApplicantCount),
    rows: chapter.schools.map(toSchoolRow),
  }
}

export function toHeadcountOverview(
  response: RecruitingQuotaV2Response,
): HeadcountOverview {
  const applicantsAggregatedAt = parseInstant(response.aggregatedAt)
  return {
    applicants: toPartCounts(response.totalApplicantCount),
    applicantsAggregatedAt,
    chapters: response.chapters.map((chapter) =>
      toChapterQuota(chapter, applicantsAggregatedAt),
    ),
    revision: response.revision,
    editableSchoolIds: response.editableSchoolIds,
    autoAssignableChapterIds: response.autoAssignableChapterIds,
  }
}
