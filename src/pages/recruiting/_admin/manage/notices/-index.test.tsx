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
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from "vitest"

import { adminNoticeApi } from "@/api/adminNotice.api"
import {
  type AdminNoticeChapter,
  type AdminNoticeSummary,
} from "@/api/adminNotice.types"
import { memberApi } from "@/api/member.api"
import { type MyInfo } from "@/api/member.types"
import { type Viewer } from "@/pages/recruiting/-permission/roles"
import { routeTree } from "@/routeTree.gen"

const access = vi.hoisted(() => ({
  viewer: { assignments: [{ role: "HQ_LEAD" }] } as Viewer,
}))

vi.mock("@/pages/recruiting/_admin/-guard/load-admin-access", () => ({
  loadAdminAccess: async () => ({ status: "allowed", viewer: access.viewer }),
}))
vi.mock("@/components/recruiting/AdminHeader", () => ({
  AdminHeader: () => null,
}))
vi.mock("@/api/member.api", () => ({ memberApi: { getMe: vi.fn() } }))
vi.mock("@/api/adminNotice.api", () => ({
  adminNoticeApi: {
    getNoticeChapters: vi.fn(),
    getNotice: vi.fn(),
    closeNotice: vi.fn(),
    reopenNotice: vi.fn(),
    deleteNotice: vi.fn(),
    restoreNotice: vi.fn(),
  },
}))

const mockedGetMe = vi.mocked(memberApi.getMe)
const mockedGetNoticeChapters = vi.mocked(adminNoticeApi.getNoticeChapters)
const mockedGetNotice = vi.mocked(adminNoticeApi.getNotice)
const mockedCloseNotice = vi.mocked(adminNoticeApi.closeNotice)
const mockedReopenNotice = vi.mocked(adminNoticeApi.reopenNotice)
const mockedDeleteNotice = vi.mocked(adminNoticeApi.deleteNotice)
const mockedRestoreNotice = vi.mocked(adminNoticeApi.restoreNotice)

const NOTICES_PATH = "/recruiting/manage/notices"
const HQ_LEAD: Viewer = { assignments: [{ role: "HQ_LEAD" }] }
const SCHOOL_ADMIN: Viewer = {
  assignments: [{ role: "SCHOOL_ADMIN", schoolId: "12" }],
}
const SCHOOL_STAFF: Viewer = {
  assignments: [{ role: "SCHOOL_STAFF", schoolId: "11" }],
}
const CHAPTER_ADMIN: Viewer = {
  assignments: [{ role: "CHAPTER_ADMIN", chapterId: "1", schoolId: "13" }],
}

const MY_INFO: MyInfo = {
  id: "1",
  name: "중앙 운영진",
  nickname: null,
  schoolId: null,
  schoolName: null,
  profileImageLink: null,
  isSuperAdmin: false,
  currentGisuMemberInfo: {
    gisuId: "6",
    generation: "11",
    isAdmin: true,
    roleTypes: ["CENTRAL_PRESIDENT"],
  },
  challengerRoles: [],
}

function notice(
  noticeId: string,
  schoolId: string,
  schoolName: string,
  status: AdminNoticeSummary["status"],
  round: number | null = null,
): AdminNoticeSummary {
  return {
    noticeId,
    schoolId,
    schoolName,
    title: `${schoolName} UMC 12기 ${round ? "추가" : "정규"} 모집`,
    round,
    status,
    startAt: "2027-02-28T15:00:00Z",
    endAt: "2027-03-19T15:00:00Z",
  }
}

const CHAPTERS: AdminNoticeChapter[] = [
  {
    chapterId: "1",
    chapterName: "수달",
    notices: [
      notice("101", "11", "중앙대학교", "CLOSED"),
      notice("102", "12", "숙명여자대학교", "OPEN"),
      notice("103", "13", "가톨릭대학교", "OPEN", 1),
    ],
  },
  { chapterId: "2", chapterName: "캥거루", notices: [] },
]

function serverError(status: number, message: string) {
  return {
    isAxiosError: true,
    response: { status, data: { code: "TEST-0000", message } },
  }
}

async function renderAt(path: string, viewer: Viewer = HQ_LEAD) {
  access.viewer = viewer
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

function chapterSection(chapterName: string) {
  return screen.getByRole("region", { name: chapterName })
}

function noticeTitles(section: HTMLElement) {
  return within(section)
    .getAllByRole("listitem")
    .map((item) => within(item).getByRole("button").textContent)
}

class TestPointerEvent extends MouseEvent {}

beforeAll(() => {
  vi.spyOn(window, "scrollTo").mockImplementation(() => {})
  vi.stubGlobal("PointerEvent", window.PointerEvent ?? TestPointerEvent)
})

afterAll(() => {
  vi.unstubAllGlobals()
})

afterEach(() => {
  for (const mocked of [
    mockedGetMe,
    mockedGetNoticeChapters,
    mockedGetNotice,
    mockedCloseNotice,
    mockedReopenNotice,
    mockedDeleteNotice,
    mockedRestoreNotice,
  ]) {
    mocked.mockReset()
  }
})

function givenChapters(chapters: AdminNoticeChapter[] = CHAPTERS) {
  mockedGetMe.mockResolvedValue(MY_INFO)
  mockedGetNoticeChapters.mockResolvedValue(chapters)
}

describe("모집 목록 보기 화면 목록", () => {
  it("중앙 운영진은 전체와 지부별 탭을 보고 모집 중인 공고부터 학교 이름 순으로 본다", async () => {
    givenChapters()
    await renderAt(NOTICES_PATH)

    expect(
      await screen.findByRole("radio", { name: "전체" }),
    ).toBeInTheDocument()
    expect(screen.getAllByRole("radio").map((tab) => tab.textContent)).toEqual([
      "전체",
      "수달",
      "캥거루",
    ])
    expect(noticeTitles(chapterSection("수달"))).toEqual([
      expect.stringContaining("가톨릭대학교 UMC 12기 추가 모집 1차"),
      expect.stringContaining("숙명여자대학교 UMC 12기 정규 모집"),
      expect.stringContaining("중앙대학교 UMC 12기 정규 모집"),
    ])
    expect(
      within(chapterSection("수달")).getAllByText(/^모집 (중|마감)$/),
    ).toHaveLength(3)
    expect(
      within(chapterSection("캥거루")).getByText(
        "등록된 모집 공고가 없습니다.",
      ),
    ).toBeInTheDocument()
  })

  it("공고마다 모집 기간을 한국 시간으로 보여 준다", async () => {
    givenChapters()
    await renderAt(NOTICES_PATH)

    expect(
      (await screen.findAllByText("2027-03-01 00:00 ~ 03-20 00:00")).length,
    ).toBe(3)
  })

  it("지부 탭을 고르면 그 지부 공고만 보여 주고 주소에 남긴다", async () => {
    givenChapters()
    const router = await renderAt(NOTICES_PATH)

    fireEvent.click(await screen.findByRole("radio", { name: "캥거루" }))

    await waitFor(() =>
      expect(router.state.location.search).toEqual({ chapter: "2" }),
    )
    expect(chapterSection("캥거루")).toBeInTheDocument()
    expect(
      screen.queryByRole("region", { name: "수달" }),
    ).not.toBeInTheDocument()
  })

  it("주소에 없는 지부 값으로 들어오면 전체를 보여 준다", async () => {
    givenChapters()
    await renderAt(`${NOTICES_PATH}?chapter=999`)

    expect(await screen.findByRole("radio", { name: "전체" })).toBeChecked()
    expect(chapterSection("수달")).toBeInTheDocument()
    expect(chapterSection("캥거루")).toBeInTheDocument()
  })

  it("교내 회장단은 지부 탭 없이 받은 지부 목록만 본다", async () => {
    givenChapters([CHAPTERS[0] as AdminNoticeChapter])
    await renderAt(`${NOTICES_PATH}?chapter=2`, SCHOOL_ADMIN)

    expect(
      await screen.findByRole("region", { name: "수달" }),
    ).toBeInTheDocument()
    expect(screen.queryByRole("radio")).not.toBeInTheDocument()
  })

  it("교내 기타 운영진도 들어와 받은 지부 목록을 본다", async () => {
    givenChapters([CHAPTERS[0] as AdminNoticeChapter])
    const router = await renderAt(NOTICES_PATH, SCHOOL_STAFF)

    expect(
      await screen.findByRole("region", { name: "수달" }),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe(NOTICES_PATH)
  })
})

describe("모집 목록 보기 화면 공고 확인", () => {
  it("공고를 누르면 공고 제목과 본문을 모달로 보여 주고 닫기를 누르면 닫는다", async () => {
    givenChapters()
    mockedGetNotice.mockResolvedValue({
      noticeId: "102",
      title: "숙명여자대학교 정규 모집",
      content: "UMC 12기 모집 안내\n지원 자격",
    })
    await renderAt(NOTICES_PATH)

    fireEvent.click(
      await screen.findByRole("button", { name: /숙명여자대학교 UMC 12기/ }),
    )

    const dialog = await screen.findByRole("dialog", {
      name: "숙명여자대학교 정규 모집",
    })
    expect(mockedGetNotice).toHaveBeenCalledWith("102")
    expect(within(dialog).getByText(/UMC 12기 모집 안내/)).toBeInTheDocument()

    fireEvent.click(within(dialog).getByRole("button", { name: "닫기" }))

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    )
  })

  it("공고를 불러오지 못하면 모달 안에 서버 문구와 다시 시도를 보여 준다", async () => {
    givenChapters()
    mockedGetNotice
      .mockRejectedValueOnce(serverError(500, "공고를 불러오지 못했어요."))
      .mockResolvedValue({
        noticeId: "102",
        title: "숙명여자대학교 정규 모집",
        content: "UMC 12기 모집 안내",
      })
    await renderAt(NOTICES_PATH)

    fireEvent.click(
      await screen.findByRole("button", { name: /숙명여자대학교 UMC 12기/ }),
    )
    const dialog = await screen.findByRole("dialog")
    expect(
      await within(dialog).findByText("공고를 불러오지 못했어요."),
    ).toBeInTheDocument()

    fireEvent.click(within(dialog).getByRole("button", { name: "다시 시도" }))

    expect(
      await within(dialog).findByText("UMC 12기 모집 안내"),
    ).toBeInTheDocument()
  })
})

describe("모집 목록 보기 화면 조회", () => {
  it("목록을 불러오지 못하면 서버 문구와 다시 시도를 보여 주고 다시 시도해 성공하면 목록을 보여 준다", async () => {
    mockedGetMe.mockResolvedValue(MY_INFO)
    mockedGetNoticeChapters
      .mockRejectedValueOnce(serverError(403, "모집 공고를 볼 권한이 없어요."))
      .mockResolvedValue(CHAPTERS)
    await renderAt(NOTICES_PATH)

    expect(
      await screen.findByText("모집 공고를 볼 권한이 없어요."),
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "다시 시도" }))

    expect(
      await screen.findByRole("region", { name: "수달" }),
    ).toBeInTheDocument()
  })
})

function openNoticeMenu(schoolName: string) {
  fireEvent.click(
    screen.getByRole("button", {
      name: new RegExp(`^${schoolName} UMC 12기 .* 관리 메뉴$`),
    }),
  )
}

function clickToastUndo(message: HTMLElement) {
  const toast = message.closest<HTMLElement>(".umc-toast")
  expect(toast).toHaveAttribute("data-color", "error")
  fireEvent.click(within(toast as HTMLElement).getByText("되돌리기"))
}

function noticeMenuButtons() {
  return screen.queryAllByRole("button", { name: / 관리 메뉴$/ })
}

describe("모집 목록 보기 화면 관리 메뉴", () => {
  it("중앙 운영진은 어떤 공고에서도 관리 메뉴를 보지 않는다", async () => {
    givenChapters()
    await renderAt(NOTICES_PATH)

    await screen.findByRole("region", { name: "수달" })
    expect(noticeMenuButtons()).toHaveLength(0)
  })

  it.each([
    ["교내 회장단", SCHOOL_ADMIN, "숙명여자대학교"],
    ["교내 기타 운영진", SCHOOL_STAFF, "중앙대학교"],
    ["지부장", CHAPTER_ADMIN, "가톨릭대학교"],
  ])("%s는 본인 학교 공고에만 관리 메뉴를 본다", async (_, viewer, school) => {
    givenChapters()
    await renderAt(NOTICES_PATH, viewer)

    await screen.findByRole("region", { name: "수달" })
    expect(noticeMenuButtons().map((button) => button.ariaLabel)).toEqual([
      expect.stringMatching(new RegExp(`^${school}`)),
    ])
  })

  it("이미 마감된 공고는 모집 마감을 고를 수 없다", async () => {
    givenChapters()
    await renderAt(NOTICES_PATH, SCHOOL_STAFF)

    await screen.findByRole("region", { name: "수달" })
    openNoticeMenu("중앙대학교")

    expect(
      await screen.findByRole("menuitem", { name: "모집 마감" }),
    ).toHaveAttribute("aria-disabled", "true")
  })

  it("수정하기를 고르면 모집 문항 설정으로 이동한다", async () => {
    givenChapters()
    const router = await renderAt(NOTICES_PATH, SCHOOL_ADMIN)

    await screen.findByRole("region", { name: "수달" })
    openNoticeMenu("숙명여자대학교")
    fireEvent.click(await screen.findByRole("menuitem", { name: "수정하기" }))

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(
        "/recruiting/manage/questions",
      ),
    )
  })

  it("모집 마감을 확인하면 마감 요청 뒤 토스트를 띄우고 되돌리기를 누르면 마감을 취소한다", async () => {
    givenChapters()
    mockedCloseNotice.mockResolvedValue()
    mockedReopenNotice.mockResolvedValue()
    await renderAt(NOTICES_PATH, SCHOOL_ADMIN)

    await screen.findByRole("region", { name: "수달" })
    openNoticeMenu("숙명여자대학교")
    fireEvent.click(await screen.findByRole("menuitem", { name: "모집 마감" }))
    const dialog = await screen.findByRole("alertdialog", {
      name: "모집 공고를 마감 처리하시겠어요?",
    })
    fireEvent.click(
      within(dialog).getByRole("button", { name: "마감 처리하기" }),
    )

    const message = await screen.findByText("모집공고가 마감 처리되었어요.", {
      selector: ".umc-toast__message",
    })
    expect(mockedCloseNotice).toHaveBeenCalledWith("102")
    await waitFor(() =>
      expect(mockedGetNoticeChapters).toHaveBeenCalledTimes(2),
    )

    clickToastUndo(message)

    await waitFor(() => expect(mockedReopenNotice).toHaveBeenCalledWith("102"))
    await waitFor(() =>
      expect(mockedGetNoticeChapters).toHaveBeenCalledTimes(3),
    )
  })

  it("삭제를 확인하면 삭제 요청 뒤 토스트를 띄우고 되돌리기를 누르면 복구한다", async () => {
    givenChapters()
    mockedDeleteNotice.mockResolvedValue()
    mockedRestoreNotice.mockResolvedValue()
    await renderAt(NOTICES_PATH, SCHOOL_ADMIN)

    await screen.findByRole("region", { name: "수달" })
    openNoticeMenu("숙명여자대학교")
    fireEvent.click(await screen.findByRole("menuitem", { name: "삭제" }))
    const dialog = await screen.findByRole("alertdialog", {
      name: "모집 공고를 삭제하시겠어요?",
    })
    fireEvent.click(within(dialog).getByRole("button", { name: "삭제하기" }))

    const message = await screen.findByText("모집 공고가 삭제되었어요.", {
      selector: ".umc-toast__message",
    })
    expect(mockedDeleteNotice).toHaveBeenCalledWith("102")

    clickToastUndo(message)

    await waitFor(() => expect(mockedRestoreNotice).toHaveBeenCalledWith("102"))
  })

  it("돌아가기를 누르면 아무 요청도 보내지 않는다", async () => {
    givenChapters()
    await renderAt(NOTICES_PATH, SCHOOL_ADMIN)

    await screen.findByRole("region", { name: "수달" })
    openNoticeMenu("숙명여자대학교")
    fireEvent.click(await screen.findByRole("menuitem", { name: "삭제" }))
    const dialog = await screen.findByRole("alertdialog")
    fireEvent.click(within(dialog).getByRole("button", { name: "돌아가기" }))

    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument(),
    )
    expect(mockedDeleteNotice).not.toHaveBeenCalled()
  })

  it("마감에 실패하면 서버 문구를 토스트로 보여 주고 되돌리기는 없다", async () => {
    givenChapters()
    mockedCloseNotice.mockRejectedValue(
      serverError(409, "이미 마감된 공고예요."),
    )
    await renderAt(NOTICES_PATH, SCHOOL_ADMIN)

    await screen.findByRole("region", { name: "수달" })
    openNoticeMenu("숙명여자대학교")
    fireEvent.click(await screen.findByRole("menuitem", { name: "모집 마감" }))
    fireEvent.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", {
        name: "마감 처리하기",
      }),
    )

    const message = await screen.findByText("이미 마감된 공고예요.", {
      selector: ".umc-toast__message",
    })
    const toast = message.closest<HTMLElement>(".umc-toast")
    expect(toast?.querySelector(".umc-toast__action")).toBeNull()
  })
})
