import {
  type ChapterQuota,
  type PartApplicantCount,
  type QuotaCellKey,
  type QuotaSummary,
  type SchoolQuotaRow,
} from "./headcountTypes"

export interface ChapterQuotaSummary {
  chapterTotal: QuotaSummary
  remainder: QuotaSummary
}

export interface QuotaLimit {
  partLabel: string
  assignable: number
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

function findPart(chapter: ChapterQuota, partId: string) {
  return chapter.parts.find((part) => part.partId === partId)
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

export function getAssignableQuota(chapter: ChapterQuota, cell: QuotaCellKey) {
  const applicantCount = findPart(chapter, cell.partId)?.applicantCount ?? 0
  const otherSchools = chapter.rows.filter(
    ({ schoolId }) => schoolId !== cell.schoolId,
  )
  return Math.max(0, applicantCount - sumPartQuota(otherSchools, cell.partId))
}

export function isPartOverAssigned(chapter: ChapterQuota, partId: string) {
  const applicantCount = findPart(chapter, partId)?.applicantCount ?? 0
  return sumPartQuota(chapter.rows, partId) > applicantCount
}

export function hasOverAssignedPart(chapter: ChapterQuota) {
  return chapter.parts.some(({ partId }) => isPartOverAssigned(chapter, partId))
}

export function getNewlyExceededLimit(
  chapter: ChapterQuota,
  cell: QuotaCellKey,
  nextQuota: number,
): QuotaLimit | null {
  const part = findPart(chapter, cell.partId)
  const row = chapter.rows.find(({ schoolId }) => schoolId === cell.schoolId)
  if (!part || !row) return null

  const assignable = getAssignableQuota(chapter, cell)
  const wasWithinLimit = quotaOf(row, cell.partId) <= assignable
  const exceedsNow = nextQuota > assignable
  return wasWithinLimit && exceedsNow
    ? { partLabel: part.label, assignable }
    : null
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
