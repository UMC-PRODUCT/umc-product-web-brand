import { fireEvent, render, screen, within } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { type SchoolQuotaRow } from "./headcountTypes"
import { parseQuotaInput } from "./QuotaCell"
import {
  EMPTY_CHAPTER_MESSAGE,
  NO_APPLICANTS_MESSAGE,
  QuotaTable,
} from "./QuotaTable"

const PARTS = [
  { partId: "pm", label: "PM", applicantCount: 4 },
  { partId: "design", label: "Design", applicantCount: 1000 },
]

const GA_ROW: SchoolQuotaRow = {
  schoolId: "ga",
  schoolName: "가국대",
  isAssignable: true,
  quotaByPart: { pm: 4, design: 30 },
  applicantCountByPart: { pm: 3, design: 20 },
}

const ROWS: SchoolQuotaRow[] = [
  GA_ROW,
  {
    schoolId: "na",
    schoolName: "나국대",
    isAssignable: false,
    quotaByPart: {},
    applicantCountByPart: { pm: 0, design: 0 },
  },
]

function renderTable(props: Partial<Parameters<typeof QuotaTable>[0]> = {}) {
  return render(
    <QuotaTable
      chapterName="쿼카"
      parts={PARTS}
      rows={ROWS}
      schoolCount={2}
      {...props}
    />,
  )
}

describe("QuotaTable", () => {
  it("파트 머리에 지원자 수를, 학교 칸과 합계에 TO/지원자 수를 보여 준다", () => {
    renderTable()

    const designHeader = screen.getByRole("columnheader", { name: /^Design/ })
    expect(within(designHeader).getByText("1,000")).toBeInTheDocument()
    expect(
      screen.getByRole("columnheader", { name: "합계 인원" }),
    ).toBeInTheDocument()
    const schoolRow = screen.getByRole("row", { name: /^가국대/ })
    expect(within(schoolRow).getByText("4/3")).toBeInTheDocument()
    expect(within(schoolRow).getByText("30/20")).toBeInTheDocument()
    expect(within(schoolRow).getByText("34/23")).toBeInTheDocument()
  })

  it("학교별 지원자 수를 받지 못했으면 지원자 수 자리에 대시를 보여 준다", () => {
    renderTable({
      rows: [{ ...GA_ROW, applicantCountByPart: null }],
    })

    const schoolRow = screen.getByRole("row", { name: /^가국대/ })
    expect(within(schoolRow).getByText("4/-")).toBeInTheDocument()
    expect(within(schoolRow).getByText("34/-")).toBeInTheDocument()
  })

  it("칸 값으로 불합격과 지부 합격 TO를 계산해 보여 준다", () => {
    renderTable()

    const rejectedRow = screen.getByRole("row", { name: /^불합격/ })
    expect(within(rejectedRow).getByText("0")).toBeInTheDocument()
    expect(within(rejectedRow).getAllByText("970")).toHaveLength(2)
    const passQuotaRow = screen.getByRole("row", { name: /^지부 합격 TO/ })
    expect(within(passQuotaRow).getByText("4")).toBeInTheDocument()
    expect(within(passQuotaRow).getByText("34")).toBeInTheDocument()
  })

  it("TO가 지원자 수를 넘으면 불합격을 음수로 보여 준다", () => {
    renderTable({
      rows: [{ ...GA_ROW, quotaByPart: { pm: 6, design: 30 } }],
    })

    const rejectedRow = screen.getByRole("row", { name: /^불합격/ })
    expect(within(rejectedRow).getByText("-2")).toBeInTheDocument()
  })

  it("지원자와 TO가 모두 없는 학교는 셀 대신 안내 문구를 보여 준다", () => {
    renderTable({ isRowEditable: () => true, onQuotaChange: vi.fn() })

    const row = screen.getByRole("row", { name: /^나국대/ })
    expect(within(row).getByText(NO_APPLICANTS_MESSAGE)).toBeInTheDocument()
    expect(within(row).queryByRole("textbox")).not.toBeInTheDocument()
  })

  it("지원자가 없어도 저장된 TO가 있던 학교는 0명으로 고친 뒤에도 입력칸을 남긴다", () => {
    renderTable({
      rows: [
        {
          ...GA_ROW,
          quotaByPart: { pm: 0, design: 0 },
          applicantCountByPart: { pm: 0, design: 0 },
        },
      ],
      isRowEditable: () => true,
      onQuotaChange: vi.fn(),
    })

    expect(
      screen.getByRole("textbox", { name: "가국대 PM 모집 인원" }),
    ).toBeInTheDocument()
    expect(screen.queryByText(NO_APPLICANTS_MESSAGE)).not.toBeInTheDocument()
  })

  it("편집할 수 없는 행에는 입력칸이 없다", () => {
    renderTable({ onQuotaChange: vi.fn() })

    expect(screen.queryByRole("textbox")).not.toBeInTheDocument()
  })

  it("편집할 수 있는 셀에 입력하면 숫자만 남겨 알린다", () => {
    const onQuotaChange = vi.fn()
    renderTable({ isRowEditable: () => true, onQuotaChange })

    fireEvent.change(
      screen.getByRole("textbox", { name: "가국대 PM 모집 인원" }),
      { target: { value: "1a2" } },
    )

    expect(onQuotaChange).toHaveBeenCalledWith(
      { schoolId: "ga", partId: "pm" },
      12,
    )
  })

  it("입력칸은 그 학교 파트의 지원자 수를 설명으로 함께 읽힌다", () => {
    renderTable({ isRowEditable: () => true, onQuotaChange: vi.fn() })

    expect(
      screen.getByRole("textbox", { name: "가국대 Design 모집 인원" }),
    ).toHaveAccessibleDescription("지원자 20명")
  })

  it("학교가 없으면 합계 열 없이 안내 문구만 보여 준다", () => {
    renderTable({ rows: [] })

    expect(screen.getByText(EMPTY_CHAPTER_MESSAGE)).toBeInTheDocument()
    expect(
      screen.queryByRole("columnheader", { name: "합계 인원" }),
    ).not.toBeInTheDocument()
  })

  it("지부에 지원자가 없으면 학교가 있어도 학교 수와 안내 문구만 보여 준다", () => {
    renderTable({
      parts: PARTS.map((part) => ({ ...part, applicantCount: 0 })),
      isRowEditable: () => true,
      onQuotaChange: vi.fn(),
    })

    expect(screen.getByText("총 2개 학교")).toBeInTheDocument()
    expect(screen.getByText(EMPTY_CHAPTER_MESSAGE)).toBeInTheDocument()
    expect(
      screen.queryByRole("row", { name: /^가국대/ }),
    ).not.toBeInTheDocument()
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument()
  })
})

describe("parseQuotaInput", () => {
  it.each([
    ["", 0],
    ["007", 7],
    ["12명", 12],
    ["123456", 1234],
    ["1,000", 1000],
  ])("%j는 %i로 읽는다", (raw, expected) => {
    expect(parseQuotaInput(raw)).toBe(expected)
  })
})
