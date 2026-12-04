import {
  type PartApplicantCount,
  type QuotaSummary,
  type SchoolQuotaRow,
} from "./headcountTypes"

export interface ChapterQuotaSummary {
  chapterTotal: QuotaSummary
  remainder: QuotaSummary
}

function quotaOf(row: SchoolQuotaRow, partId: string) {
  return row.hasApplicants ? (row.quotaByPart[partId] ?? 0) : 0
}

function sumPartQuota(rows: readonly SchoolQuotaRow[], partId: string) {
  return rows.reduce((sum, row) => sum + quotaOf(row, partId), 0)
}

function toSummary(countByPart: readonly [string, number][]): QuotaSummary {
  return {
    quotaByPart: Object.fromEntries(countByPart),
    total: countByPart.reduce((sum, [, count]) => sum + count, 0),
  }
}

export function sumSchoolQuota(
  row: SchoolQuotaRow,
  parts: readonly PartApplicantCount[],
) {
  return parts.reduce((sum, { partId }) => sum + quotaOf(row, partId), 0)
}

export function summarizeQuota(
  parts: readonly PartApplicantCount[],
  rows: readonly SchoolQuotaRow[],
): ChapterQuotaSummary {
  const assignedByPart = parts.map(({ partId }): [string, number] => [
    partId,
    sumPartQuota(rows, partId),
  ])
  const remainderByPart = parts.map(
    ({ partId, applicantCount }): [string, number] => [
      partId,
      Math.max(0, applicantCount - sumPartQuota(rows, partId)),
    ],
  )
  return {
    chapterTotal: toSummary(assignedByPart),
    remainder: toSummary(remainderByPart),
  }
}
