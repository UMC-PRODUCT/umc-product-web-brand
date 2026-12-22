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
  mockedGetMe.mockResolvedValue(MY_INFO)
  mockedList.mockResolvedValue([])
  mockedDetail.mockResolvedValue(DETAIL)
})

afterEach(() => {
  vi.useRealTimers()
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
      await screen.findByText("이 단계는 다음 작업에서 준비할게요."),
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
      screen.queryByText("이 단계는 다음 작업에서 준비할게요."),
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
