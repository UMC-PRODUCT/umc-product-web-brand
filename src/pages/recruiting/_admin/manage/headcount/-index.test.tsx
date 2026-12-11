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
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest"

import { memberApi } from "@/api/member.api"
import { type MyInfo } from "@/api/member.types"
import { quotaApi } from "@/api/quota.api"
import {
  type ChapterQuotaResponse,
  type RecruitingQuotaPreviewV2Response,
  type RecruitingQuotaV2Response,
  type SchoolQuotaResponse,
  type TrackCounts,
} from "@/api/quota.types"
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
vi.mock("@/api/quota.api", () => ({
  quotaApi: {
    getQuotas: vi.fn(),
    saveQuotas: vi.fn(),
    previewQuotas: vi.fn(),
  },
}))

const mockedGetMe = vi.mocked(memberApi.getMe)
const mockedGetQuotas = vi.mocked(quotaApi.getQuotas)
const mockedSaveQuotas = vi.mocked(quotaApi.saveQuotas)
const mockedPreviewQuotas = vi.mocked(quotaApi.previewQuotas)

const GISU_ID = "6"
const HEADCOUNT_PATH = "/recruiting/manage/headcount"
const SEOUL_PATH = `${HEADCOUNT_PATH}?chapter=1`
const TOAST_MESSAGE = { selector: ".umc-toast__message" }

const SAVED_MESSAGE = "변경한 TO가 저장되었어요."
const SAVE_FAILED_MESSAGE = "TO를 저장하지 못했어요. 다시 시도해 주세요."
const AUTO_ASSIGN_STARTED_MESSAGE = "모집 인원 자동 배정이 시작되었어요."
const AUTO_ASSIGN_DIALOG_TITLE = "자동 배정을 하시겠어요?"
const PM_LIMIT_MESSAGE = /^현재 PM\S* 10명까지만 배정할 수 있어요\.$/
const DESIGN_LIMIT_MESSAGE = /^현재 Design\S* 10명까지만 배정할 수 있어요\.$/

const MY_INFO: MyInfo = {
  id: "1",
  name: "중앙 운영진",
  nickname: null,
  schoolId: null,
  schoolName: null,
  profileImageLink: null,
  isSuperAdmin: false,
  currentGisuMemberInfo: {
    gisuId: GISU_ID,
    generation: "11",
    isAdmin: true,
    roleTypes: ["CENTRAL_PRESIDENT"],
  },
  challengerRoles: [],
}

const NO_QUOTA: TrackCounts = {
  plan: "0",
  design: "0",
  webPe: "0",
  mobilePe: "0",
}

function makeSchool(
  schoolId: string,
  schoolName: string,
  quota: Partial<TrackCounts> = {},
): SchoolQuotaResponse {
  const isSet = Object.keys(quota).length > 0
  return {
    schoolId,
    schoolName,
    ...NO_QUOTA,
    ...quota,
    totalCount: "0",
    isSet,
    lastModifiedAt: isSet ? "2026-12-10T03:00:00Z" : null,
  }
}

function seoulChapter(hanyangQuota: Partial<TrackCounts> = {}) {
  return {
    chapterId: "1",
    chapterName: "서울",
    chapterApplicantCount: {
      plan: "10",
      design: "10",
      webPe: "40",
      mobilePe: "40",
    },
    schools: [
      makeSchool("11", "한양대", hanyangQuota),
      makeSchool("12", "서강대"),
    ],
  } satisfies ChapterQuotaResponse
}

const GYEONGGI_CHAPTER: ChapterQuotaResponse = {
  chapterId: "2",
  chapterName: "경기",
  chapterApplicantCount: {
    plan: "6",
    design: "6",
    webPe: "20",
    mobilePe: "20",
  },
  schools: [
    makeSchool("21", "아주대", {
      plan: "1",
      design: "1",
      webPe: "5",
      mobilePe: "5",
    }),
  ],
}

function makeOverview(
  overrides: Partial<RecruitingQuotaV2Response> = {},
): RecruitingQuotaV2Response {
  return {
    totalApplicantCount: {
      plan: "16",
      design: "16",
      webPe: "60",
      mobilePe: "60",
    },
    aggregatedAt: "2026-12-10T00:00:00Z",
    chapters: [seoulChapter(), GYEONGGI_CHAPTER],
    revision: "rev-1",
    editableSchoolIds: ["11", "12", "21"],
    autoAssignableChapterIds: ["1", "2"],
    ...overrides,
  }
}

const SEOUL_PREVIEW: RecruitingQuotaPreviewV2Response = {
  chapters: [
    {
      chapterId: "1",
      chapterName: "서울",
      schools: [
        {
          schoolId: "11",
          schoolName: "한양대",
          plan: "2",
          design: "2",
          webPe: "8",
          mobilePe: "8",
        },
        {
          schoolId: "12",
          schoolName: "서강대",
          plan: "3",
          design: "3",
          webPe: "12",
          mobilePe: "12",
        },
      ],
    },
  ],
}

function serverError(status: number, message: string) {
  return {
    isAxiosError: true,
    response: { status, data: { code: "TEST-0000", message } },
  }
}

function deferred<T>() {
  let resolve: (value: T) => void = () => {}
  const promise = new Promise<T>((done) => {
    resolve = done
  })
  return { promise, resolve }
}

async function renderAt(path: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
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

function quotaInput(schoolName: string, partLabel: string) {
  return screen.findByRole("textbox", {
    name: `${schoolName} ${partLabel} 모집 인원`,
  })
}

function queryQuotaInput(schoolName: string, partLabel: string) {
  return screen.queryByRole("textbox", {
    name: `${schoolName} ${partLabel} 모집 인원`,
  })
}

function saveButton() {
  return screen.getByRole("button", { name: "저장" })
}

function autoAssignButton() {
  return screen.getByRole("button", { name: "자동 배정" })
}

beforeAll(() => {
  vi.spyOn(window, "scrollTo").mockImplementation(() => {})
})

afterEach(() => {
  for (const mocked of [
    mockedGetMe,
    mockedGetQuotas,
    mockedSaveQuotas,
    mockedPreviewQuotas,
  ]) {
    mocked.mockReset()
  }
})

function givenOverview(
  initial: RecruitingQuotaV2Response,
  refetched: RecruitingQuotaV2Response = initial,
) {
  mockedGetMe.mockResolvedValue(MY_INFO)
  mockedGetQuotas.mockResolvedValueOnce(initial).mockResolvedValue(refetched)
}

describe("모집 인원 계산 화면 저장", () => {
  it("칸을 고치고 저장하면 고친 학교만 저장 API로 보내고 저장 완료를 알린다", async () => {
    givenOverview(
      makeOverview(),
      makeOverview({
        chapters: [seoulChapter({ plan: "3" }), GYEONGGI_CHAPTER],
        revision: "rev-2",
      }),
    )
    mockedSaveQuotas.mockResolvedValue(undefined)
    await renderAt(HEADCOUNT_PATH)

    fireEvent.change(await quotaInput("한양대", "PM"), {
      target: { value: "3" },
    })
    expect(saveButton()).toBeEnabled()
    fireEvent.click(saveButton())

    expect(
      await screen.findByText(SAVED_MESSAGE, TOAST_MESSAGE),
    ).toBeInTheDocument()
    expect(mockedSaveQuotas).toHaveBeenCalledWith(GISU_ID, {
      revision: "rev-1",
      schools: [{ schoolId: 11, plan: 3, design: 0, webPe: 0, mobilePe: 0 }],
    })
    await waitFor(() => expect(mockedGetQuotas).toHaveBeenCalledTimes(2))
    await waitFor(() => expect(saveButton()).toBeDisabled())
    expect(await quotaInput("한양대", "PM")).toHaveValue("3")
  })

  it.each([
    {
      reason: "서버 문구",
      error: serverError(
        409,
        "다른 사용자가 TO를 수정했어요. 화면을 새로고침 후 다시 시도해주세요.",
      ),
      message:
        "다른 사용자가 TO를 수정했어요. 화면을 새로고침 후 다시 시도해주세요.",
    },
    {
      reason: "기본 문구",
      error: new Error("Network Error"),
      message: SAVE_FAILED_MESSAGE,
    },
  ])(
    "저장에 실패하면 $reason를 토스트로 띄우고 고친 값과 저장 버튼을 그대로 둔다",
    async ({ error, message }) => {
      givenOverview(makeOverview())
      mockedSaveQuotas.mockRejectedValue(error)
      await renderAt(HEADCOUNT_PATH)

      fireEvent.change(await quotaInput("한양대", "PM"), {
        target: { value: "3" },
      })
      fireEvent.click(saveButton())

      expect(
        await screen.findByText(message, TOAST_MESSAGE),
      ).toBeInTheDocument()
      await waitFor(() => expect(saveButton()).toBeEnabled())
      expect(await quotaInput("한양대", "PM")).toHaveValue("3")
      expect(mockedGetQuotas).toHaveBeenCalledTimes(1)
    },
  )
})

describe("모집 인원 계산 화면 자동 배정", () => {
  it("임의 배정 지부가 화면에 있으면 확인 모달을 띄우고 돌아가기를 누르면 배정안을 요청하지 않는다", async () => {
    givenOverview(makeOverview())
    await renderAt(HEADCOUNT_PATH)
    await quotaInput("한양대", "PM")

    fireEvent.click(autoAssignButton())
    const dialog = await screen.findByRole("alertdialog", {
      name: AUTO_ASSIGN_DIALOG_TITLE,
    })
    fireEvent.click(screen.getByRole("button", { name: "돌아가기" }))

    await waitFor(() => expect(dialog).not.toBeInTheDocument())
    expect(mockedPreviewQuotas).not.toHaveBeenCalled()
  })

  it("확인 모달에서 자동 배정하기를 누르면 전체 지부의 배정안을 요청해 표에 반영한다", async () => {
    givenOverview(makeOverview())
    mockedPreviewQuotas.mockResolvedValue(SEOUL_PREVIEW)
    await renderAt(HEADCOUNT_PATH)
    await quotaInput("한양대", "PM")

    fireEvent.click(autoAssignButton())
    await screen.findByRole("alertdialog", { name: AUTO_ASSIGN_DIALOG_TITLE })
    fireEvent.click(screen.getByRole("button", { name: "자동 배정하기" }))

    expect(
      await screen.findByText(AUTO_ASSIGN_STARTED_MESSAGE, TOAST_MESSAGE),
    ).toBeInTheDocument()
    expect(mockedPreviewQuotas).toHaveBeenCalledWith(GISU_ID, {
      chapterId: null,
    })
    expect(await quotaInput("한양대", "PM")).toHaveValue("2")
    expect(await quotaInput("서강대", "Web PE")).toHaveValue("12")
    expect(await quotaInput("아주대", "PM")).toHaveValue("1")
  })

  it("임의 배정 지부가 없는 지부 탭에서는 모달 없이 그 지부의 배정안을 요청한다", async () => {
    givenOverview(makeOverview())
    mockedPreviewQuotas.mockResolvedValue(SEOUL_PREVIEW)
    await renderAt(SEOUL_PATH)
    await quotaInput("한양대", "PM")

    fireEvent.click(autoAssignButton())

    expect(
      await screen.findByText(AUTO_ASSIGN_STARTED_MESSAGE, TOAST_MESSAGE),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole("alertdialog", { name: AUTO_ASSIGN_DIALOG_TITLE }),
    ).not.toBeInTheDocument()
    expect(mockedPreviewQuotas).toHaveBeenCalledWith(GISU_ID, { chapterId: 1 })
    expect(await quotaInput("한양대", "PM")).toHaveValue("2")
  })

  it("배정안을 받는 동안 입력칸을 잠그고 받은 뒤 다시 연다", async () => {
    givenOverview(makeOverview())
    const preview = deferred<RecruitingQuotaPreviewV2Response>()
    mockedPreviewQuotas.mockReturnValue(preview.promise)
    await renderAt(SEOUL_PATH)
    await quotaInput("한양대", "PM")

    fireEvent.click(autoAssignButton())

    await waitFor(() =>
      expect(queryQuotaInput("한양대", "PM")).not.toBeInTheDocument(),
    )
    expect(queryQuotaInput("서강대", "PM")).not.toBeInTheDocument()

    await act(async () => preview.resolve(SEOUL_PREVIEW))

    expect(await quotaInput("한양대", "PM")).toHaveValue("2")
  })

  it("배정안 요청이 실패하면 서버 문구를 토스트로 띄우고 표를 그대로 둔다", async () => {
    givenOverview(makeOverview())
    const message = "자동 배정안을 계산할 수 없는 지부예요."
    mockedPreviewQuotas.mockRejectedValue(serverError(400, message))
    await renderAt(SEOUL_PATH)
    await quotaInput("한양대", "PM")

    fireEvent.click(autoAssignButton())

    expect(await screen.findByText(message, TOAST_MESSAGE)).toBeInTheDocument()
    expect(await quotaInput("한양대", "PM")).toHaveValue("0")
    expect(
      screen.queryByText(AUTO_ASSIGN_STARTED_MESSAGE, TOAST_MESSAGE),
    ).not.toBeInTheDocument()
  })

  it.each([
    { tab: "전체", path: HEADCOUNT_PATH, enabled: false, state: "비활성" },
    { tab: "서울", path: SEOUL_PATH, enabled: true, state: "활성" },
    {
      tab: "경기",
      path: `${HEADCOUNT_PATH}?chapter=2`,
      enabled: false,
      state: "비활성",
    },
  ])(
    "자동 배정할 수 있는 지부가 서울뿐이면 $tab 탭의 자동 배정 버튼은 $state 상태다",
    async ({ path, enabled }) => {
      givenOverview(makeOverview({ autoAssignableChapterIds: ["1"] }))
      await renderAt(path)
      await screen.findByRole("heading", { name: "학교별 파트 TO" })

      if (enabled) expect(autoAssignButton()).toBeEnabled()
      else expect(autoAssignButton()).toBeDisabled()
    },
  )
})

describe("모집 인원 계산 화면 한도 안내", () => {
  it("지원자 수를 넘겨 입력하면 한도를 알리고 다른 파트를 또 넘기면 앞의 안내를 닫는다", async () => {
    givenOverview(makeOverview())
    await renderAt(SEOUL_PATH)

    fireEvent.change(await quotaInput("한양대", "PM"), {
      target: { value: "11" },
    })
    expect(
      await screen.findByText(PM_LIMIT_MESSAGE, TOAST_MESSAGE),
    ).toBeInTheDocument()

    fireEvent.change(await quotaInput("한양대", "Design"), {
      target: { value: "11" },
    })
    expect(
      await screen.findByText(DESIGN_LIMIT_MESSAGE, TOAST_MESSAGE),
    ).toBeInTheDocument()
    await waitFor(() =>
      expect(
        screen.queryByText(PM_LIMIT_MESSAGE, TOAST_MESSAGE),
      ).not.toBeInTheDocument(),
    )
  })
})

describe("모집 인원 계산 화면 조회", () => {
  it("본문 위에 시안의 브레드크럼, 제목, 설명을 보여 준다", async () => {
    givenOverview(makeOverview())
    await renderAt(HEADCOUNT_PATH)

    expect(
      await screen.findByRole("heading", { level: 1, name: "모집 인원 계산" }),
    ).toBeInTheDocument()
    expect(
      screen.getByText("지원 현황을 보며 학교별 모집 인원을 확정해요."),
    ).toBeInTheDocument()
    const breadcrumb = screen.getByRole("navigation", { name: "브레드크럼" })
    expect(
      within(breadcrumb)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual(["리크루팅", "모집 관리", "모집 인원 계산"])
  })

  it("조회에 실패하면 서버 문구와 다시 시도를 보여 주고 다시 시도해 성공하면 표를 보여 준다", async () => {
    const message = "모집 인원을 조회할 권한이 없어요."
    mockedGetMe.mockResolvedValue(MY_INFO)
    mockedGetQuotas
      .mockRejectedValueOnce(serverError(403, message))
      .mockResolvedValue(makeOverview())
    await renderAt(HEADCOUNT_PATH)

    expect(await screen.findByText(message)).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "다시 시도" }))

    expect(await quotaInput("한양대", "PM")).toHaveValue("0")
    expect(screen.queryByText(message)).not.toBeInTheDocument()
  })
})
