import { describe, expect, it } from "vitest"

import { type SchoolQuotaRow } from "./headcountTypes"
import { summarizeQuota, sumSchoolQuota } from "./quotaCalculation"

const PARTS = [
  { partId: "pm", label: "PM", applicantCount: 10 },
  { partId: "web", label: "Web PE", applicantCount: 30 },
]

const GA: SchoolQuotaRow = {
  schoolId: "ga",
  schoolName: "가국대",
  hasApplicants: true,
  quotaByPart: { pm: 4, web: 12 },
}

const NA: SchoolQuotaRow = {
  schoolId: "na",
  schoolName: "나국대",
  hasApplicants: true,
  quotaByPart: { pm: 3, web: 10 },
}

const DA_WITHOUT_APPLICANTS: SchoolQuotaRow = {
  schoolId: "da",
  schoolName: "다국대",
  hasApplicants: false,
  quotaByPart: { pm: 5 },
}

const ROWS = [GA, NA, DA_WITHOUT_APPLICANTS]

describe("sumSchoolQuota", () => {
  it("학교의 파트별 TO를 더한다", () => {
    expect(sumSchoolQuota(GA, PARTS)).toBe(16)
  })

  it("지원자가 없는 학교는 0명이다", () => {
    expect(sumSchoolQuota(DA_WITHOUT_APPLICANTS, PARTS)).toBe(0)
  })

  it("칸 값이 없는 파트는 0명으로 센다", () => {
    expect(sumSchoolQuota({ ...GA, quotaByPart: { pm: 4 } }, PARTS)).toBe(4)
  })
})

describe("summarizeQuota", () => {
  it("지부 전체는 파트별 학교 TO 합, 잔여는 지원자 수에서 지부 전체를 뺀 값이다", () => {
    expect(summarizeQuota(PARTS, ROWS)).toEqual({
      chapterTotal: { quotaByPart: { pm: 7, web: 22 }, total: 29 },
      remainder: { quotaByPart: { pm: 3, web: 8 }, total: 11 },
    })
  })

  it("지원자보다 많이 배정해도 잔여는 0 아래로 내려가지 않는다", () => {
    const { remainder } = summarizeQuota(PARTS, [
      { ...GA, quotaByPart: { pm: 12, web: 0 } },
    ])

    expect(remainder).toEqual({ quotaByPart: { pm: 0, web: 30 }, total: 30 })
  })

  it("학교가 없으면 잔여는 지원자 수와 같다", () => {
    expect(summarizeQuota(PARTS, []).remainder.total).toBe(40)
  })
})
