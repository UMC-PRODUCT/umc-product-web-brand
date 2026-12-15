import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router"
import { act, fireEvent, render, screen } from "@testing-library/react"
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest"

import { type SchoolSummary } from "@/api/school.types"
import {
  type RoleAssignment,
  type Viewer,
} from "@/pages/recruiting/-permission/roles"

import {
  EMPTY_SCHOOLS_MESSAGE,
  LOADING_SCHOOLS_MESSAGE,
  SCHOOLS_ERROR_MESSAGE,
  SchoolListSection,
} from "./SchoolListSection"
import { type SchoolSearch } from "./schoolList"

// jsdom에는 PointerEvent가 없어 Base UI의 SegmentedControl·Select 이벤트 테스트용으로 보완한다
beforeAll(() => {
  if (typeof window.PointerEvent === "undefined") {
    vi.stubGlobal("PointerEvent", MouseEvent)
  }
})

afterAll(() => {
  vi.unstubAllGlobals()
})

const GENERATION_ID = "11"

const SCHOOLS: readonly SchoolSummary[] = [
  {
    schoolId: "101",
    schoolName: "숙명여자대학교",
    chapterId: "1",
    chapterName: "수달",
    memberCount: 72,
    logoUrl: null,
    canEdit: true,
  },
  {
    schoolId: "102",
    schoolName: "중앙대학교",
    chapterId: "1",
    chapterName: "수달",
    memberCount: 94,
    logoUrl: null,
    canEdit: true,
  },
  {
    schoolId: "401",
    schoolName: "한양대학교 ERICA",
    chapterId: "4",
    chapterName: "쿼카",
    memberCount: 89,
    logoUrl: null,
    canEdit: true,
  },
]

function viewerOf(...assignments: RoleAssignment[]): Viewer {
  return { assignments }
}

async function renderSection({
  generationId = GENERATION_ID,
  viewer = viewerOf({ role: "SUPER_ADMIN" }),
  search = {},
  schools = SCHOOLS,
  isPending = false,
  isError = false,
}: {
  generationId?: string
  viewer?: Viewer
  search?: SchoolSearch
  schools?: readonly SchoolSummary[]
  isPending?: boolean
  isError?: boolean
} = {}) {
  const onSearchChange = vi.fn()
  const rootRoute = createRootRoute({
    component: () => (
      <SchoolListSection
        generationId={generationId}
        isError={isError}
        isPending={isPending}
        onSearchChange={onSearchChange}
        schools={schools}
        search={search}
        viewer={viewer}
      />
    ),
  })
  const router = createRouter({
    routeTree: rootRoute,
    history: createMemoryHistory({ initialEntries: ["/"] }),
  })
  await act(async () => {
    render(<RouterProvider router={router} />)
  })
  return { onSearchChange }
}

describe("SchoolListSection 권한별 노출", () => {
  it.each([
    ["SUPER_ADMIN", viewerOf({ role: "SUPER_ADMIN" }), true],
    ["HQ_LEAD", viewerOf({ role: "HQ_LEAD" }), true],
    ["HQ_ADMIN", viewerOf({ role: "HQ_ADMIN" }), true],
    [
      "CHAPTER_ADMIN",
      viewerOf({ role: "CHAPTER_ADMIN", chapterId: "1" }),
      false,
    ],
    [
      "SCHOOL_ADMIN",
      viewerOf({ role: "SCHOOL_ADMIN", schoolId: "102" }),
      false,
    ],
    [
      "SCHOOL_STAFF",
      viewerOf({ role: "SCHOOL_STAFF", schoolId: "102" }),
      false,
    ],
  ])(
    "%s는 모든 학교 카드를 상세 링크로 보고 수정 아이콘은 보지 않는다",
    async (_, viewer, canCreate) => {
      await renderSection({ viewer })

      if (canCreate) {
        expect(screen.getByRole("button", { name: "학교 등록" })).toBeVisible()
      } else {
        expect(
          screen.queryByRole("button", { name: "학교 등록" }),
        ).not.toBeInTheDocument()
      }

      for (const school of SCHOOLS) {
        const link = await screen.findByRole("link", {
          name: new RegExp(school.schoolName),
        })
        expect(link).toBeVisible()
        expect(link.getAttribute("href")).toMatch(
          new RegExp(
            `/recruiting/settings/generations/${GENERATION_ID}/schools/${school.schoolId}$`,
          ),
        )
        expect(
          screen.queryByRole("button", { name: `${school.schoolName} 수정` }),
        ).not.toBeInTheDocument()
      }
    },
  )
})

describe("SchoolListSection 필터·정렬·빈 상태", () => {
  it("지부 탭을 바꾸면 해당 지부로 검색 파라미터를 바꾸고 1쪽으로 되돌린다", async () => {
    const { onSearchChange } = await renderSection({ search: { page: 2 } })

    fireEvent.click(screen.getByRole("radio", { name: "쿼카" }))
    expect(onSearchChange).toHaveBeenCalledWith({
      chapter: "4",
      page: undefined,
    })
  })

  it("검색어를 입력하면 q 파라미터를 바꾸고 1쪽으로 되돌린다", async () => {
    const { onSearchChange } = await renderSection({ search: { page: 2 } })

    fireEvent.change(screen.getByPlaceholderText("학교 명으로 검색해주세요"), {
      target: { value: "중앙" },
    })
    expect(onSearchChange).toHaveBeenCalledWith({
      q: "중앙",
      page: undefined,
    })
  })

  it("검색 결과가 없으면 안내 문구를 보여 주고 페이지네이션을 숨긴다", async () => {
    await renderSection({ search: { q: "없는대학교" } })

    expect(screen.getByRole("status")).toHaveTextContent(EMPTY_SCHOOLS_MESSAGE)
    expect(
      screen.queryByRole("navigation", { name: "페이지 이동" }),
    ).not.toBeInTheDocument()
  })

  it("목록을 불러오는 중에는 빈 결과 대신 로딩 안내를 보여 준다", async () => {
    await renderSection({ schools: [], isPending: true })

    expect(screen.getByRole("status")).toHaveTextContent(
      LOADING_SCHOOLS_MESSAGE,
    )
    expect(screen.queryByText(EMPTY_SCHOOLS_MESSAGE)).not.toBeInTheDocument()
    expect(
      screen.queryByRole("navigation", { name: "페이지 이동" }),
    ).not.toBeInTheDocument()
  })

  it("목록을 불러오지 못하면 오류 안내를 보여 준다", async () => {
    await renderSection({ schools: [], isError: true })

    expect(screen.getByRole("alert")).toHaveTextContent(SCHOOLS_ERROR_MESSAGE)
    expect(screen.queryByText(EMPTY_SCHOOLS_MESSAGE)).not.toBeInTheDocument()
    expect(
      screen.queryByRole("navigation", { name: "페이지 이동" }),
    ).not.toBeInTheDocument()
  })

  it("정렬 드롭다운을 열어 옵션을 고르면 sort를 바꾸고 1쪽으로 되돌린다", async () => {
    const { onSearchChange } = await renderSection({ search: { page: 2 } })

    const trigger = screen.getByRole("combobox", { name: "정렬 기준" })
    fireEvent.click(trigger)
    const option = await screen.findByRole("option", { name: "인원 순" })
    await act(async () => {
      fireEvent.pointerDown(option)
      fireEvent.pointerUp(option)
      fireEvent.click(option)
    })

    expect(onSearchChange).toHaveBeenCalledWith({
      sort: "members",
      page: undefined,
    })
  })

  it("정렬 드롭다운을 키보드로 열고 항목을 고를 수 있다", async () => {
    const { onSearchChange } = await renderSection()

    const trigger = screen.getByRole("combobox", { name: "정렬 기준" })
    act(() => {
      trigger.focus()
    })
    fireEvent.keyDown(trigger, { key: "ArrowDown" })
    const selectedOption = await screen.findByRole("option", {
      name: "학교 이름 순",
    })
    await act(async () => {
      selectedOption.focus()
      fireEvent.keyDown(selectedOption, { key: "ArrowDown" })
    })
    await act(async () => {
      fireEvent.keyDown(document.activeElement ?? selectedOption, {
        key: "Enter",
      })
    })

    expect(onSearchChange).toHaveBeenCalledWith({
      sort: "chapter",
      page: undefined,
    })
  })
})
