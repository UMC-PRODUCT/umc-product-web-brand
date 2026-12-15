import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  createMemoryHistory,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router"
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import { ToastProvider } from "@umc-product/react"
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest"

import { ChapterAssignmentsConflictError, chapterApi } from "@/api/chapter.api"
import { resetMockChapterAssignments } from "@/api/chapter.mock"
import { schoolApi } from "@/api/school.api"
import { type RoleAssignment } from "@/pages/recruiting/-permission/roles"
import { routeTree } from "@/routeTree.gen"

import {
  CHAPTER_CONFLICT_MESSAGE,
  CHAPTER_DELETED_MESSAGE,
  CHAPTER_DUPLICATE_MESSAGE,
  CHAPTER_SAVE_FAILED_MESSAGE,
  CHAPTERS_ERROR_MESSAGE,
} from "./ChapterBoard"

const viewerAssignments = vi.hoisted(() => ({
  current: [{ role: "HQ_ADMIN" }] as RoleAssignment[],
}))
vi.mock("@/pages/recruiting/_admin/-guard/load-admin-access", () => ({
  loadAdminAccess: async () => ({
    status: "allowed",
    viewer: { assignments: viewerAssignments.current },
  }),
}))
vi.mock("@/components/recruiting/AdminHeader", () => ({
  AdminHeader: () => null,
}))
// 지부 배정 훅은 내 정보로 직책 ID를 고른 뒤 요청한다. 슈퍼 관리자로 두어 직책 쿼리 없이 mock 배정을 받는다
vi.mock("@/api/member.api", () => ({
  memberApi: {
    getMe: async () => ({
      id: "1",
      name: "운영진",
      nickname: null,
      schoolId: null,
      schoolName: null,
      profileImageLink: null,
      isSuperAdmin: true,
      currentGisuMemberInfo: null,
      challengerRoles: [],
    }),
  },
}))

const GENERATION_PATH = "/recruiting/settings/generations/11"
const CHAPTERS_PATH = `${GENERATION_PATH}/chapters`

async function renderAt(path: string, assignments: RoleAssignment[]) {
  viewerAssignments.current = assignments
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const router = createRouter({
    routeTree,
    context: { queryClient },
    history: createMemoryHistory({ initialEntries: [path] }),
    trailingSlash: "never",
  })
  await act(async () =>
    render(
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <RouterProvider router={router} />
        </ToastProvider>
      </QueryClientProvider>,
    ),
  )
  return router
}

beforeAll(() => {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }))
})

beforeEach(() => {
  // 지부 배정·학교 API는 VITE_API_MOCK=true일 때 같은 학교 mock을 쓴다
  vi.stubEnv("VITE_API_MOCK", "true")
  vi.spyOn(window, "scrollTo").mockImplementation(() => {})
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
  viewerAssignments.current = [{ role: "HQ_ADMIN" }]
  resetMockChapterAssignments()
})

describe("지부 관리 화면 - HQ_ADMIN(편집)", () => {
  it("헤더 버튼 3개가 보이고 초기 상태에서는 초기화·저장하기가 비활성이다", async () => {
    await renderAt(CHAPTERS_PATH, [{ role: "HQ_ADMIN" }])

    expect(await screen.findByText("UMC 참여 학교")).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { name: "지부 관리" }),
    ).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "지부 생성" })).toBeEnabled()
    expect(screen.getByRole("button", { name: "초기화" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "저장하기" })).toBeDisabled()
    expect(screen.getByText("총 38개 학교")).toBeInTheDocument()
  })

  it("지부 생성을 누르면 빈 카드가 맨 아래 추가되고 입력에 포커스가 간다", async () => {
    await renderAt(CHAPTERS_PATH, [{ role: "HQ_ADMIN" }])

    await screen.findByText("UMC 참여 학교")
    const addButton = screen.getByRole("button", { name: "지부 생성" })
    const beforeInputs = screen.getAllByLabelText("지부명")
    expect(beforeInputs).toHaveLength(5)

    fireEvent.click(addButton)

    const afterInputs = screen.getAllByLabelText("지부명")
    expect(afterInputs).toHaveLength(6)
    const addedInput = afterInputs[5]
    expect(addedInput).toHaveValue("")
    expect(addedInput).toHaveFocus()
    // 빈 지부명이 있으므로 저장하기는 여전히 비활성, 헤더 초기화는 활성
    expect(screen.getByRole("button", { name: "저장하기" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "초기화" })).toBeEnabled()
  })

  it("중복된 지부 이름으로 저장하면 중복 오류 토스트를 띄우고 저장 API를 부르지 않는다", async () => {
    const saveSpy = vi.spyOn(chapterApi, "save")
    await renderAt(CHAPTERS_PATH, [{ role: "HQ_ADMIN" }])

    await screen.findByText("UMC 참여 학교")
    fireEvent.click(screen.getByRole("button", { name: "지부 생성" }))
    const inputs = screen.getAllByLabelText("지부명")
    const addedInput = inputs[inputs.length - 1]
    expect(addedInput).toBeDefined()
    if (!addedInput) return

    fireEvent.change(addedInput, { target: { value: "  수달  " } })
    const saveButton = screen.getByRole("button", { name: "저장하기" })
    expect(saveButton).toBeEnabled()

    fireEvent.click(saveButton)

    expect(
      await screen.findByText(CHAPTER_DUPLICATE_MESSAGE, {
        selector: ".umc-toast__message",
      }),
    ).toBeInTheDocument()
    expect(saveSpy).not.toHaveBeenCalled()
  })

  it("지부를 삭제하면 확인 모달을 거쳐 카드가 빠지고 토스트 되돌리기로 복원된다", async () => {
    await renderAt(CHAPTERS_PATH, [{ role: "HQ_ADMIN" }])

    const deleteButton = await screen.findByRole("button", {
      name: "수달 삭제",
    })
    fireEvent.click(deleteButton)

    const dialog = await screen.findByRole("alertdialog")
    expect(
      within(dialog).getByText("지부를 삭제하시겠어요?"),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByText(/이 지부에 속한 학교 목록도 함께 사라져요/),
    ).toBeInTheDocument()

    fireEvent.click(within(dialog).getByRole("button", { name: "삭제하기" }))

    await waitFor(() => {
      expect(
        screen.queryByRole("button", { name: "수달 삭제" }),
      ).not.toBeInTheDocument()
    })
    expect(screen.getAllByLabelText("지부명")).toHaveLength(4)

    const deletedMessage = await screen.findByText(CHAPTER_DELETED_MESSAGE, {
      selector: ".umc-toast__message",
    })
    // Figma 지부 삭제 토스트는 Type=Error
    const deletedToast = deletedMessage.closest<HTMLElement>(".umc-toast")
    expect(deletedToast).toHaveAttribute("data-color", "error")
    if (!deletedToast) return
    // error 토스트는 우선순위가 높아(assertive) 접근성 트리 조회 대신 토스트 안에서 버튼을 찾는다
    fireEvent.click(within(deletedToast).getByText("되돌리기"))

    await waitFor(() => {
      expect(screen.getAllByLabelText("지부명")).toHaveLength(5)
    })
    expect(screen.getAllByLabelText("지부명")[0]).toHaveValue("수달")
  })

  it("카드별 초기화와 헤더 초기화가 변경된 지부를 마지막 저장 상태로 되돌린다", async () => {
    await renderAt(CHAPTERS_PATH, [{ role: "HQ_ADMIN" }])

    const firstInput = (await screen.findAllByLabelText("지부명"))[0]
    expect(firstInput).toBeDefined()
    if (!firstInput) return

    // 초기에는 카드별 초기화 버튼이 보이지 않는다
    expect(
      screen.queryByRole("button", { name: "수달 초기화" }),
    ).not.toBeInTheDocument()

    fireEvent.change(firstInput, { target: { value: "임시 수달" } })
    const cardReset = screen.getByRole("button", { name: "임시 수달 초기화" })
    fireEvent.click(cardReset)
    expect(firstInput).toHaveValue("수달")
    expect(screen.getByRole("button", { name: "초기화" })).toBeDisabled()

    // 헤더 초기화로 전체 편집 상태 복원
    fireEvent.click(screen.getByRole("button", { name: "지부 생성" }))
    expect(screen.getAllByLabelText("지부명")).toHaveLength(6)
    fireEvent.click(screen.getByRole("button", { name: "초기화" }))
    expect(screen.getAllByLabelText("지부명")).toHaveLength(5)
    expect(screen.getByRole("button", { name: "초기화" })).toBeDisabled()
  })

  it("저장 요청이 실패하면 오류 토스트를 띄우고 편집 상태를 유지한다", async () => {
    vi.spyOn(chapterApi, "save").mockRejectedValueOnce(new Error("network"))
    await renderAt(CHAPTERS_PATH, [{ role: "HQ_ADMIN" }])

    const firstInput = (await screen.findAllByLabelText("지부명"))[0]
    expect(firstInput).toBeDefined()
    if (!firstInput) return

    fireEvent.change(firstInput, { target: { value: "저장 실패 테스트" } })
    fireEvent.click(screen.getByRole("button", { name: "저장하기" }))

    expect(
      await screen.findByText(CHAPTER_SAVE_FAILED_MESSAGE, {
        selector: ".umc-toast__message",
      }),
    ).toBeInTheDocument()
    expect(firstInput).toHaveValue("저장 실패 테스트")
    expect(screen.getByRole("button", { name: "저장하기" })).toBeEnabled()
  })

  it("편집 버전이 충돌하면 최신 배정을 다시 받아 편집 기준을 바꾸고 안내 토스트를 띄운다", async () => {
    vi.spyOn(chapterApi, "save").mockRejectedValueOnce(
      new ChapterAssignmentsConflictError("conflict"),
    )
    const listSpy = vi.spyOn(chapterApi, "list")
    await renderAt(CHAPTERS_PATH, [{ role: "HQ_ADMIN" }])

    const firstInput = (await screen.findAllByLabelText("지부명"))[0]
    expect(firstInput).toBeDefined()
    if (!firstInput) return
    expect(listSpy).toHaveBeenCalledTimes(1)

    fireEvent.change(firstInput, { target: { value: "충돌 테스트" } })
    fireEvent.click(screen.getByRole("button", { name: "저장하기" }))

    expect(
      await screen.findByText(CHAPTER_CONFLICT_MESSAGE, {
        selector: ".umc-toast__message",
      }),
    ).toBeInTheDocument()
    expect(listSpy).toHaveBeenCalledTimes(2)
    expect(firstInput).toHaveValue("수달")
    expect(screen.getByRole("button", { name: "저장하기" })).toBeDisabled()
  })

  it("지부 정보를 불러오지 못하면 오류 안내를 보여 준다", async () => {
    vi.spyOn(chapterApi, "list").mockRejectedValueOnce(new Error("fail"))
    await renderAt(CHAPTERS_PATH, [{ role: "HQ_ADMIN" }])

    expect(await screen.findByRole("alert")).toHaveTextContent(
      CHAPTERS_ERROR_MESSAGE,
    )
  })

  it("지부명을 바꿔 저장하면 기준 상태가 갱신되고 학교 목록 mock에도 반영된다", async () => {
    await renderAt(CHAPTERS_PATH, [{ role: "HQ_ADMIN" }])

    const firstInput = (await screen.findAllByLabelText("지부명"))[0]
    expect(firstInput).toBeDefined()
    if (!firstInput) return

    fireEvent.change(firstInput, { target: { value: "수달 개편" } })
    expect(
      screen.getByRole("button", { name: "수달 개편 초기화" }),
    ).toBeInTheDocument()
    const saveButton = screen.getByRole("button", { name: "저장하기" })
    expect(saveButton).toBeEnabled()

    fireEvent.click(saveButton)

    await waitFor(() => {
      expect(
        screen.queryByRole("button", { name: "수달 개편 초기화" }),
      ).not.toBeInTheDocument()
      expect(saveButton).not.toHaveAttribute("aria-busy")
      expect(saveButton).toBeDisabled()
    })

    const schools = await schoolApi.list("11", null)
    expect(
      schools.find((school) => school.schoolId === "101")?.chapterName,
    ).toBe("수달 개편")
  })
})

describe("지부 관리 화면 - 다시 들어왔을 때", () => {
  it("다른 화면에 다녀온 사이 바뀐 지부명과 편집 버전을 편집 전 화면에 반영한다", async () => {
    const router = await renderAt(CHAPTERS_PATH, [{ role: "HQ_ADMIN" }])
    expect((await screen.findAllByLabelText("지부명"))[0]).toHaveValue("수달")

    // 다른 운영진이 그사이 지부명을 바꿨다
    const originalList = chapterApi.list
    vi.spyOn(chapterApi, "list").mockImplementation(async (...args) => {
      const latest = await originalList(...args)
      return {
        ...latest,
        revision: `${latest.revision}-next`,
        chapters: latest.chapters.map((chapter) =>
          chapter.chapterName === "수달"
            ? { ...chapter, chapterName: "수달 개편" }
            : chapter,
        ),
      }
    })
    const saveSpy = vi.spyOn(chapterApi, "save")

    await act(async () => router.history.push(GENERATION_PATH))
    // 지부 화면이 사라진 뒤 다시 들어온다
    await waitFor(() =>
      expect(screen.queryByText("UMC 참여 학교")).not.toBeInTheDocument(),
    )
    await act(async () => router.history.push(CHAPTERS_PATH))

    await waitFor(() =>
      expect(screen.getAllByLabelText("지부명")[0]).toHaveValue("수달 개편"),
    )
    expect(screen.getByRole("button", { name: "저장하기" })).toBeDisabled()

    fireEvent.change(screen.getAllByLabelText("지부명")[1] as HTMLElement, {
      target: { value: "아홀로틀 개편" },
    })
    fireEvent.click(screen.getByRole("button", { name: "저장하기" }))
    await waitFor(() => expect(saveSpy).toHaveBeenCalledTimes(1))
    expect(saveSpy.mock.calls[0]?.[2].revision).toMatch(/-next$/)
  })
})

describe("지부 관리 화면 - 삭제 토스트 되돌리기", () => {
  it("삭제를 저장한 뒤 되돌리면 새 지부로 복원해 삭제된 지부 ID를 저장 요청에 다시 넣지 않는다", async () => {
    const saveSpy = vi.spyOn(chapterApi, "save")
    await renderAt(CHAPTERS_PATH, [{ role: "HQ_ADMIN" }])

    fireEvent.click(await screen.findByRole("button", { name: "수달 삭제" }))
    const dialog = await screen.findByRole("alertdialog")
    fireEvent.click(within(dialog).getByRole("button", { name: "삭제하기" }))
    const deletedToast = (
      await screen.findByText(CHAPTER_DELETED_MESSAGE, {
        selector: ".umc-toast__message",
      })
    ).closest<HTMLElement>(".umc-toast")
    if (!deletedToast) throw new Error("삭제 토스트가 없습니다")

    fireEvent.click(screen.getByRole("button", { name: "저장하기" }))
    await waitFor(() => expect(saveSpy).toHaveBeenCalledTimes(1))
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "저장하기" })).toBeDisabled(),
    )
    const deletedChapterId = saveSpy.mock.calls[0]?.[2].deletedChapterIds[0]
    expect(deletedChapterId).toBeDefined()

    fireEvent.click(within(deletedToast).getByText("되돌리기"))
    await waitFor(() =>
      expect(screen.getAllByLabelText("지부명")).toHaveLength(5),
    )
    fireEvent.click(screen.getByRole("button", { name: "저장하기" }))

    await waitFor(() => expect(saveSpy).toHaveBeenCalledTimes(2))
    const secondInput = saveSpy.mock.calls[1]?.[2]
    expect(
      secondInput?.chapters.map((chapter) => chapter.chapterId),
    ).not.toContain(deletedChapterId)
    expect(secondInput?.chapters).toContainEqual(
      expect.objectContaining({ chapterId: null, chapterName: "수달" }),
    )
  })
})

describe("지부 관리 화면 - 저장 응답을 기다리는 동안", () => {
  // 저장 요청을 붙잡아 두었다가 release()를 부르면 mock 저장을 그대로 진행한다
  function holdNextSave() {
    const originalSave = chapterApi.save
    let release: () => void = () => {}
    const saveSpy = vi
      .spyOn(chapterApi, "save")
      .mockImplementationOnce(async (...args) => {
        await new Promise<void>((resolve) => {
          release = resolve
        })
        return originalSave(...args)
      })
    return { saveSpy, release: () => release() }
  }

  it("지부명 입력·카드 초기화·삭제·학교 이동을 막고, 응답 뒤 화면은 저장한 값이다", async () => {
    const { saveSpy, release } = holdNextSave()
    await renderAt(CHAPTERS_PATH, [{ role: "HQ_ADMIN" }])

    const [firstInput, secondInput] = await screen.findAllByLabelText("지부명")
    if (!firstInput || !secondInput) throw new Error("지부명 입력이 없습니다")
    fireEvent.change(firstInput, { target: { value: "수달 개편" } })
    fireEvent.click(screen.getByRole("button", { name: "저장하기" }))
    await waitFor(() => expect(saveSpy).toHaveBeenCalledTimes(1))

    fireEvent.change(firstInput, { target: { value: "저장 중 입력" } })
    fireEvent.change(secondInput, { target: { value: "저장 중 다른 입력" } })
    expect(firstInput).toHaveValue("수달 개편")
    expect(firstInput).toHaveAttribute("readonly")
    expect(secondInput).toHaveValue("아홀로틀")
    expect(
      screen.getByRole("button", { name: "수달 개편 초기화" }),
    ).toBeDisabled()
    expect(screen.getByRole("button", { name: "아홀로틀 삭제" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "지부 생성" })).toBeDisabled()
    // dnd-kit은 드래그를 막은 칩에 aria-disabled를 붙인다
    const chips = Array.from(
      document.querySelectorAll("[aria-roledescription='draggable']"),
    )
    expect(chips.length).toBeGreaterThan(0)
    for (const chip of chips) {
      expect(chip).toHaveAttribute("aria-disabled", "true")
    }

    await act(async () => release())
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "저장하기" })).toBeDisabled(),
    )
    expect(firstInput).toHaveValue("수달 개편")
    expect(firstInput).not.toHaveAttribute("readonly")
    expect(secondInput).toHaveValue("아홀로틀")
  })
})

describe("지부 관리 화면 - CHAPTER_ADMIN(읽기 전용)", () => {
  it("헤더 버튼이 없고 휴지통·초기화는 비활성, 지부명은 읽기 전용이다", async () => {
    await renderAt(CHAPTERS_PATH, [{ role: "CHAPTER_ADMIN", chapterId: "1" }])

    expect(
      await screen.findByRole("heading", { name: "지부 관리" }),
    ).toBeInTheDocument()
    expect(await screen.findByText("UMC 참여 학교")).toBeInTheDocument()

    expect(
      screen.queryByRole("button", { name: "지부 생성" }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "저장하기" }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "초기화" }),
    ).not.toBeInTheDocument()

    const inputs = screen.getAllByLabelText("지부명")
    expect(inputs).toHaveLength(5)
    for (const input of inputs) {
      expect(input).toHaveAttribute("readonly")
    }

    expect(screen.getByRole("button", { name: "수달 삭제" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "수달 초기화" })).toBeDisabled()
  })
})

describe("지부 관리 화면 - SCHOOL_ADMIN(접근 불가)", () => {
  it("지부 관리 URL로 진입하면 기수 관리로 이동하고 사이드바에 지부 관리 탭이 없다", async () => {
    const router = await renderAt(CHAPTERS_PATH, [
      { role: "SCHOOL_ADMIN", schoolId: "101" },
    ])

    await waitFor(() => {
      expect(router.state.location.pathname).toBe(GENERATION_PATH)
    })
    expect(
      await screen.findByRole("link", { name: "기수 관리" }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole("link", { name: "지부 관리" }),
    ).not.toBeInTheDocument()
  })
})
