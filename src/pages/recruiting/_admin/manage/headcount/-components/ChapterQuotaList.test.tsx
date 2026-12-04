import { fireEvent, render, screen, within } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { ChapterQuotaList } from "./ChapterQuotaList"
import { type ChapterQuota, type SchoolQuotaRow } from "./headcountTypes"
import { EMPTY_CHAPTER_MESSAGE } from "./QuotaTable"

const UPDATED_AT = new Date(2026, 10, 26, 2, 30)
const PARTS = [{ partId: "pm", label: "PM", applicantCount: 5 }]

const HA_ROW: SchoolQuotaRow = {
  schoolId: "ha",
  schoolName: "하국대",
  hasApplicants: true,
  quotaByPart: { pm: 4 },
}

const OTTER: ChapterQuota = {
  chapterId: "otter",
  chapterName: "수달",
  status: "auto",
  updatedAt: UPDATED_AT,
  parts: PARTS,
  rows: [HA_ROW],
}

const AXOLOTL: ChapterQuota = {
  ...OTTER,
  chapterId: "axolotl",
  chapterName: "아홀로틀",
  status: "manual",
  rows: [{ ...HA_ROW, schoolId: "ka", schoolName: "카국대" }],
}

const KANGAROO: ChapterQuota = {
  ...OTTER,
  chapterId: "kangaroo",
  chapterName: "캥거루",
  rows: [],
}

describe("ChapterQuotaList", () => {
  it("지부마다 배정 상태와 TO 표를 따로 보여 준다", () => {
    render(<ChapterQuotaList chapters={[OTTER, AXOLOTL]} />)

    const otter = screen.getByRole("region", { name: "수달 지부" })
    expect(within(otter).getByText("자동 배정 중")).toBeInTheDocument()
    expect(
      within(otter).getByRole("table", {
        name: "수달 지부 학교별 파트 모집 인원",
      }),
    ).toBeInTheDocument()

    const axolotl = screen.getByRole("region", { name: "아홀로틀 지부" })
    expect(within(axolotl).getByText("임의 배정 중")).toBeInTheDocument()
    expect(
      within(axolotl).getByRole("rowheader", { name: "카국대" }),
    ).toBeInTheDocument()
  })

  it("지원자가 없는 지부는 표 안에 안내 문구를 보여 준다", () => {
    render(<ChapterQuotaList chapters={[OTTER, KANGAROO]} />)

    const kangaroo = screen.getByRole("region", { name: "캥거루 지부" })
    expect(
      within(kangaroo).getByText(EMPTY_CHAPTER_MESSAGE),
    ).toBeInTheDocument()
  })

  it("오류 여부를 지부와 칸 단위로 묻는다", () => {
    render(
      <ChapterQuotaList
        chapters={[OTTER, AXOLOTL]}
        isCellInvalid={(chapterId, { schoolId }) =>
          chapterId === "axolotl" && schoolId === "ka"
        }
        isRowEditable={() => true}
        onQuotaChange={vi.fn()}
      />,
    )

    expect(
      screen.getByRole("textbox", { name: "카국대 PM 모집 인원" }),
    ).toHaveAttribute("aria-invalid", "true")
    expect(
      screen.getByRole("textbox", { name: "하국대 PM 모집 인원" }),
    ).not.toHaveAttribute("aria-invalid")
  })

  it("편집할 수 있는 지부의 칸만 입력칸이 되고 고치면 지부를 함께 알린다", () => {
    const onQuotaChange = vi.fn()
    render(
      <ChapterQuotaList
        chapters={[OTTER, AXOLOTL]}
        isRowEditable={(chapterId) => chapterId === "otter"}
        onQuotaChange={onQuotaChange}
      />,
    )

    const axolotl = screen.getByRole("region", { name: "아홀로틀 지부" })
    expect(within(axolotl).queryByRole("textbox")).not.toBeInTheDocument()

    fireEvent.change(
      screen.getByRole("textbox", { name: "하국대 PM 모집 인원" }),
      { target: { value: "3" } },
    )
    expect(onQuotaChange).toHaveBeenCalledWith(
      "otter",
      { schoolId: "ha", partId: "pm" },
      3,
    )
  })
})
