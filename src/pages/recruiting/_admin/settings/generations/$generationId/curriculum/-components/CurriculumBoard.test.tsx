import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import { ToastProvider } from "@umc-product/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { AdminBreadcrumbsProvider } from "@/components/recruiting/adminBreadcrumbs"

import {
  CURRICULUM_DELETED_MESSAGE,
  CurriculumBoard,
  EMPTY_CURRICULUM_MESSAGE,
  WORKBOOK_SAVED_MESSAGE,
} from "./CurriculumBoard"
import { CURRICULUM_TITLE_PLACEHOLDER } from "./CurriculumEditCard"
import { type Curriculum } from "./curriculumTypes"
import { MISSION_PLACEHOLDER } from "./WorkbookEditItem"

const CURRICULUMS: Curriculum[] = [
  {
    id: "layout",
    title: "오토레이아웃 익히기",
    workbooks: [
      {
        id: "layout-1",
        title: "Hug, Fill, Fixed 개념 익히기",
        missions: [
          { id: "layout-1-1", title: "Frame 개념 알기" },
          { id: "layout-1-2", title: "원리 복습 및 단축키 알기" },
        ],
      },
    ],
  },
  { id: "component", title: "컴포넌트 만들기", workbooks: [] },
]

function renderBoard(
  props: Partial<Parameters<typeof CurriculumBoard>[0]> = {},
) {
  return render(
    <ToastProvider>
      <CurriculumBoard
        canEdit
        curriculums={CURRICULUMS}
        onSave={vi.fn()}
        partLabel="Design"
        {...props}
      />
    </ToastProvider>,
  )
}

beforeEach(() => {
  vi.stubGlobal("matchMedia", (query: string) => ({
    media: query,
    matches: false,
    addEventListener: () => {},
    removeEventListener: () => {},
  }))
})

afterEach(() => {
  vi.unstubAllGlobals()
})

function startEditing() {
  fireEvent.click(screen.getByRole("button", { name: "편집" }))
}

function curriculumCardAt(index: number) {
  const card = screen.getAllByRole("article").at(index)
  if (!card) throw new Error(`${index}번째 커리큘럼 카드가 없어요`)
  return card
}

describe("CurriculumBoard 보기", () => {
  it("커리큘럼마다 순서, 이름, 워크북과 미션 수를 보여 준다", () => {
    renderBoard()

    const first = curriculumCardAt(0)
    expect(within(first).getByText("01")).toBeInTheDocument()
    expect(within(first).getByText("오토레이아웃 익히기")).toBeInTheDocument()
    expect(within(first).getByText("워크북 1개")).toBeInTheDocument()
    expect(within(first).getByText("미션 2개")).toBeInTheDocument()
  })

  it("펼치면 워크북과 미션을 보여 주고 다시 누르면 접는다", () => {
    renderBoard()

    const toggle = screen.getByRole("button", {
      name: "오토레이아웃 익히기 워크북 펼치기",
    })
    fireEvent.click(toggle)

    expect(toggle).toHaveAttribute("aria-expanded", "true")
    expect(screen.getByText("WorkBook 1")).toBeInTheDocument()
    expect(screen.getByText("Frame 개념 알기")).toBeInTheDocument()

    fireEvent.click(toggle)
    expect(screen.queryByText("Frame 개념 알기")).not.toBeInTheDocument()
  })

  it("편집 권한이 없으면 편집 버튼이 없다", () => {
    renderBoard({ canEdit: false })

    expect(
      screen.queryByRole("button", { name: "편집" }),
    ).not.toBeInTheDocument()
  })

  it("커리큘럼이 없으면 안내 문구를 보여 준다", () => {
    renderBoard({ curriculums: [] })

    expect(screen.getByText(EMPTY_CURRICULUM_MESSAGE)).toBeInTheDocument()
  })

  it("불러오는 중에는 목록 대신 스켈레톤을 보여 주고 편집을 막는다", () => {
    renderBoard({ isLoading: true })

    expect(screen.queryByRole("article")).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: "편집" })).toBeDisabled()
  })
})

describe("CurriculumBoard 편집", () => {
  it("추가하면 빈 커리큘럼이 생기고 저장하면 바뀐 목록을 알린다", () => {
    const onSave = vi.fn()
    renderBoard({ onSave })
    startEditing()

    fireEvent.click(screen.getByRole("button", { name: "추가하기" }))
    const added = screen.getByRole("textbox", { name: "03번 커리큘럼 이름" })
    expect(added).toHaveAttribute("placeholder", CURRICULUM_TITLE_PLACEHOLDER)
    fireEvent.change(added, { target: { value: "프로토타입 만들기" } })
    fireEvent.click(screen.getByRole("button", { name: "저장하기" }))

    expect(onSave).toHaveBeenCalledTimes(1)
    const [saved = []] = onSave.mock.lastCall ?? []
    expect(saved.map(({ title }: Curriculum) => title)).toEqual([
      "오토레이아웃 익히기",
      "컴포넌트 만들기",
      "프로토타입 만들기",
    ])
    expect(screen.getByRole("button", { name: "편집" })).toBeInTheDocument()
  })

  it("취소하면 바꾼 내용을 버리고 보기로 돌아간다", () => {
    const onSave = vi.fn()
    renderBoard({ onSave })
    startEditing()

    fireEvent.change(
      screen.getByRole("textbox", { name: "01번 커리큘럼 이름" }),
      { target: { value: "바뀐 이름" } },
    )
    fireEvent.click(screen.getByRole("button", { name: "취소" }))

    expect(onSave).not.toHaveBeenCalled()
    expect(screen.getByText("오토레이아웃 익히기")).toBeInTheDocument()
  })

  it("삭제를 확인하면 목록에서 빼고 되돌릴 수 있는 토스트를 띄운다", async () => {
    renderBoard()
    startEditing()

    fireEvent.click(
      screen.getByRole("button", { name: "컴포넌트 만들기 삭제" }),
    )
    fireEvent.click(await screen.findByRole("button", { name: "삭제하기" }))

    expect(
      screen.queryByRole("textbox", { name: "02번 커리큘럼 이름" }),
    ).not.toBeInTheDocument()
    expect(
      await screen.findByText(CURRICULUM_DELETED_MESSAGE),
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "되돌리기" }))
    expect(
      screen.getByRole("textbox", { name: "02번 커리큘럼 이름" }),
    ).toHaveValue("컴포넌트 만들기")
  })

  it("삭제한 뒤 저장하면 되돌리기 토스트를 닫는다", async () => {
    renderBoard()
    startEditing()

    fireEvent.click(
      screen.getByRole("button", { name: "컴포넌트 만들기 삭제" }),
    )
    fireEvent.click(await screen.findByRole("button", { name: "삭제하기" }))
    await screen.findByText(CURRICULUM_DELETED_MESSAGE)

    fireEvent.click(screen.getByRole("button", { name: "저장하기" }))

    await waitFor(() =>
      expect(
        screen.queryByRole("button", { name: "되돌리기" }),
      ).not.toBeInTheDocument(),
    )
  })

  it("워크북 편집에서 워크북을 추가하고 저장하면 바로 저장하고 목록으로 돌아온다", async () => {
    const onSave = vi.fn()
    renderBoard({ onSave })
    startEditing()

    fireEvent.click(
      screen.getByRole("button", { name: /^컴포넌트 만들기 워크북 편집/ }),
    )
    const heading = screen.getByRole("heading", { name: "Design 워크북 편집" })
    expect(document.activeElement).not.toBe(document.body)
    expect(heading.contains(document.activeElement)).toBe(true)

    fireEvent.click(screen.getByRole("button", { name: "추가하기" }))
    expect(screen.getAllByPlaceholderText(MISSION_PLACEHOLDER)).toHaveLength(3)

    fireEvent.click(screen.getByRole("button", { name: "저장하기" }))

    expect(await screen.findByText(WORKBOOK_SAVED_MESSAGE)).toBeInTheDocument()
    expect(onSave).toHaveBeenCalledTimes(1)
    const second = curriculumCardAt(1)
    expect(within(second).getByText("워크북 1개")).toBeInTheDocument()
    expect(within(second).getByText("미션 3개")).toBeInTheDocument()
  })

  it("워크북을 저장해도 목록에서 바꾼 다른 커리큘럼은 저장하지 않는다", () => {
    const onSave = vi.fn<(curriculums: Curriculum[]) => void>()
    renderBoard({ onSave })
    startEditing()

    fireEvent.change(
      screen.getByRole("textbox", { name: "01번 커리큘럼 이름" }),
      { target: { value: "바뀐 이름" } },
    )
    fireEvent.click(
      screen.getByRole("button", { name: /^컴포넌트 만들기 워크북 편집/ }),
    )
    fireEvent.click(screen.getByRole("button", { name: "추가하기" }))
    fireEvent.click(screen.getByRole("button", { name: "저장하기" }))

    const [saved = []] = onSave.mock.lastCall ?? []
    expect(saved.map(({ title }) => title)).toEqual([
      "오토레이아웃 익히기",
      "컴포넌트 만들기",
    ])
    expect(saved.at(1)?.workbooks).toHaveLength(1)
    expect(
      screen.getByRole("textbox", { name: "01번 커리큘럼 이름" }),
    ).toHaveValue("바뀐 이름")
  })

  it("새 커리큘럼의 워크북을 저장하면 저장된 목록 끝에 그 커리큘럼만 더한다", () => {
    const onSave = vi.fn<(curriculums: Curriculum[]) => void>()
    renderBoard({ onSave })
    startEditing()

    fireEvent.change(
      screen.getByRole("textbox", { name: "01번 커리큘럼 이름" }),
      { target: { value: "바뀐 이름" } },
    )
    fireEvent.click(screen.getByRole("button", { name: "추가하기" }))
    fireEvent.click(
      screen.getByRole("button", { name: /^03번 커리큘럼 워크북 편집/ }),
    )
    fireEvent.click(screen.getByRole("button", { name: "저장하기" }))

    const [saved = []] = onSave.mock.lastCall ?? []
    expect(saved.map(({ title }) => title)).toEqual([
      "오토레이아웃 익히기",
      "컴포넌트 만들기",
      "",
    ])
  })

  it("워크북 편집을 취소하면 열었던 버튼으로 포커스를 돌려준다", () => {
    renderBoard()
    startEditing()

    fireEvent.click(
      screen.getByRole("button", { name: /^컴포넌트 만들기 워크북 편집/ }),
    )
    fireEvent.click(screen.getByRole("button", { name: "취소" }))

    expect(
      screen.getByRole("button", { name: /^컴포넌트 만들기 워크북 편집/ }),
    ).toHaveFocus()
  })

  it("이름 없는 커리큘럼은 순번으로 구분한다", () => {
    renderBoard()
    startEditing()

    fireEvent.click(screen.getByRole("button", { name: "추가하기" }))

    expect(
      screen.getByRole("button", { name: "03번 커리큘럼 삭제" }),
    ).toBeInTheDocument()
  })
})

describe("CurriculumBoard 워크북 편집 화면", () => {
  it("소제목을 페이지 제목(h1) 바로 아래 단계인 h2로 둔다", () => {
    renderBoard()
    startEditing()
    fireEvent.click(
      screen.getByRole("button", { name: /^컴포넌트 만들기 워크북 편집/ }),
    )

    expect(
      screen.getByRole("heading", { level: 1, name: "Design 워크북 편집" }),
    ).toBeInTheDocument()
    expect(
      screen
        .getAllByRole("heading", { level: 2 })
        .map((heading) => heading.textContent),
    ).toEqual(["커리큘럼 이름", "워크북"])
  })

  it("워크북 편집 중 보드가 내려가면 화면에 편집이 닫혔다고 알린다", () => {
    const onWorkbookEditorChange = vi.fn()
    const { unmount } = renderBoard({ onWorkbookEditorChange })
    startEditing()
    fireEvent.click(
      screen.getByRole("button", { name: /^컴포넌트 만들기 워크북 편집/ }),
    )
    expect(onWorkbookEditorChange).toHaveBeenLastCalledWith(true)

    unmount()

    expect(onWorkbookEditorChange).toHaveBeenLastCalledWith(false)
  })

  it("워크북 편집을 열고 닫을 때 화면에 알린다", () => {
    const onWorkbookEditorChange = vi.fn()
    renderBoard({ onWorkbookEditorChange })
    startEditing()

    fireEvent.click(
      screen.getByRole("button", { name: /^컴포넌트 만들기 워크북 편집/ }),
    )
    expect(onWorkbookEditorChange).toHaveBeenLastCalledWith(true)

    fireEvent.click(screen.getByRole("button", { name: "취소" }))
    expect(onWorkbookEditorChange).toHaveBeenLastCalledWith(false)
  })

  it("브레드크럼의 커리큘럼을 누르면 취소처럼 워크북 편집을 닫고 연 버튼으로 포커스를 돌려준다", () => {
    const onWorkbookEditorChange = vi.fn()
    render(
      <ToastProvider>
        <AdminBreadcrumbsProvider
          value={[
            { label: "설정" },
            {
              label: "커리큘럼",
              href: "/recruiting/settings/generations/6/curriculum",
            },
          ]}
        >
          <CurriculumBoard
            canEdit
            curriculums={CURRICULUMS}
            onSave={vi.fn()}
            onWorkbookEditorChange={onWorkbookEditorChange}
            partLabel="Design"
          />
        </AdminBreadcrumbsProvider>
      </ToastProvider>,
    )
    startEditing()
    fireEvent.click(
      screen.getByRole("button", { name: /^컴포넌트 만들기 워크북 편집/ }),
    )

    fireEvent.click(screen.getByRole("button", { name: "커리큘럼" }))

    expect(
      screen.queryByRole("heading", { name: "Design 워크북 편집" }),
    ).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: "추가하기" })).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: /^컴포넌트 만들기 워크북 편집/ }),
    ).toHaveFocus()
    expect(onWorkbookEditorChange).toHaveBeenLastCalledWith(false)
  })

  it("브레드크럼 끝에 워크북 편집 화면 이름을 붙인다", () => {
    render(
      <ToastProvider>
        <AdminBreadcrumbsProvider
          value={[
            { label: "설정" },
            {
              label: "커리큘럼",
              href: "/recruiting/settings/generations/6/curriculum",
            },
          ]}
        >
          <CurriculumBoard
            canEdit
            curriculums={CURRICULUMS}
            onSave={vi.fn()}
            partLabel="Design"
          />
        </AdminBreadcrumbsProvider>
      </ToastProvider>,
    )
    startEditing()
    fireEvent.click(
      screen.getByRole("button", { name: /^컴포넌트 만들기 워크북 편집/ }),
    )

    const breadcrumb = screen.getByRole("navigation", { name: "브레드크럼" })
    expect(
      within(breadcrumb)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual(["설정", "커리큘럼", "Design 워크북 편집"])
  })
})
