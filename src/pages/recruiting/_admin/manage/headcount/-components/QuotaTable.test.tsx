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

const ROWS: SchoolQuotaRow[] = [
  {
    schoolId: "ga",
    schoolName: "가국대",
    hasApplicants: true,
    quotaByPart: { pm: 4, design: 30 },
  },
  {
    schoolId: "na",
    schoolName: "나국대",
    hasApplicants: false,
    quotaByPart: {},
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
  it("파트 머리에 지원자 수를, 행에 학교와 합계를 보여 준다", () => {
    renderTable()

    const designHeader = screen.getByRole("columnheader", { name: /^Design/ })
    expect(within(designHeader).getByText("1,000")).toBeInTheDocument()
    expect(
      screen.getByRole("columnheader", { name: "합계 인원" }),
    ).toBeInTheDocument()
    const schoolRow = screen.getByRole("row", { name: /^가국대/ })
    expect(within(schoolRow).getByText("30")).toBeInTheDocument()
    expect(within(schoolRow).getByText("34")).toBeInTheDocument()
  })

  it("칸 값으로 잔여와 지부 전체를 계산해 보여 준다", () => {
    renderTable()

    const remainderRow = screen.getByRole("row", { name: /^잔여/ })
    expect(within(remainderRow).getAllByText("970")).toHaveLength(2)
    const chapterTotalRow = screen.getByRole("row", { name: /^지부 전체/ })
    expect(within(chapterTotalRow).getByText("4")).toBeInTheDocument()
    expect(within(chapterTotalRow).getByText("34")).toBeInTheDocument()
  })

  it("잔여가 0이면 대시로 보이고 화면 낭독기에는 0명으로 읽힌다", () => {
    renderTable()

    const remainderRow = screen.getByRole("row", { name: /^잔여/ })
    expect(within(remainderRow).getByText("-")).toHaveAttribute(
      "aria-hidden",
      "true",
    )
    expect(within(remainderRow).getByText("0명")).toBeInTheDocument()
  })

  it("지원자가 없는 학교는 셀 대신 안내 문구를 보여 준다", () => {
    renderTable({ isRowEditable: () => true, onQuotaChange: vi.fn() })

    const row = screen.getByRole("row", { name: /^나국대/ })
    expect(within(row).getByText(NO_APPLICANTS_MESSAGE)).toBeInTheDocument()
    expect(within(row).queryByRole("textbox")).not.toBeInTheDocument()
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

  it("잘못된 셀은 입력칸에 오류 상태를 알린다", () => {
    renderTable({
      isCellInvalid: ({ partId }) => partId === "design",
      isRowEditable: () => true,
      onQuotaChange: vi.fn(),
    })

    expect(
      screen.getByRole("textbox", { name: "가국대 Design 모집 인원" }),
    ).toHaveAttribute("aria-invalid", "true")
    expect(
      screen.getByRole("textbox", { name: "가국대 PM 모집 인원" }),
    ).not.toHaveAttribute("aria-invalid")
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
