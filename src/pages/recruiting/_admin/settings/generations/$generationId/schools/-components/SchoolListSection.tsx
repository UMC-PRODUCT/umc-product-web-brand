import { Pagination, SegmentedControl } from "@umc-product/react"

import { type SchoolSummary } from "@/api/school.types"
import {
  canEditSchool,
  getSettingsAccess,
} from "@/pages/recruiting/-permission/permission"
import { type Viewer } from "@/pages/recruiting/-permission/roles"

import { SchoolCard } from "./SchoolCard"
import { SchoolToolbar } from "./SchoolToolbar"
import {
  ALL_CHAPTERS_TAB,
  DEFAULT_SCHOOL_SORT,
  getSchoolPage,
  type SchoolSearch,
} from "./schoolList"

export const LOADING_SCHOOLS_MESSAGE = "학교 목록을 불러오고 있어요."
export const SCHOOLS_ERROR_MESSAGE =
  "학교 목록을 불러오지 못했어요. 잠시 후 다시 시도해 주세요."
export const EMPTY_SCHOOLS_MESSAGE = "검색한 학교가 없어요."

interface SchoolListSectionProps {
  schools: readonly SchoolSummary[]
  viewer: Viewer
  search: SchoolSearch
  isPending?: boolean
  isError?: boolean
  onSearchChange: (next: SchoolSearch) => void
  onCreateSchool?: () => void
  onEditSchool?: (school: SchoolSummary) => void
}

export function SchoolListSection({
  schools,
  viewer,
  search,
  isPending = false,
  isError = false,
  onSearchChange,
  onCreateSchool,
  onEditSchool,
}: SchoolListSectionProps) {
  const canCreate = getSettingsAccess(viewer, "schools") === "edit"
  const {
    schools: pageSchools,
    chapters,
    activeChapter,
    sort,
    page,
    pageCount,
  } = getSchoolPage(schools, search)

  const chapterTabs = [
    { value: ALL_CHAPTERS_TAB, label: "전체" },
    ...chapters.map(({ chapterId, chapterName }) => ({
      value: chapterId,
      label: chapterName,
    })),
  ]

  // 필터나 정렬이 바뀌면 결과가 달라지므로 1쪽으로 돌아간다
  const changeFilter = (next: Partial<SchoolSearch>) =>
    onSearchChange({ ...search, ...next, page: undefined })

  return (
    <>
      {/* Figma 페이지 헤더 아래 본문 묶음: 세로 간격 28 (탭 ↔ 검색줄+목록) */}
      <div className="flex flex-col gap-(--umc-spacing-gap-28)">
        <SegmentedControl
          aria-label="지부"
          items={chapterTabs}
          onValueChange={(tab) =>
            changeFilter({
              chapter: tab === ALL_CHAPTERS_TAB ? undefined : tab,
            })
          }
          value={activeChapter}
        />
        {/* Figma 검색줄+목록 묶음: 세로 간격 16 */}
        <div className="flex flex-col gap-(--umc-spacing-gap-16)">
          <SchoolToolbar
            canCreate={canCreate}
            onCreate={onCreateSchool}
            onQueryChange={(query) => changeFilter({ q: query || undefined })}
            onSortChange={(nextSort) =>
              changeFilter({
                sort: nextSort === DEFAULT_SCHOOL_SORT ? undefined : nextSort,
              })
            }
            query={search.q ?? ""}
            sort={sort}
          />
          {isPending ? (
            <p
              className="py-16 text-center text-body-1-medium text-neutral-weak-500"
              role="status"
            >
              {LOADING_SCHOOLS_MESSAGE}
            </p>
          ) : isError ? (
            <p
              className="py-16 text-center text-body-1-medium text-neutral-weak-500"
              role="alert"
            >
              {SCHOOLS_ERROR_MESSAGE}
            </p>
          ) : pageSchools.length > 0 ? (
            <ul
              aria-label="학교 목록"
              className="grid grid-cols-1 gap-(--umc-spacing-gap-16) md:grid-cols-2"
            >
              {pageSchools.map((school) => (
                <li key={school.schoolId}>
                  <SchoolCard
                    canEdit={canEditSchool(viewer, school.schoolId)}
                    onEdit={onEditSchool}
                    school={school}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <p
              className="py-16 text-center text-body-1-medium text-neutral-weak-500"
              role="status"
            >
              {EMPTY_SCHOOLS_MESSAGE}
            </p>
          )}
        </div>
      </div>
      {!isPending && !isError && pageSchools.length > 0 && (
        <Pagination
          className="justify-center"
          onPageChange={(nextPage) =>
            onSearchChange({
              ...search,
              page: nextPage > 1 ? nextPage : undefined,
            })
          }
          page={page}
          totalPages={pageCount}
        />
      )}
    </>
  )
}
