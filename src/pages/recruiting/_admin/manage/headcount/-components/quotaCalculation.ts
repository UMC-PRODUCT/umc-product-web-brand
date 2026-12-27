import {
  type ChapterQuota,
  type PartApplicantCount,
  type QuotaCellKey,
  type QuotaSummary,
  type SchoolQuotaRow,
} from "./headcountTypes"

export interface ChapterQuotaSummary {
  passQuota: QuotaSummary
  rejected: QuotaSummary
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

export function sumSchoolApplicants(
  row: SchoolQuotaRow,
  parts: readonly PartApplicantCount[],
): number | null {
  const { applicantCountByPart } = row
  if (applicantCountByPart === null) return null
  return parts.reduce(
    (sum, { partId }) => sum + (applicantCountByPart[partId] ?? 0),
    0,
  )
}

export function summarizeQuota(
  parts: readonly PartApplicantCount[],
  rows: readonly SchoolQuotaRow[],
): ChapterQuotaSummary {
  const passQuotaByPart = parts.map(({ partId }): [string, number] => [
    partId,
    sumPartQuota(rows, partId),
  ])
  const rejectedByPart = parts.map(
    ({ partId, applicantCount }): [string, number] => [
      partId,
      applicantCount - sumPartQuota(rows, partId),
    ],
  )
  return {
    passQuota: toSummary(passQuotaByPart),
    rejected: toSummary(rejectedByPart),
  }
}

export function withCellQuota(
  chapter: ChapterQuota,
  cell: QuotaCellKey,
  quota: number,
): ChapterQuota {
  return {
    ...chapter,
    rows: chapter.rows.map((row) =>
      row.schoolId === cell.schoolId
        ? { ...row, quotaByPart: { ...row.quotaByPart, [cell.partId]: quota } }
        : row,
    ),
  }
}

function hasSameQuota(
  row: SchoolQuotaRow,
  baseRow: SchoolQuotaRow,
  parts: readonly PartApplicantCount[],
) {
  return parts.every(
    ({ partId }) =>
      (row.quotaByPart[partId] ?? 0) === (baseRow.quotaByPart[partId] ?? 0),
  )
}

export function findChangedRows(
  chapters: readonly ChapterQuota[],
  baseChapters: readonly ChapterQuota[],
): SchoolQuotaRow[] {
  const baseRowBySchoolId = new Map(
    baseChapters.flatMap(({ rows }) =>
      rows.map((row) => [row.schoolId, row] as const),
    ),
  )
  return chapters.flatMap(({ parts, rows }) =>
    rows.filter((row) => {
      const baseRow = baseRowBySchoolId.get(row.schoolId)
      return baseRow === undefined || !hasSameQuota(row, baseRow, parts)
    }),
  )
}
