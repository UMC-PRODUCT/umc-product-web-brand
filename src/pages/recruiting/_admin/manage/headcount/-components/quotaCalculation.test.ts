import { describe, expect, it } from "vitest"

import { type ChapterQuota, type SchoolQuotaRow } from "./headcountTypes"
import {
  findChangedRows,
  getAssignableQuota,
  getNewlyExceededLimit,
  hasOverAssignedPart,
  isPartOverAssigned,
  summarizeQuota,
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

describe("getAssignableQuota", () => {
  it("파트 지원자 수에서 다른 학교에 배정한 TO를 뺀다", () => {
    expect(getAssignableQuota(QUOKKA, { schoolId: "ga", partId: "pm" })).toBe(7)
  })

  it("다른 학교가 이미 지원자 수를 넘겼으면 0명이다", () => {
    const chapter = withCellQuota(QUOKKA, { schoolId: "na", partId: "pm" }, 11)

    expect(getAssignableQuota(chapter, { schoolId: "ga", partId: "pm" })).toBe(
      0,
    )
  })
})

describe("isPartOverAssigned", () => {
  it("파트 TO 합이 지원자 수를 넘을 때만 참이다", () => {
    const full = withCellQuota(QUOKKA, { schoolId: "ga", partId: "pm" }, 7)
    const over = withCellQuota(QUOKKA, { schoolId: "ga", partId: "pm" }, 8)

    expect(isPartOverAssigned(full, "pm")).toBe(false)
    expect(isPartOverAssigned(over, "pm")).toBe(true)
    expect(hasOverAssignedPart(full)).toBe(false)
    expect(hasOverAssignedPart(over)).toBe(true)
  })
})

describe("getNewlyExceededLimit", () => {
  const cell = { schoolId: "ga", partId: "pm" }

  it("배정 가능 인원을 처음 넘을 때 파트 이름과 배정 가능 인원을 알려 준다", () => {
    expect(getNewlyExceededLimit(QUOKKA, cell, 8)).toEqual({
      partLabel: "PM",
      assignable: 7,
    })
  })

  it("배정 가능 인원까지는 알리지 않는다", () => {
    expect(getNewlyExceededLimit(QUOKKA, cell, 7)).toBeNull()
  })

  it("이미 넘긴 칸에 숫자를 더 입력해도 다시 알리지 않는다", () => {
    const over = withCellQuota(QUOKKA, cell, 8)

    expect(getNewlyExceededLimit(over, cell, 80)).toBeNull()
  })

  it("없는 학교나 파트는 알리지 않는다", () => {
    expect(
      getNewlyExceededLimit(QUOKKA, { schoolId: "ga", partId: "ios" }, 99),
    ).toBeNull()
    expect(
      getNewlyExceededLimit(QUOKKA, { schoolId: "ra", partId: "pm" }, 99),
    ).toBeNull()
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
