import { describe, expect, it } from "vitest"

import {
  type ChapterQuotaResponse,
  type RecruitingQuotaV2Response,
  type SchoolQuotaResponse,
} from "@/api/quota.types"

import { parseInstant, toHeadcountOverview } from "./headcountOverview"

const AGGREGATED_AT = "2026-12-07T06:39:15.123456Z"

const UNSET_SCHOOL: SchoolQuotaResponse = {
  schoolId: "29",
  schoolName: "중앙대",
  plan: "0",
  design: "0",
  webPe: "0",
  mobilePe: "0",
  totalCount: "0",
  isSet: false,
  lastModifiedAt: null,
}

function savedSchool(
  schoolId: string,
  lastModifiedAt: string | null,
): SchoolQuotaResponse {
  return {
    schoolId,
    schoolName: `${schoolId}대`,
    plan: "3",
    design: "2",
    webPe: "10",
    mobilePe: "1000",
    totalCount: "1015",
    isSet: true,
    lastModifiedAt,
  }
}

const OTTER: ChapterQuotaResponse = {
  chapterId: "42",
  chapterName: "수달",
  chapterApplicantCount: {
    plan: "9",
    design: "30",
    webPe: "100",
    mobilePe: "1000",
  },
  schools: [
    savedSchool("30", "2026-12-01T10:00:00Z"),
    savedSchool("31", "2026-12-03T09:30:00.500Z"),
    UNSET_SCHOOL,
  ],
}

const UNSET_CHAPTER: ChapterQuotaResponse = {
  chapterId: "43",
  chapterName: "티라노",
  chapterApplicantCount: { plan: "0", design: "0", webPe: "0", mobilePe: "0" },
  schools: [UNSET_SCHOOL],
}

const RESPONSE: RecruitingQuotaV2Response = {
  totalApplicantCount: {
    plan: "82",
    design: "100",
    webPe: "365",
    mobilePe: "1254",
  },
  aggregatedAt: AGGREGATED_AT,
  chapters: [OTTER, UNSET_CHAPTER],
  revision: "rev-1",
  editableSchoolIds: ["29"],
  autoAssignableChapterIds: ["42"],
}

describe("toHeadcountOverview", () => {
  const overview = toHeadcountOverview(RESPONSE)

  it("트랙 4개를 PM, Design, Web PE, Mobile PE 순서의 숫자 열로 바꾼다", () => {
    expect(overview.applicants).toEqual([
      { partId: "plan", label: "PM", applicantCount: 82 },
      { partId: "design", label: "Design", applicantCount: 100 },
      { partId: "webPe", label: "Web PE", applicantCount: 365 },
      { partId: "mobilePe", label: "Mobile PE", applicantCount: 1254 },
    ])
    expect(
      overview.chapters[0]?.parts.map((part) => part.applicantCount),
    ).toEqual([9, 30, 100, 1000])
  })

  it("학교별 지원자 수가 없으면 학교 TO만 숫자로 바꾸고 TO를 정할 수 있는 행으로 둔다", () => {
    expect(overview.chapters[0]?.rows[0]).toEqual({
      schoolId: "30",
      schoolName: "30대",
      isAssignable: true,
      quotaByPart: { plan: 3, design: 2, webPe: 10, mobilePe: 1000 },
      applicantCountByPart: null,
    })
  })

  it("학교별 지원자 수가 오면 파트별 숫자로 바꾸고 지원자와 TO가 모두 0이면 TO를 정할 수 없는 행으로 둔다", () => {
    const withApplicants = toHeadcountOverview({
      ...RESPONSE,
      chapters: [
        {
          ...OTTER,
          schools: [
            {
              ...savedSchool("30", null),
              applicantCount: {
                plan: "4",
                design: "0",
                webPe: "12",
                mobilePe: "1",
              },
            },
            {
              ...UNSET_SCHOOL,
              applicantCount: {
                plan: "0",
                design: "0",
                webPe: "0",
                mobilePe: "0",
              },
            },
          ],
        },
      ],
    })
    const [school, emptySchool] = withApplicants.chapters[0]?.rows ?? []

    expect(school?.applicantCountByPart).toEqual({
      plan: 4,
      design: 0,
      webPe: 12,
      mobilePe: 1,
    })
    expect(school?.isAssignable).toBe(true)
    expect(emptySchool?.isAssignable).toBe(false)
  })

  it("지원자가 모두 0이어도 저장된 TO가 있으면 TO를 정할 수 있는 행으로 둔다", () => {
    const { chapters } = toHeadcountOverview({
      ...RESPONSE,
      chapters: [
        {
          ...OTTER,
          schools: [
            {
              ...savedSchool("30", null),
              applicantCount: {
                plan: "0",
                design: "0",
                webPe: "0",
                mobilePe: "0",
              },
            },
          ],
        },
      ],
    })

    expect(chapters[0]?.rows[0]?.isAssignable).toBe(true)
  })

  it("저장한 학교가 하나라도 있으면 임의 배정 중, 없으면 TO 설정 전이다", () => {
    expect(overview.chapters.map(({ status }) => status)).toEqual([
      "manual",
      "unset",
    ])
  })

  it("지부 갱신 시각은 학교 수정 시각 가운데 가장 늦은 값이다", () => {
    expect(overview.chapters[0]?.updatedAt.toISOString()).toBe(
      "2026-12-03T09:30:00.500Z",
    )
  })

  it("저장한 학교가 없는 지부는 지원자 집계 시각을 쓴다", () => {
    expect(overview.chapters[1]?.updatedAt).toEqual(
      overview.applicantsAggregatedAt,
    )
  })

  it("revision과 권한 목록은 그대로 넘긴다", () => {
    expect(overview.revision).toBe("rev-1")
    expect(overview.editableSchoolIds).toEqual(["29"])
    expect(overview.autoAssignableChapterIds).toEqual(["42"])
  })
})

describe("parseInstant", () => {
  it("밀리초보다 긴 소수 초를 잘라 읽는다", () => {
    expect(parseInstant("2026-12-07T06:39:15.123456789Z").toISOString()).toBe(
      "2026-12-07T06:39:15.123Z",
    )
  })

  it("소수 초가 없거나 짧아도 읽는다", () => {
    expect(parseInstant("2026-12-07T06:39:15Z").toISOString()).toBe(
      "2026-12-07T06:39:15.000Z",
    )
    expect(parseInstant(AGGREGATED_AT).getTime()).not.toBeNaN()
  })
})
