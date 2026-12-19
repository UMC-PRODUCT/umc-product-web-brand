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

import { memberApi } from "@/api/member.api"
import { type MyInfo } from "@/api/member.types"
import {
  getMyApplication,
  getMyApplications,
  MyApplicationNotFoundError,
} from "@/api/myApplication.api"
import { type MyApplicationDetail } from "@/api/myApplication.types"
import { hasStoredSsoTokenSafely } from "@/auth/sso-client"
import { routeTree } from "@/routeTree.gen"

vi.mock("@/api/myApplication.api", () => ({
  MyApplicationNotFoundError: class extends Error {},
  getMyApplications: vi.fn(),
  getMyApplication: vi.fn(),
}))

vi.mock("@/api/member.api", () => ({
  memberApi: { getMeIfSignedIn: vi.fn().mockResolvedValue(null) },
}))

vi.mock("@/auth/sso-client", () => ({
  hasStoredSsoTokenSafely: vi.fn(() => false),
  restoreSsoSession: vi.fn().mockResolvedValue(undefined),
  getSsoClient: vi.fn(() => ({
    config: { loginMode: "direct" },
    hasSsoSession: vi.fn().mockResolvedValue(false),
    startLogin: vi.fn(),
    logout: vi.fn(),
  })),
}))

const mockedGetMyApplications = vi.mocked(getMyApplications)
const mockedGetMyApplication = vi.mocked(getMyApplication)
const mockedGetMe = vi.mocked(memberApi.getMeIfSignedIn)
const mockedHasStoredSsoToken = vi.mocked(hasStoredSsoTokenSafely)

const SAMPLE_ME: MyInfo = {
  id: "1",
  name: "홍길동",
  nickname: "길동",
  schoolId: "401",
  schoolName: "한양대학교 ERICA",
  profileImageLink: null,
  isSuperAdmin: false,
  currentGisuMemberInfo: null,
  challengerRoles: [],
}

const TITLE = "한양대학교 ERICA UMC 11기 정규 모집"

const INTERVIEW = {
  startAt: "2026-10-24T14:00:00+09:00",
  endAt: "2026-10-24T14:30:00+09:00",
  meetingUrl: "https://meet.google.com/12345",
  contact: {
    name: "한양대학교 ERICA UMC 카카오톡 채널",
    url: "https://pf.kakao.com/",
  },
}

function makeApplication(
  overrides: Partial<MyApplicationDetail> = {},
): MyApplicationDetail {
  return {
    applicationId: "a-1",
    submittedAt: "2026-07-04T02:48:00+09:00",
    result: "passed",
    part: "design",
    interview: null,
    notice: {
      noticeId: "n-1",
      title: TITLE,
      schoolLogoImageUrl: null,
      parts: ["pm", "design"],
      createdAt: "2026-07-01T09:00:00+09:00",
      sections: [{ title: "지원 방법", lines: ["지원하면 됩니다."] }],
      documentStartAt: "2020-07-01T09:00:00+09:00",
      documentEndAt: "2020-07-05T23:59:00+09:00",
      documentResultPublishedAt: "2020-07-07T14:00:00+09:00",
      interviewStartAt: null,
      interviewEndAt: null,
      finalResultPublishedAt: "2020-07-10T14:00:00+09:00",
    },
    ...overrides,
  }
}

async function renderAt(path: string) {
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

function getBreadcrumbLabels() {
  return within(screen.getByRole("navigation", { name: "브레드크럼" }))
    .getAllByRole("listitem")
    .map((item) => item.textContent)
}

beforeAll(() => {
  vi.spyOn(window, "scrollTo").mockImplementation(() => {})
})

afterEach(() => {
  vi.clearAllMocks()
  mockedHasStoredSsoToken.mockReturnValue(false)
  mockedGetMe.mockResolvedValue(null)
})

describe("내 지원서 (로그인)", () => {
  beforeEach(() => {
    mockedHasStoredSsoToken.mockReturnValue(true)
    mockedGetMe.mockResolvedValue(SAMPLE_ME)
  })

  it("지원한 공고가 없으면 빈 화면 문구를 보여 준다", async () => {
    mockedGetMyApplications.mockResolvedValue([])

    await renderAt("/recruiting/applications")

    expect(
      await screen.findByText("아직 지원한 공고가 없어요."),
    ).toBeInTheDocument()
    expect(getBreadcrumbLabels()).toEqual(["내 지원서"])
  })

  it("지원 내역마다 결과를 보여 주고, 면접 일정 버튼은 서류 합격에만 두고 일정이 정해지면 켠다", async () => {
    mockedGetMyApplications.mockResolvedValue([
      makeApplication({ applicationId: "a-1", result: "passed" }),
      makeApplication({
        applicationId: "a-2",
        result: "document-passed",
        interview: INTERVIEW,
      }),
      makeApplication({ applicationId: "a-3", result: "document-passed" }),
      makeApplication({ applicationId: "a-4", result: "pending" }),
      makeApplication({ applicationId: "a-5", result: "failed" }),
    ])

    await renderAt("/recruiting/applications")

    expect(await screen.findByText("합격")).toBeInTheDocument()
    expect(screen.getAllByText("서류 합격")).toHaveLength(2)
    expect(screen.getByText("발표 전")).toBeInTheDocument()
    expect(screen.getByText("불합격")).toBeInTheDocument()
    expect(screen.getAllByText("26-07-04")).toHaveLength(5)
    expect(screen.getAllByText("모집 마감")).toHaveLength(5)
    const interviewButtons = screen.getAllByRole("button", {
      name: "면접 일정 확인하기",
    })
    expect(interviewButtons).toHaveLength(2)
    expect(interviewButtons[0]).toBeEnabled()
    expect(interviewButtons[1]).toBeDisabled()
    expect(
      screen.getAllByRole("button", { name: "합격자 공지사항" }),
    ).toHaveLength(1)
  })

  it("면접 일정 확인하기를 누르면 일시, 참여 링크, 문의 채널을 보여 준다", async () => {
    mockedGetMyApplications.mockResolvedValue([
      makeApplication({ result: "document-passed", interview: INTERVIEW }),
    ])

    await renderAt("/recruiting/applications")
    fireEvent.click(
      await screen.findByRole("button", { name: "면접 일정 확인하기" }),
    )

    const dialog = await screen.findByRole("dialog", { name: "면접 일정 안내" })
    expect(dialog).toHaveTextContent("2026년 10월 24일 토요일")
    expect(dialog).toHaveTextContent("14:00 ~ 14:30")
    expect(
      within(dialog).getByRole("link", { name: INTERVIEW.meetingUrl }),
    ).toHaveAttribute("href", INTERVIEW.meetingUrl)
    expect(
      within(dialog).getByRole("link", { name: INTERVIEW.contact.name }),
    ).toHaveAttribute("href", INTERVIEW.contact.url)

    fireEvent.click(within(dialog).getByRole("button", { name: "닫기" }))
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    })
  })

  it("공고 카드에서 지원한 공고 상세를 거쳐 제출한 지원서로 이동한다", async () => {
    mockedGetMyApplications.mockResolvedValue([makeApplication()])
    mockedGetMyApplication.mockResolvedValue(makeApplication())

    const router = await renderAt("/recruiting/applications")
    fireEvent.click(await screen.findByRole("link", { name: TITLE }))

    await screen.findByText("작성 일자 : 2026.07.01")
    const article = screen.getByRole("article")
    expect(router.state.location.pathname).toBe("/recruiting/applications/a-1")
    expect(getBreadcrumbLabels()).toEqual(["내 지원서", "지원한 공고 상세"])
    // 공고가 모집한 파트가 아니라 지원한 파트만 보여 준다
    expect(within(article).getByText("Design")).toBeInTheDocument()
    expect(within(article).queryByText("PM")).not.toBeInTheDocument()
    expect(within(article).getByText("합격")).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "제출한 지원서 보기" }))
    expect(
      await screen.findByRole("heading", { level: 1, name: "내 지원서 상세" }),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe(
      "/recruiting/applications/a-1/form",
    )
  })

  it("없는 지원 내역이면 안내와 이전 버튼만 보여 준다", async () => {
    mockedGetMyApplication.mockRejectedValue(new MyApplicationNotFoundError())
    mockedGetMyApplications.mockResolvedValue([])

    const router = await renderAt("/recruiting/applications/unknown")

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "지원 내역을 찾을 수 없어요.",
    )
    expect(
      screen.queryByRole("button", { name: "제출한 지원서 보기" }),
    ).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "이전" }))
    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/recruiting/applications")
    })
  })
})

describe("내 지원서 (비로그인)", () => {
  it("로그인 안내를 띄우고 로그인하면 내 지원서로 돌아오게 한다", async () => {
    const router = await renderAt("/recruiting/applications")

    expect(
      await screen.findByText("로그인이 필요한 서비스예요."),
    ).toBeInTheDocument()
    expect(mockedGetMyApplications).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole("button", { name: "로그인하기" }))
    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/login")
    })
    expect(router.state.location.search).toEqual({
      redirect: "/recruiting/applications",
    })
  })

  it("로그인 안내를 닫으면 이전 화면으로 돌아간다", async () => {
    const router = await renderAt("/recruiting/guide")

    fireEvent.click(await screen.findByRole("link", { name: "내 지원서" }))
    fireEvent.click(await screen.findByRole("button", { name: "닫기" }))
    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/recruiting/guide")
    })
  })

  it("주소로 바로 들어와 로그인 안내를 닫으면 진행 중인 공고로 보낸다", async () => {
    const router = await renderAt("/recruiting/applications")

    fireEvent.click(await screen.findByRole("button", { name: "닫기" }))
    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/recruiting/notices/open")
    })
  })

  it.each([
    "/recruiting/applications/a-1",
    "/recruiting/applications/a-1/form",
  ])("%s로 바로 들어오면 로그인 화면으로 보낸다", async (path) => {
    const router = await renderAt(path)

    expect(router.state.location.pathname).toBe("/login")
    expect(router.state.location.search).toEqual({ redirect: path })
    expect(mockedGetMyApplication).not.toHaveBeenCalled()
  })

  it("토큰이 있어도 내 정보 조회가 실패하면 상세 대신 목록의 로그인 안내로 보낸다", async () => {
    mockedHasStoredSsoToken.mockReturnValue(true)
    mockedGetMe.mockRejectedValue(new Error("network"))

    const router = await renderAt("/recruiting/applications/a-1")

    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/recruiting/applications")
    })
    expect(mockedGetMyApplication).not.toHaveBeenCalled()
  })
})
