import { describe, expect, it } from "vitest"

import { type SchoolSummary } from "@/api/school.types"

import {
  ALL_CHAPTERS_TAB,
  extractChapters,
  filterSchools,
  getSchoolPage,
  parseSchoolSearch,
  SCHOOLS_PAGE_SIZE,
  sortSchools,
} from "./schoolList"

const SAMPLE_SCHOOLS: readonly SchoolSummary[] = [
  {
    schoolId: "1",
    schoolName: "중앙대학교",
    chapterId: "c1",
    chapterName: "수달",
    memberCount: 94,
    logoUrl: null,
    canEdit: true,
  },
  {
    schoolId: "2",
    schoolName: "가천대학교",
    chapterId: "c2",
    chapterName: "캥거루",
    memberCount: 94,
    logoUrl: null,
    canEdit: true,
  },
  {
    schoolId: "3",
    schoolName: "한양대학교 ERICA",
    chapterId: "c3",
    chapterName: "쿼카",
    memberCount: 120,
    logoUrl: null,
    canEdit: true,
  },
  {
    schoolId: "4",
    schoolName: "숙명여자대학교",
    chapterId: "c1",
    chapterName: "수달",
    memberCount: 50,
    logoUrl: null,
    canEdit: true,
  },
]

describe("parseSchoolSearch", () => {
  it("유효한 검색 파라미터를 그대로 파싱한다", () => {
    expect(
      parseSchoolSearch({
        chapter: "c1",
        q: "중앙",
        sort: "members",
        page: "2",
      }),
    ).toEqual({
      chapter: "c1",
      q: "중앙",
      sort: "members",
      page: 2,
    })
  })

  it("잘못된 정렬·쪽 번호는 undefined로 흘려보낸다", () => {
    expect(
      parseSchoolSearch({
        chapter: 123,
        q: null,
        sort: "invalid",
        page: "0",
      }),
    ).toEqual({
      chapter: undefined,
      q: undefined,
      sort: undefined,
      page: undefined,
    })
  })
})

describe("extractChapters", () => {
  it("학교 목록에서 중복 없이 등장 순서대로 지부를 추출한다", () => {
    expect(extractChapters(SAMPLE_SCHOOLS)).toEqual([
      { chapterId: "c1", chapterName: "수달" },
      { chapterId: "c2", chapterName: "캥거루" },
      { chapterId: "c3", chapterName: "쿼카" },
    ])
  })

  it("지부가 없는 신규 학교는 지부 탭에서 제외한다", () => {
    const withUnassigned: readonly SchoolSummary[] = [
      ...SAMPLE_SCHOOLS,
      {
        schoolId: "5",
        schoolName: "신규대학교",
        chapterId: null,
        chapterName: null,
        memberCount: 0,
        logoUrl: null,
        canEdit: true,
      },
    ]

    expect(extractChapters(withUnassigned)).toEqual([
      { chapterId: "c1", chapterName: "수달" },
      { chapterId: "c2", chapterName: "캥거루" },
      { chapterId: "c3", chapterName: "쿼카" },
    ])
  })
})

describe("filterSchools", () => {
  it("지부 필터가 없거나 전체면 모든 학교를 반환한다", () => {
    expect(filterSchools(SAMPLE_SCHOOLS, {})).toHaveLength(4)
    expect(
      filterSchools(SAMPLE_SCHOOLS, { chapter: ALL_CHAPTERS_TAB }),
    ).toHaveLength(4)
  })

  it("선택한 지부에 속한 학교만 거른다", () => {
    const result = filterSchools(SAMPLE_SCHOOLS, { chapter: "c1" })
    expect(result.map((school) => school.schoolName)).toEqual([
      "중앙대학교",
      "숙명여자대학교",
    ])
  })

  it("검색어 앞뒤 공백과 영문 대소문자를 무시하고 학교 이름 포함 여부로 거른다", () => {
    const result = filterSchools(SAMPLE_SCHOOLS, { q: "  erica " })
    expect(result.map((school) => school.schoolName)).toEqual([
      "한양대학교 ERICA",
    ])
  })

  it("지부 필터와 검색어를 함께 적용한다", () => {
    const result = filterSchools(SAMPLE_SCHOOLS, { chapter: "c1", q: "여자" })
    expect(result.map((school) => school.schoolName)).toEqual([
      "숙명여자대학교",
    ])
  })
})

describe("sortSchools", () => {
  it("학교 이름 순(가나다순)으로 정렬한다", () => {
    const sorted = sortSchools(SAMPLE_SCHOOLS, "name")
    expect(sorted.map((school) => school.schoolName)).toEqual([
      "가천대학교",
      "숙명여자대학교",
      "중앙대학교",
      "한양대학교 ERICA",
    ])
  })

  it("지부 순으로 정렬하고 같은 지부 안에서는 학교 이름 순으로 정렬한다", () => {
    const sorted = sortSchools(SAMPLE_SCHOOLS, "chapter")
    expect(
      sorted.map((school) => `${school.chapterName}:${school.schoolName}`),
    ).toEqual([
      "수달:숙명여자대학교",
      "수달:중앙대학교",
      "캥거루:가천대학교",
      "쿼카:한양대학교 ERICA",
    ])
  })

  it("지부 순 정렬에서 지부가 없는 학교는 뒤로 보내고 학교 이름 순으로 정렬한다", () => {
    const withUnassigned: readonly SchoolSummary[] = [
      {
        schoolId: "6",
        schoolName: "하늘대학교",
        chapterId: null,
        chapterName: null,
        memberCount: 0,
        logoUrl: null,
        canEdit: true,
      },
      ...SAMPLE_SCHOOLS,
      {
        schoolId: "5",
        schoolName: "가나다대학교",
        chapterId: null,
        chapterName: null,
        memberCount: 0,
        logoUrl: null,
        canEdit: true,
      },
    ]

    const sorted = sortSchools(withUnassigned, "chapter")
    expect(sorted.map((school) => school.schoolName)).toEqual([
      "숙명여자대학교",
      "중앙대학교",
      "가천대학교",
      "한양대학교 ERICA",
      "가나다대학교",
      "하늘대학교",
    ])
  })

  it("인원 순(내림차순)으로 정렬하고 인원이 같으면 학교 이름 순으로 정렬한다", () => {
    const sorted = sortSchools(SAMPLE_SCHOOLS, "members")
    expect(sorted.map((school) => school.schoolName)).toEqual([
      "한양대학교 ERICA",
      "가천대학교",
      "중앙대학교",
      "숙명여자대학교",
    ])
  })

  it("원본 배열을 변경하지 않는다", () => {
    const snapshot = [...SAMPLE_SCHOOLS]
    sortSchools(SAMPLE_SCHOOLS, "name")
    expect(SAMPLE_SCHOOLS).toEqual(snapshot)
  })
})

describe("getSchoolPage", () => {
  const manySchools: SchoolSummary[] = Array.from({ length: 40 }, (_, i) => ({
    schoolId: String(i + 1),
    schoolName: `학교 ${String(i + 1).padStart(2, "0")}`,
    chapterId: i % 2 === 0 ? "c1" : "c2",
    chapterName: i % 2 === 0 ? "수달" : "쿼카",
    memberCount: 100 - i,
    logoUrl: null,
    canEdit: true,
  }))

  it("한 쪽에 18개씩 나누어 반환한다", () => {
    const first = getSchoolPage(manySchools, {})
    expect(first.schools).toHaveLength(SCHOOLS_PAGE_SIZE)
    expect(first.page).toBe(1)
    expect(first.pageCount).toBe(3)
    expect(first.totalCount).toBe(40)

    const last = getSchoolPage(manySchools, { page: 3 })
    expect(last.schools).toHaveLength(4)
    expect(last.page).toBe(3)
  })

  it("존재하지 않는 지부 파라미터는 전체로 대체하고 범위를 넘긴 쪽 번호는 마지막 쪽으로 맞춘다", () => {
    const result = getSchoolPage(manySchools, {
      chapter: "unknown-chapter",
      page: 99,
    })
    expect(result.activeChapter).toBe(ALL_CHAPTERS_TAB)
    expect(result.page).toBe(3)
    expect(result.schools).toHaveLength(4)
  })

  it("검색 결과가 없으면 빈 배열과 pageCount 1을 반환한다", () => {
    const result = getSchoolPage(SAMPLE_SCHOOLS, { q: "없는대학교", page: 2 })
    expect(result.schools).toEqual([])
    expect(result.totalCount).toBe(0)
    expect(result.page).toBe(1)
    expect(result.pageCount).toBe(1)
  })
})
