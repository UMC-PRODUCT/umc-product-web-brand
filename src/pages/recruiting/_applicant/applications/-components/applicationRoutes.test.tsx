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
  getSubmittedAnswers,
  MyApplicationNotFoundError,
} from "@/api/myApplication.api"
import {
  type MyApplicationDetail,
  type SubmittedAnswersResponse,
} from "@/api/myApplication.types"
import { getMockSubmittedAnswers } from "@/api/submittedAnswers.mock"
import { hasStoredSsoTokenSafely } from "@/auth/sso-client"
import { routeTree } from "@/routeTree.gen"

vi.mock("@/api/myApplication.api", () => ({
  MyApplicationNotFoundError: class extends Error {},
  getMyApplications: vi.fn(),
  getMyApplication: vi.fn(),
  getSubmittedAnswers: vi.fn(),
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
const mockedGetSubmittedAnswers = vi.mocked(getSubmittedAnswers)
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
  meetingDescription: "시작 10분 전까지 접속해 주세요.",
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
    noticeStatus: "closed",
    part: "design",
    interview: null,
    notice: {
      noticeId: "n-1",
      title: TITLE,
      schoolName: "한양대학교 ERICA",
      schoolLogoImageUrl: null,
      parts: ["pm", "design"],
      createdAt: "2026-07-01T09:00:00+09:00",
      announcement: "지원하면 됩니다.",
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

function mockSubmittedAnswers(applicationId: string): SubmittedAnswersResponse {
  const response = getMockSubmittedAnswers(applicationId)
  if (!response) throw new Error(`mock 지원서가 없어요: ${applicationId}`)
  return response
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

  it("면접 일정 확인하기를 누르면 일시, 참여 방법, 문의 채널을 보여 준다", async () => {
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
    expect(dialog).toHaveTextContent("면접 참여 방법")
    expect(dialog).toHaveTextContent(INTERVIEW.meetingDescription)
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
    mockedGetSubmittedAnswers.mockResolvedValue(
      mockSubmittedAnswers("application-1"),
    )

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

describe("내 지원서 상세 (제출한 답변)", () => {
  const DETAIL_PATH = "/recruiting/applications/application-1"
  const FORM_PATH = `${DETAIL_PATH}/form`

  beforeEach(() => {
    mockedHasStoredSsoToken.mockReturnValue(true)
    mockedGetMe.mockResolvedValue(SAMPLE_ME)
    mockedGetSubmittedAnswers.mockResolvedValue(
      mockSubmittedAnswers("application-1"),
    )
    // 희망 파트 선택지는 공고 상세(모집 파트)에서 온다
    const base = makeApplication()
    mockedGetMyApplication.mockResolvedValue({
      ...base,
      applicationId: "application-1",
      notice: {
        ...base.notice,
        parts: ["pm", "design", "web-pe", "mobile-pe"],
      },
    })
  })

  it("4단계를 이전·다음으로 오가고 마지막 단계는 닫기 버튼이다", async () => {
    await renderAt(FORM_PATH)

    expect(await screen.findByText("이름")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "다음 1/4" })).toBeInTheDocument()
    expect(mockedGetSubmittedAnswers).toHaveBeenCalledWith("application-1")
    // 처음 그릴 때는 맨 위로 올리지 않는다(라우터의 스크롤 복원은 {top, left}로 부른다)
    expect(window.scrollTo).not.toHaveBeenCalledWith({ top: 0 })

    fireEvent.click(screen.getByRole("button", { name: "다음 1/4" }))
    expect(await screen.findByText("희망 파트")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "다음 2/4" })).toBeInTheDocument()
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0 })

    fireEvent.click(screen.getByRole("button", { name: "다음 2/4" }))
    fireEvent.click(await screen.findByRole("button", { name: "다음 3/4" }))
    expect(
      await screen.findByText("스터디 리더를 희망하시나요?"),
    ).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "닫기" })).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: /^다음/ })).toBeNull()

    fireEvent.click(screen.getByRole("button", { name: "이전" }))
    expect(
      await screen.findByRole("button", { name: "다음 3/4" }),
    ).toBeInTheDocument()
  })

  it("공고가 모집한 파트를 모두 보여 주고 지원한 파트에만 체크하며, 파트 단계 머리글에는 파트를 함께 적는다", async () => {
    await renderAt(FORM_PATH)
    await screen.findByText("이름")

    // 1단계는 학교 이름만
    expect(screen.getByText("한양대학교 ERICA")).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "다음 1/4" }))

    await screen.findByText("희망 파트")
    // 상세 조회가 끝나면 모집 파트가 모두 나온다
    expect(await screen.findByRole("radio", { name: "PM" })).toBeInTheDocument()
    const names = ["PM", "Design", "Web PE", "Mobile PE"]
    const radios = names.map((name) => screen.getByRole("radio", { name }))
    radios.slice(1).forEach((radio, index) => {
      expect(
        (radios[index] as HTMLElement).compareDocumentPosition(radio) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy()
    })
    radios.forEach((radio, index) => {
      if (index === 1) expect(radio).toBeChecked()
      else expect(radio).not.toBeChecked()
    })

    fireEvent.click(screen.getByRole("button", { name: "다음 2/4" }))
    expect(
      await screen.findByText("한양대학교 ERICA · Design"),
    ).toBeInTheDocument()
  })

  it("머리글에 제출 시각과 결과를 보여 준다", async () => {
    await renderAt(FORM_PATH)
    await screen.findByText("이름")

    expect(screen.getByText("제출됨")).toBeInTheDocument()
    expect(screen.getByText(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/)).toHaveAttribute(
      "datetime",
    )
    expect(await screen.findByText("합격")).toBeInTheDocument()
  })

  it("공고 상세 조회가 실패해도 화면은 그대로이고 희망 파트에는 지원한 파트만 나온다", async () => {
    mockedGetMyApplication.mockRejectedValue(new Error("network"))
    await renderAt(FORM_PATH)
    await screen.findByText("이름")

    fireEvent.click(screen.getByRole("button", { name: "다음 1/4" }))

    expect(await screen.findByText("희망 파트")).toBeInTheDocument()
    expect(screen.getAllByRole("radio")).toHaveLength(1)
    expect(screen.getByRole("radio", { name: "Design" })).toBeChecked()
    expect(screen.queryByRole("alert")).toBeNull()
    // 결과는 공고 상세에서 오므로 제출 시각만 남는다
    expect(screen.getByText("제출됨")).toBeInTheDocument()
    expect(screen.queryByText("합격")).toBeNull()
  })

  it("지원한 파트가 공고의 모집 파트에 없어도 희망 파트에 포함해 체크한다", async () => {
    const base = makeApplication()
    mockedGetMyApplication.mockResolvedValue({
      ...base,
      notice: { ...base.notice, parts: ["pm"] },
    })
    await renderAt(FORM_PATH)
    await screen.findByText("이름")

    fireEvent.click(screen.getByRole("button", { name: "다음 1/4" }))

    expect(await screen.findByRole("radio", { name: "PM" })).not.toBeChecked()
    expect(screen.getByRole("radio", { name: "Design" })).toBeChecked()
  })

  it("제출한 답은 읽기 전용이라 입력해도 바뀌지 않고 첨부 파일은 새 탭 링크다", async () => {
    await renderAt(FORM_PATH)

    const name = (await screen.findAllByRole("textbox"))[0] as HTMLElement
    expect(name).toHaveValue("홍길동")
    expect(name).toHaveAttribute("readonly")
    fireEvent.change(name, { target: { value: "바꾼 이름" } })
    expect(name).toHaveValue("홍길동")

    fireEvent.click(screen.getByRole("button", { name: "다음 1/4" }))
    fireEvent.click(await screen.findByRole("button", { name: "다음 2/4" }))
    await screen.findByRole("button", { name: "다음 3/4" })
    const link = await screen.findByRole("link", { name: "example.pdf" })
    expect(link).toHaveAttribute(
      "href",
      "https://example.com/files/example.pdf",
    )
    expect(link).toHaveAttribute("target", "_blank")
    expect(screen.queryByRole("button", { name: "삭제" })).toBeNull()
  })

  it("첫 단계의 이전과 마지막 단계의 닫기는 지원한 공고 상세로 보낸다", async () => {
    mockedGetMyApplication.mockResolvedValue(makeApplication())
    const router = await renderAt(FORM_PATH)
    await screen.findByText("이름")

    fireEvent.click(screen.getByRole("button", { name: "이전" }))
    await waitFor(() => {
      expect(router.state.location.pathname).toBe(DETAIL_PATH)
    })

    await act(async () => {
      await router.navigate({
        to: "/recruiting/applications/$applicationId/form",
        params: { applicationId: "application-1" },
      })
    })
    for (const label of ["다음 1/4", "다음 2/4", "다음 3/4"]) {
      fireEvent.click(await screen.findByRole("button", { name: label }))
    }
    fireEvent.click(await screen.findByRole("button", { name: "닫기" }))
    await waitFor(() => {
      expect(router.state.location.pathname).toBe(DETAIL_PATH)
    })
  })

  it("다른 지원서로 바뀌면 1단계부터 다시 보여 준다", async () => {
    mockedGetSubmittedAnswers.mockImplementation(async (id) =>
      mockSubmittedAnswers(id),
    )
    const router = await renderAt(FORM_PATH)
    fireEvent.click(await screen.findByRole("button", { name: "다음 1/4" }))
    await screen.findByRole("button", { name: "다음 2/4" })

    await act(async () => {
      await router.navigate({
        to: "/recruiting/applications/$applicationId/form",
        params: { applicationId: "application-2" },
      })
    })

    expect(
      await screen.findByRole("button", { name: "다음 1/4" }),
    ).toBeInTheDocument()
  })

  it("지워진 선택지·지워진 파일·칸 밖 시각·비워 둔 선택 문항을 예외 없이 보여 준다", async () => {
    mockedGetSubmittedAnswers.mockResolvedValue(
      mockSubmittedAnswers("application-4"),
    )
    await renderAt("/recruiting/applications/application-4/form")

    // 지워진 선택지는 답할 때의 내용으로
    expect(
      await screen.findByRole("radio", { name: "지워진 선택지 예시" }),
    ).toBeChecked()

    fireEvent.click(screen.getByRole("button", { name: "다음 1/4" }))
    fireEvent.click(await screen.findByRole("button", { name: "다음 2/4" }))

    // 지워진 파일은 지워졌다고 알리고 링크로 만들지 않는다
    expect(await screen.findByText("삭제된 파일이에요.")).toBeInTheDocument()
    expect(screen.queryByRole("link", { name: /pdf/ })).toBeNull()

    fireEvent.click(screen.getByRole("button", { name: "다음 3/4" }))
    // 비워 둔 선택 문항은 빈 칸이다
    expect(screen.getByText("스터디 리더를 희망하시나요?")).toBeInTheDocument()
    expect(screen.getAllByRole("radio", { checked: true })).toHaveLength(1)
    // 면접 칸에 없던 시각(9/7)도 표에 나타난다
    expect(screen.getByText("9월 7일 월")).toBeInTheDocument()
  })

  it("없는 지원서면 안내와 이전 버튼을 보여 주고 이전은 목록으로 보낸다", async () => {
    mockedGetSubmittedAnswers.mockRejectedValue(
      new MyApplicationNotFoundError(),
    )
    const router = await renderAt("/recruiting/applications/unknown/form")

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "지원 내역을 찾을 수 없어요.",
    )
    fireEvent.click(screen.getByRole("button", { name: "이전" }))
    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/recruiting/applications")
    })
  })

  it("조회에 실패하면 안내와 이전 버튼을 보여 주고 이전은 지원한 공고 상세로 보낸다", async () => {
    mockedGetSubmittedAnswers.mockRejectedValue(new Error("network"))
    mockedGetMyApplication.mockResolvedValue(makeApplication())
    const router = await renderAt(FORM_PATH)

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "제출한 지원서를 불러오지 못했어요.",
    )
    fireEvent.click(screen.getByRole("button", { name: "이전" }))
    await waitFor(() => {
      expect(router.state.location.pathname).toBe(DETAIL_PATH)
    })
  })

  it("불러오는 동안에도 안내와 이전 버튼이 있다", async () => {
    mockedGetSubmittedAnswers.mockReturnValue(new Promise(() => {}))
    await renderAt(FORM_PATH)

    expect(await screen.findByRole("status")).toHaveTextContent(
      "제출한 지원서를 불러오고 있어요.",
    )
    expect(screen.getByRole("button", { name: "이전" })).toBeInTheDocument()
  })

  it("문항이 하나도 없으면 안내 문구를 보여 준다", async () => {
    mockedGetSubmittedAnswers.mockResolvedValue({
      ...mockSubmittedAnswers("application-1"),
      sections: [],
    })
    await renderAt(FORM_PATH)

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "제출한 지원서의 문항이 없어요.",
    )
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

  it("쿼리가 붙은 주소로 바로 들어오면 쿼리까지 담아 로그인 뒤 돌아오게 한다", async () => {
    const path = "/recruiting/applications/a-1/form?from=list"
    const router = await renderAt(path)

    expect(router.state.location.pathname).toBe("/login")
    expect(router.state.location.search).toEqual({ redirect: path })
    expect(mockedGetSubmittedAnswers).not.toHaveBeenCalled()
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
