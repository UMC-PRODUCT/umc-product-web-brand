import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  createMemoryHistory,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router"
import { act, fireEvent, render, screen, within } from "@testing-library/react"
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

import { generationApi } from "@/api/generation.api"
import { type GenerationDetail } from "@/api/generation.types"
import { memberApi } from "@/api/member.api"
import { type MyInfo } from "@/api/member.types"
import { questionTemplateApi } from "@/api/questionTemplate.api"
import { createMockQuestionTemplate } from "@/api/questionTemplate.mock"
import { routeTree } from "@/routeTree.gen"

vi.mock("@/pages/recruiting/_admin/-guard/load-admin-access", () => ({
  loadAdminAccess: async () => ({
    status: "allowed",
    viewer: { assignments: [{ role: "HQ_LEAD" }] },
  }),
}))
vi.mock("@/components/recruiting/AdminHeader", () => ({
  AdminHeader: () => null,
}))
vi.mock("@/api/member.api", () => ({ memberApi: { getMe: vi.fn() } }))
vi.mock("@/api/generation.api", () => ({
  generationApi: { list: vi.fn(), detail: vi.fn() },
}))

const mockedGetMe = vi.mocked(memberApi.getMe)
const mockedList = vi.mocked(generationApi.list)
const mockedDetail = vi.mocked(generationApi.detail)

const GISU_ID = "6"
const PAGE_PATH = "/recruiting/manage/questions"
const TOAST_MESSAGE = { selector: ".umc-toast__message" }

const MY_INFO: MyInfo = {
  id: "1",
  name: "중앙 운영진",
  nickname: null,
  schoolId: null,
  schoolName: null,
  profileImageLink: null,
  isSuperAdmin: true,
  currentGisuMemberInfo: {
    gisuId: GISU_ID,
    generation: "11",
    isAdmin: true,
    roleTypes: ["CENTRAL_PRESIDENT"],
  },
  challengerRoles: [],
}

const DETAIL: GenerationDetail = {
  id: GISU_ID,
  generation: "11",
  startDate: "2026-11-01",
  startTime: "00:00",
  endDate: "2027-02-28",
  endTime: "23:59",
  active: true,
  recruitingStartDate: "2026-10-03",
  recruitingStartTime: "09:00",
  recruitingEndDate: "2026-10-30",
  recruitingEndTime: "23:59",
  canEdit: true,
  canEditRecruitingStart: true,
  canEditParts: true,
  canDeleteParts: true,
  canDelete: true,
  parts: [],
}

const FILLED_INPUTS: Array<[string, string]> = [
  ["서류 모집 시작 날짜", "20261014"],
  ["서류 모집 시작 시간", "0900"],
  ["서류 모집 종료 날짜", "20261020"],
  ["서류 모집 종료 시간", "2359"],
  ["서류 결과 발표 날짜", "20261022"],
  ["서류 결과 발표 시간", "1400"],
  ["면접 시작 날짜", "20261024"],
  ["면접 종료 날짜", "20261028"],
  ["면접 결과 발표 날짜", "20261030"],
  ["면접 결과 발표 시간", "1400"],
]

async function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  const router = createRouter({
    routeTree,
    context: { queryClient },
    history: createMemoryHistory({ initialEntries: [PAGE_PATH] }),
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
  await screen.findByRole("heading", { name: "기간 설정" })
}

function input(name: string) {
  return screen.getByRole("textbox", { name })
}

function typeInto(name: string, value: string) {
  fireEvent.change(input(name), { target: { value } })
}

function calendarDay(day: number) {
  const grid = screen.getByRole("grid")
  return within(grid).getByRole("button", {
    name: new RegExp(`2026년 10월 ${day}일`),
  })
}

beforeAll(() => {
  vi.spyOn(window, "scrollTo").mockImplementation(() => {})
})

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] })
  vi.setSystemTime(new Date(2026, 9, 1, 12))
  vi.stubGlobal("matchMedia", (query: string) => ({
    media: query,
    matches: false,
    addEventListener: () => {},
    removeEventListener: () => {},
  }))
  mockedGetMe.mockResolvedValue(MY_INFO)
  mockedList.mockResolvedValue([])
  mockedDetail.mockResolvedValue(DETAIL)
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  for (const mocked of [mockedGetMe, mockedList, mockedDetail]) {
    mocked.mockReset()
  }
})

describe("모집 문항 설정 기본 정보", () => {
  it("기수 상세의 공식 리크루팅 기간을 안내한다", async () => {
    await renderPage()

    expect(
      screen.getByText("2026년 10월 03일 (09:00) - 2026년 10월 30일 (23:59)"),
    ).toBeInTheDocument()
    expect(
      screen.getByRole("navigation", { name: "모집 문항 설정 단계" }),
    ).toBeInTheDocument()
    expect(input("서류 모집 시작 날짜")).toBeRequired()
    expect(input("서류 모집 시작 시간")).toBeRequired()
  })

  it("공식 리크루팅 기간 밖 날짜를 다 쓰면 칸 아래에 오류를 보여 준다", async () => {
    await renderPage()

    typeInto("서류 모집 시작 날짜", "20260930")

    expect(
      screen.getByText("공식 리크루팅 기간 내의 날짜를 입력해 주세요."),
    ).toBeInTheDocument()
    expect(input("서류 모집 시작 날짜")).toHaveAttribute("aria-invalid", "true")

    typeInto("서류 모집 시작 날짜", "2026101")
    expect(
      screen.queryByText("공식 리크루팅 기간 내의 날짜를 입력해 주세요."),
    ).not.toBeInTheDocument()
  })

  it("서류 접수 기간이 3일보다 짧으면 기간 오류를 보여 준다", async () => {
    await renderPage()

    typeInto("서류 모집 시작 날짜", "20261003")
    typeInto("서류 모집 시작 시간", "0900")
    typeInto("서류 모집 종료 날짜", "20261004")
    typeInto("서류 모집 종료 시간", "2359")

    expect(
      screen.getByText("서류 접수 기간을 3~17일 이내로 설정해 주세요."),
    ).toBeInTheDocument()
  })

  it("빈 칸이 있으면 다음 단계로 넘어가지 않고 토스트로 알린다", async () => {
    await renderPage()

    fireEvent.click(screen.getByRole("button", { name: "다음" }))

    expect(
      await screen.findByText("작성하지 않은 항목이 있어요", TOAST_MESSAGE),
    ).toBeInTheDocument()
    expect(input("면접 결과 발표 시간")).toHaveAttribute("aria-invalid", "true")
    expect(
      screen.getByRole("heading", { name: "기간 설정" }),
    ).toBeInTheDocument()
  })

  it("일정을 모두 맞게 채우면 모집 문항 단계로 넘어간다", async () => {
    await renderPage()

    for (const [name, value] of FILLED_INPUTS) typeInto(name, value)
    expect(
      within(
        screen.getByRole("list", { name: "설정한 모집 일정" }),
      ).getAllByRole("listitem"),
    ).toHaveLength(4)

    fireEvent.click(screen.getByRole("button", { name: "모집 문항" }))

    expect(
      await screen.findByRole("heading", { name: "지원 파트 선택" }),
    ).toBeInTheDocument()
  })

  it("입력 뒤 날짜가 지나 서류 시작일이 지난 날짜가 되면 넘어가지 않는다", async () => {
    await renderPage()

    for (const [name, value] of FILLED_INPUTS) typeInto(name, value)
    vi.setSystemTime(new Date(2026, 9, 15, 0, 1))

    fireEvent.click(screen.getByRole("button", { name: "모집 문항" }))

    expect(
      await screen.findByText("오늘 이후의 날짜를 입력해 주세요."),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole("heading", { name: "지원 파트 선택" }),
    ).not.toBeInTheDocument()
  })

  it("캘린더로 고른 날짜는 비어 있는 날짜 칸에 차례로 들어간다", async () => {
    await renderPage()

    fireEvent.click(calendarDay(14))
    fireEvent.click(calendarDay(20))

    expect(input("서류 모집 시작 날짜")).toHaveValue("2026-10-14")
    expect(input("서류 모집 종료 날짜")).toHaveValue("2026-10-20")
  })

  it("기간 밖 날짜를 누르면 고르지 않고 토스트로 알린다", async () => {
    await renderPage()

    fireEvent.click(calendarDay(2))

    expect(
      await screen.findByText(
        "공식 리크루팅 기간 내에서 날짜를 선택해주세요",
        TOAST_MESSAGE,
      ),
    ).toBeInTheDocument()
    expect(input("서류 모집 시작 날짜")).toHaveValue("")
  })
})

const SCHOOL_INFO: MyInfo = {
  ...MY_INFO,
  name: "교내 운영진",
  isSuperAdmin: false,
  currentGisuMemberInfo: {
    gisuId: GISU_ID,
    generation: "11",
    isAdmin: true,
    roleTypes: ["SCHOOL_PRESIDENT"],
  },
  challengerRoles: [
    {
      id: "1",
      roleType: "SCHOOL_PRESIDENT",
      organizationType: "SCHOOL",
      organizationId: "10",
      gisuId: GISU_ID,
    },
  ],
}

async function openQuestionStep() {
  await renderPage()
  for (const [name, value] of FILLED_INPUTS) typeInto(name, value)
  fireEvent.click(screen.getByRole("button", { name: "다음" }))
  await screen.findByRole("button", { name: "이전" })
}

function click(name: string) {
  fireEvent.click(screen.getByRole("button", { name }))
}

const INCOMPLETE_TOAST = "사용 중인 섹션의 항목을 모두 적어주세요."
const TEMPLATE_NOT_READY_TOAST = "모집 문항을 불러온 뒤에 넘어갈 수 있어요."
const PENDING_STEP = "이 단계는 다음 작업에서 준비할게요."

describe("모집 문항 설정 모집 문항", () => {
  it("중앙은 기본 문항을 고칠 수 있지만 공통 섹션에서는 지울 수 없다", async () => {
    await openQuestionStep()

    typeInto("기본 정보 01번 질문 제목", "성함")
    fireEvent.focus(input("기본 정보 01번 질문 제목"))

    expect(input("기본 정보 01번 질문 제목")).toHaveValue("성함")
    expect(
      screen.getByRole("checkbox", { name: "필수 항목" }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "기본 정보 01번 질문 삭제" }),
    ).not.toBeInTheDocument()
  })

  it("중앙은 파트별 기본 문항을 지울 수 있고 번호를 다시 매긴다", async () => {
    await openQuestionStep()

    fireEvent.focus(input("PM 01번 질문 제목"))
    click("PM 01번 질문 삭제")

    expect(input("PM 01번 질문 제목")).toHaveValue(
      "UMC를 통해 얻어가고 싶은 것과 기대하는 바를 서술해주세요.",
    )
    expect(screen.getByRole("button", { name: "PM 질문 추가" })).toHaveFocus()
  })

  it("추가한 문항은 주관식과 필수로 시작하고 제목에 포커스가 간다", async () => {
    await openQuestionStep()

    click("기본 정보 질문 추가")

    const title = input("기본 정보 10번 질문 제목")
    expect(title).toHaveFocus()
    expect(screen.getByRole("button", { name: "주관식" })).toHaveAttribute(
      "aria-pressed",
      "true",
    )
    expect(screen.getByRole("checkbox", { name: "필수 항목" })).toBeChecked()
    expect(
      screen.getByRole("button", { name: "기본 정보 10번 질문 순서 바꾸기" }),
    ).toBeInTheDocument()

    click("단일선택")
    expect(input("기본 정보 10번 질문 보기 1")).toHaveValue("")
  })

  it("빈 항목이 있으면 넘어가지 않고 채우면 넘어간다", async () => {
    await openQuestionStep()
    click("기본 정보 질문 추가")

    click("다음")
    expect(
      await screen.findByText(INCOMPLETE_TOAST, TOAST_MESSAGE),
    ).toBeInTheDocument()
    expect(input("기본 정보 10번 질문 제목")).toHaveFocus()

    typeInto("기본 정보 10번 질문 제목", "추가 질문")
    click("다음")
    expect(await screen.findByText(PENDING_STEP)).toBeInTheDocument()
  })

  it("기본 정보로 돌아가 모집 공고를 눌러도 빈 문항이 있으면 그 칸으로 보낸다", async () => {
    await openQuestionStep()
    click("기본 정보 질문 추가")
    click("이전")

    click("모집 공고")

    expect(
      await screen.findByText(INCOMPLETE_TOAST, TOAST_MESSAGE),
    ).toBeInTheDocument()
    expect(input("기본 정보 10번 질문 제목")).toHaveFocus()
    expect(screen.queryByText(PENDING_STEP)).not.toBeInTheDocument()
  })

  it.each([
    {
      state: "불러오는 중이면",
      loadTemplate: () => new Promise<never>(() => {}),
      stepMessage: "모집 문항을 불러오고 있어요.",
    },
    {
      state: "불러오지 못했으면",
      loadTemplate: () => Promise.reject(new Error()),
      stepMessage: "모집 문항을 불러오지 못했어요.",
    },
  ])(
    "문항을 $state 모집 공고 대신 모집 문항 단계를 연다",
    async ({ loadTemplate, stepMessage }) => {
      vi.spyOn(questionTemplateApi, "get").mockImplementationOnce(loadTemplate)
      await renderPage()
      for (const [name, value] of FILLED_INPUTS) typeInto(name, value)

      click("모집 공고")

      expect(
        await screen.findByText(TEMPLATE_NOT_READY_TOAST, TOAST_MESSAGE),
      ).toBeInTheDocument()
      expect(screen.getByText(stepMessage)).toBeInTheDocument()
      expect(screen.queryByText(PENDING_STEP)).not.toBeInTheDocument()
    },
  )

  it("문항을 불러오지 못해도 기본 정보 탭으로 돌아간다", async () => {
    vi.spyOn(questionTemplateApi, "get").mockRejectedValueOnce(new Error())
    await renderPage()
    for (const [name, value] of FILLED_INPUTS) typeInto(name, value)
    click("다음")
    await screen.findByText("모집 문항을 불러오지 못했어요.")

    click("기본 정보")

    expect(input("서류 모집 시작 날짜")).toHaveValue("2026-10-14")
  })

  it("빈 문항이 있어도 기본 정보 탭으로 돌아간다", async () => {
    await openQuestionStep()
    click("기본 정보 질문 추가")

    click("기본 정보")

    expect(input("서류 모집 시작 날짜")).toHaveValue("2026-10-14")
  })

  it("이전으로 돌아갔다 와도 고친 내용이 남는다", async () => {
    await openQuestionStep()
    typeInto("기본 정보 01번 질문 제목", "성함")

    click("이전")
    expect(input("서류 모집 시작 날짜")).toHaveValue("2026-10-14")
    click("다음")

    expect(input("기본 정보 01번 질문 제목")).toHaveValue("성함")
  })

  it("학교는 기본 문항을 읽기만 하고 직접 추가한 문항만 고치고 지운다", async () => {
    mockedGetMe.mockResolvedValue(SCHOOL_INFO)
    await openQuestionStep()

    expect(
      screen.queryByRole("textbox", { name: "기본 정보 01번 질문 제목" }),
    ).not.toBeInTheDocument()
    expect(screen.getByRole("heading", { name: /학번/ })).toBeInTheDocument()

    click("PM 질문 추가")
    typeInto("PM 04번 질문 제목", "우리 학교 질문")
    click("PM 04번 질문 삭제")

    expect(
      screen.queryByRole("textbox", { name: "PM 04번 질문 제목" }),
    ).not.toBeInTheDocument()
  })

  it("중앙이 문항을 등록하지 않았으면 학교는 안내만 본다", async () => {
    mockedGetMe.mockResolvedValue(SCHOOL_INFO)
    vi.spyOn(questionTemplateApi, "get").mockResolvedValueOnce({
      ...createMockQuestionTemplate(),
      registered: false,
    })
    await openQuestionStep()

    expect(screen.getByText(/모집 문항을 작성할 수 없어요/)).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "기본 정보 질문 추가" }),
    ).not.toBeInTheDocument()
  })
})
