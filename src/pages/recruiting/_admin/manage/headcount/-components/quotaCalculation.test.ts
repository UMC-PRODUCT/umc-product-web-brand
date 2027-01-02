import { describe, expect, it } from "vitest"

import { type ChapterQuota, type SchoolQuotaRow } from "./headcountTypes"
import {
  findChangedRows,
  summarizeQuota,
  sumSchoolApplicants,
  sumSchoolQuota,
  withCellQuota,
} from "./quotaCalculation"

const PARTS = [
  { partId: "pm", label: "PM", applicantCount: 10 },
  { partId: "web", label: "Web PE", applicantCount: 30 },
]

const GA: SchoolQuotaRow = {
  schoolId: "ga",
  schoolName: "가국대",
  isAssignable: true,
  quotaByPart: { pm: 4, web: 12 },
  applicantCountByPart: { pm: 6, web: 20 },
}

const NA: SchoolQuotaRow = {
  schoolId: "na",
  schoolName: "나국대",
  isAssignable: true,
  quotaByPart: { pm: 3, web: 10 },
  applicantCountByPart: null,
}

const DA_WITHOUT_APPLICANTS: SchoolQuotaRow = {
  schoolId: "da",
  schoolName: "다국대",
  isAssignable: true,
  quotaByPart: { pm: 5 },
  applicantCountByPart: { pm: 0, web: 0 },
}

const ROWS = [GA, NA, DA_WITHOUT_APPLICANTS]

const QUOKKA: ChapterQuota = {
  chapterId: "quokka",
  chapterName: "쿼카",
  status: "auto",
  updatedAt: new Date(2026, 10, 26, 2, 30),
  parts: PARTS,
  rows: ROWS,
}

describe("sumSchoolQuota", () => {
  it("학교의 파트별 TO를 더한다", () => {
    expect(sumSchoolQuota(GA, PARTS)).toBe(16)
  })

  it("지원자가 없어도 저장된 TO를 더한다", () => {
    expect(sumSchoolQuota(DA_WITHOUT_APPLICANTS, PARTS)).toBe(5)
  })

  it("칸 값이 없는 파트는 0명으로 센다", () => {
    expect(sumSchoolQuota({ ...GA, quotaByPart: { pm: 4 } }, PARTS)).toBe(4)
  })
})

describe("sumSchoolApplicants", () => {
  it("학교의 파트별 지원자 수를 더한다", () => {
    expect(sumSchoolApplicants(GA, PARTS)).toBe(26)
  })

  it("학교별 지원자 수를 받지 못했으면 null이다", () => {
    expect(sumSchoolApplicants(NA, PARTS)).toBeNull()
  })
})

describe("summarizeQuota", () => {
  it("지부 합격 TO는 파트별 학교 TO 합, 불합격은 지원자 수에서 지부 합격 TO를 뺀 값이다", () => {
    expect(summarizeQuota(PARTS, ROWS)).toEqual({
      passQuota: { quotaByPart: { pm: 12, web: 22 }, total: 34 },
      rejected: { quotaByPart: { pm: -2, web: 8 }, total: 6 },
    })
  })

  it("지원자보다 많이 배정하면 불합격을 음수로 둔다", () => {
    const { rejected } = summarizeQuota(PARTS, [
      { ...GA, quotaByPart: { pm: 12, web: 0 } },
    ])

    expect(rejected).toEqual({ quotaByPart: { pm: -2, web: 30 }, total: 28 })
  })

  it("학교가 없으면 불합격은 지원자 수와 같다", () => {
    expect(summarizeQuota(PARTS, []).rejected.total).toBe(40)
  })
})

describe("withCellQuota", () => {
  it("고른 칸만 바꾸고 원래 지부는 그대로 둔다", () => {
    const next = withCellQuota(QUOKKA, { schoolId: "na", partId: "web" }, 1)

    expect(next.rows[1]?.quotaByPart).toEqual({ pm: 3, web: 1 })
    expect(next.rows[0]).toBe(GA)
    expect(QUOKKA.rows[1]?.quotaByPart).toEqual({ pm: 3, web: 10 })
  })
})

describe("findChangedRows", () => {
  it("기준 응답과 파트 값이 하나라도 다른 학교만 돌려준다", () => {
    const edited = withCellQuota(QUOKKA, { schoolId: "na", partId: "web" }, 11)

    expect(findChangedRows([edited], [QUOKKA])).toEqual([edited.rows[1]])
  })

  it("고쳤다가 원래 값으로 되돌린 학교는 돌려주지 않는다", () => {
    const edited = withCellQuota(QUOKKA, { schoolId: "na", partId: "web" }, 11)
    const reverted = withCellQuota(
      edited,
      { schoolId: "na", partId: "web" },
      10,
    )

    expect(findChangedRows([reverted], [QUOKKA])).toEqual([])
  })

  it("값이 없는 파트는 0명으로 보고 비교한다", () => {
    const base = { ...QUOKKA, rows: [{ ...GA, quotaByPart: { pm: 4 } }] }
    const draft = {
      ...QUOKKA,
      rows: [{ ...GA, quotaByPart: { pm: 4, web: 0 } }],
    }

    expect(findChangedRows([draft], [base])).toEqual([])
  })

  it("기준 응답에 없는 학교는 달라진 학교로 본다", () => {
    const base = { ...QUOKKA, rows: [GA, NA] }

    expect(findChangedRows([QUOKKA], [base])).toEqual([DA_WITHOUT_APPLICANTS])
  })
})
