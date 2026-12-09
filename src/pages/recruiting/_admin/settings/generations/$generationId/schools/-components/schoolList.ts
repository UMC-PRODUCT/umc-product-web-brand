import { z } from "zod"

import { type SchoolChapter, type SchoolSummary } from "@/api/school.types"

export const ALL_CHAPTERS_TAB = "all"
export const SCHOOLS_PAGE_SIZE = 18

export const SCHOOL_SORT_VALUES = ["name", "chapter", "members"] as const
export type SchoolSort = (typeof SCHOOL_SORT_VALUES)[number]
export const DEFAULT_SCHOOL_SORT: SchoolSort = "name"

export const SCHOOL_SORT_OPTIONS: { value: SchoolSort; label: string }[] = [
  { value: "name", label: "학교 이름 순" },
  { value: "chapter", label: "지부 순" },
  { value: "members", label: "인원 순" },
]

const schoolSearchSchema = z.object({
  chapter: z.string().optional().catch(undefined),
  q: z.string().optional().catch(undefined),
  sort: z.enum(SCHOOL_SORT_VALUES).optional().catch(undefined),
  page: z.coerce.number().int().min(1).optional().catch(undefined),
})

export type SchoolSearch = z.infer<typeof schoolSearchSchema>

export function parseSchoolSearch(
  search: Record<string, unknown>,
): SchoolSearch {
  return schoolSearchSchema.parse(search)
}

export function extractChapters(
  schools: readonly SchoolSummary[],
): SchoolChapter[] {
  const seen = new Set<string>()
  const chapters: SchoolChapter[] = []
  // 지부가 아직 없는 신규 학교는 별도 탭을 만들지 않고 "전체" 탭에만 노출한다 (추후 정책이 바뀔 수 있음)
  for (const { chapterId, chapterName } of schools) {
    if (chapterId === null || chapterName === null || seen.has(chapterId)) {
      continue
    }
    seen.add(chapterId)
    chapters.push({ chapterId, chapterName })
  }
  return chapters
}

export function resolveSelectedChapter(
  chapters: readonly SchoolChapter[],
  chapter?: string,
): string {
  if (!chapter) return ALL_CHAPTERS_TAB
  return chapters.some(({ chapterId }) => chapterId === chapter)
    ? chapter
    : ALL_CHAPTERS_TAB
}

export function filterSchools(
  schools: readonly SchoolSummary[],
  { chapter, q }: Pick<SchoolSearch, "chapter" | "q">,
): SchoolSummary[] {
  const activeChapter = chapter && chapter !== ALL_CHAPTERS_TAB ? chapter : null
  const keyword = q?.trim().toLowerCase() ?? ""

  return schools.filter(
    (school) =>
      (!activeChapter || school.chapterId === activeChapter) &&
      (!keyword || school.schoolName.toLowerCase().includes(keyword)),
  )
}

const compareKorean = (a: string, b: string) => a.localeCompare(b, "ko")

const SCHOOL_COMPARATORS: Record<
  SchoolSort,
  (a: SchoolSummary, b: SchoolSummary) => number
> = {
  name: (a, b) => compareKorean(a.schoolName, b.schoolName),
  chapter: (a, b) => {
    if (a.chapterName === null && b.chapterName === null) {
      return compareKorean(a.schoolName, b.schoolName)
    }
    if (a.chapterName === null) return 1
    if (b.chapterName === null) return -1
    return (
      compareKorean(a.chapterName, b.chapterName) ||
      compareKorean(a.schoolName, b.schoolName)
    )
  },
  members: (a, b) =>
    b.memberCount - a.memberCount || compareKorean(a.schoolName, b.schoolName),
}

export function sortSchools(
  schools: readonly SchoolSummary[],
  sort: SchoolSort = DEFAULT_SCHOOL_SORT,
): SchoolSummary[] {
  return [...schools].sort(SCHOOL_COMPARATORS[sort])
}

export function getSchoolPage(
  schools: readonly SchoolSummary[],
  search: SchoolSearch,
  pageSize = SCHOOLS_PAGE_SIZE,
) {
  const chapters = extractChapters(schools)
  const activeChapter = resolveSelectedChapter(chapters, search.chapter)
  const sort = search.sort ?? DEFAULT_SCHOOL_SORT
  const filtered = filterSchools(schools, {
    chapter: activeChapter,
    q: search.q,
  })
  const sorted = sortSchools(filtered, sort)
  const pageCount = Math.max(Math.ceil(sorted.length / pageSize), 1)
  const page = Math.min(search.page ?? 1, pageCount)
  const start = (page - 1) * pageSize

  return {
    schools: sorted.slice(start, start + pageSize),
    totalCount: sorted.length,
    chapters,
    activeChapter,
    sort,
    page,
    pageCount,
  }
}
