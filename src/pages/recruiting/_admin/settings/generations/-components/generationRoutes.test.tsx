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

import { generationApi } from "@/api/generation.api"
import { generationKeys } from "@/api/generation.queries"
import { type Generation, type GenerationDetail } from "@/api/generation.types"
import { memberApi } from "@/api/member.api"
import { type MyInfo } from "@/api/member.types"
import { type RecruitingRole } from "@/pages/recruiting/-permission/roles"
import { routeTree } from "@/routeTree.gen"

import { curriculumKeys } from "../$generationId/curriculum/-api/curriculum.queries"

// 운영진 진입 가드는 SSO와 내 정보 API를 부른다. 테스트에서는 정한 역할로 통과시킨다
const viewerRole = vi.hoisted(() => ({ current: "HQ_LEAD" as string }))
vi.mock("@/pages/recruiting/_admin/-guard/load-admin-access", () => ({
  loadAdminAccess: async () => ({
    status: "allowed",
    viewer: { assignments: [{ role: viewerRole.current }] },
  }),
}))
// 헤더는 내 정보 API를 따로 불러서 이 테스트와 상관없는 요청이 나간다
vi.mock("@/components/recruiting/AdminHeader", () => ({
  AdminHeader: () => null,
}))
vi.mock("@/api/member.api", () => ({
  memberApi: { getMe: vi.fn() },
}))
vi.mock("@/api/generation.api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/api/generation.api")>()
  return {
    ...actual,
    generationApi: {
      ...actual.generationApi,
      list: vi.fn(),
      creationEligibility: vi.fn(),
      create: vi.fn(),
      detail: vi.fn(),
      update: vi.fn(),
      remove: vi.fn(),
    },
  }
})

const LIST_PATH = "/recruiting/settings/generations"

const ELEVENTH: Generation = {
  id: "11",
  generation: "11",
  startDate: "2099-03-01",
  startTime: "00:00",
  endDate: "2099-08-31",
  endTime: "23:59",
  active: false,
}

const SAMPLE_GENERATIONS: Generation[] = [ELEVENTH]

function toDetail(
  generation: Generation,
  overrides: Partial<GenerationDetail> = {},
): GenerationDetail {
  return {
    ...generation,
    recruitingStartDate: "",
    recruitingStartTime: "",
    recruitingEndDate: "",
    recruitingEndTime: "",
    canEdit: true,
    canEditRecruitingStart: true,
    canEditParts: true,
    canDeleteParts: false,
    canDelete: true,
    parts: [{ partId: "1", name: "PM" }],
    ...overrides,
  }
}

// axios 오류 모양(isAxiosError, response.status, response.data.message)만 흉내 낸다
function serverError(status: number, message?: string, code = "TEST") {
  return Object.assign(new Error(`Request failed with status ${status}`), {
    isAxiosError: true,
    response: { status, data: message ? { code, message } : {} },
  })
}

const toastText = (text: string) =>
  screen.findByText(text, { selector: ".umc-toast__message" })

function makeMyInfo(role: RecruitingRole): MyInfo {
  const isSuperAdmin = role === "SUPER_ADMIN"
  return {
    id: "1",
    name: "테스트",
    nickname: null,
    schoolId: "10",
    schoolName: null,
    profileImageLink: null,
    isSuperAdmin,
    currentGisuMemberInfo: {
      gisuId: "11",
      generation: "11",
      isAdmin: true,
      roleTypes: isSuperAdmin ? [] : ["CENTRAL_PRESIDENT"],
    },
    challengerRoles: isSuperAdmin
      ? []
      : [
          {
            id: "101",
            roleType: "CENTRAL_PRESIDENT",
            organizationType: "CENTRAL",
            organizationId: "11",
            gisuId: "11",
          },
        ],
  }
}

async function renderAt(
  path: string,
  role: RecruitingRole,
  generations: Generation[] = SAMPLE_GENERATIONS,
) {
  viewerRole.current = role
  vi.mocked(memberApi.getMe).mockResolvedValue(makeMyInfo(role))
  vi.mocked(generationApi.list).mockResolvedValue(generations)
  if (!vi.mocked(generationApi.creationEligibility).getMockImplementation())
    vi.mocked(generationApi.creationEligibility).mockResolvedValue({
      canCreate: true,
      creatableAt: null,
    })
  if (!vi.mocked(generationApi.detail).getMockImplementation())
    vi.mocked(generationApi.detail).mockImplementation(async (gisuId) => {
      const found = SAMPLE_GENERATIONS.find((item) => item.id === gisuId)
      if (!found) throw serverError(404, "기수를 찾을 수 없어요.")
      return toDetail(found)
    })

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

// 라우터의 스크롤 복원이 jsdom에 없는 window.scrollTo를 부른다
beforeAll(() => {
  vi.spyOn(window, "scrollTo").mockImplementation(() => {})
})

afterEach(() => {
  viewerRole.current = "HQ_LEAD"
  vi.resetAllMocks()
  vi.spyOn(window, "scrollTo").mockImplementation(() => {})
})

describe("기수 설정 목록", () => {
  it.each(["SUPER_ADMIN", "HQ_LEAD"] as const)(
    "%s에게는 새 기수 버튼을 보여 준다",
    async (role) => {
      await renderAt(LIST_PATH, role)

      expect(
        await screen.findByRole("button", { name: "새 기수" }),
      ).toBeInTheDocument()
      expect(generationApi.list).toHaveBeenCalledWith(
        role === "SUPER_ADMIN" ? null : "101",
      )
    },
  )

  it.each([
    "HQ_ADMIN",
    "CHAPTER_ADMIN",
    "SCHOOL_ADMIN",
    "SCHOOL_STAFF",
  ] as const)("%s에게는 새 기수 버튼을 숨긴다", async (role) => {
    await renderAt(LIST_PATH, role)

    expect(await screen.findByText("UMC 11기")).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "새 기수" }),
    ).not.toBeInTheDocument()
  })

  it("서버가 아직 만들 수 없다고 하면 새 기수 버튼이 비활성이다", async () => {
    vi.mocked(generationApi.creationEligibility).mockResolvedValue({
      canCreate: false,
      creatableAt: "2099-07-11T15:00:00Z",
    })
    await renderAt(LIST_PATH, "HQ_LEAD")

    expect(await screen.findByText("UMC 11기")).toBeInTheDocument()
    await waitFor(() =>
      expect(generationApi.creationEligibility).toHaveBeenCalledWith("101"),
    )
    expect(screen.getByRole("button", { name: "새 기수" })).toBeDisabled()
  })

  it("서버가 만들 수 있다고 하면 새 기수 버튼을 누를 수 있다", async () => {
    await renderAt(LIST_PATH, "HQ_LEAD")

    expect(await screen.findByText("UMC 11기")).toBeInTheDocument()
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "새 기수" })).toBeEnabled(),
    )
  })

  it("슈퍼 관리자는 직책 ID 없이 생성 가능 여부를 조회한다", async () => {
    await renderAt(LIST_PATH, "SUPER_ADMIN")

    await waitFor(() =>
      expect(generationApi.creationEligibility).toHaveBeenCalledWith(null),
    )
  })

  it("생성 가능 여부를 받기 전과 조회가 실패했을 때는 비활성이다", async () => {
    let reject: (error: unknown) => void = () => {}
    vi.mocked(generationApi.creationEligibility).mockImplementation(
      () =>
        new Promise((_resolve, rejectFn) => {
          reject = rejectFn
        }),
    )
    await renderAt(LIST_PATH, "HQ_LEAD")

    expect(await screen.findByText("UMC 11기")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "새 기수" })).toBeDisabled()

    await act(async () => reject(serverError(500)))
    expect(screen.getByRole("button", { name: "새 기수" })).toBeDisabled()
  })

  it("만들 수 있다고 받은 뒤 재조회가 실패하면 비활성으로 바꾼다", async () => {
    vi.mocked(generationApi.creationEligibility)
      .mockResolvedValueOnce({ canCreate: true, creatableAt: null })
      .mockRejectedValue(serverError(500))
    const router = await renderAt(LIST_PATH, "HQ_LEAD")
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "새 기수" })).toBeEnabled(),
    )

    await act(async () =>
      router.options.context.queryClient.invalidateQueries({
        queryKey: generationKeys.all,
      }),
    )

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "새 기수" })).toBeDisabled(),
    )
  })

  it.each([
    "HQ_ADMIN",
    "CHAPTER_ADMIN",
    "SCHOOL_ADMIN",
    "SCHOOL_STAFF",
  ] as const)(
    "%s는 읽기 권한이라 생성 가능 여부를 요청하지 않는다",
    async (role) => {
      await renderAt(LIST_PATH, role)

      expect(await screen.findByText("UMC 11기")).toBeInTheDocument()
      expect(generationApi.creationEligibility).not.toHaveBeenCalled()
    },
  )
})

describe("새 기수 생성 화면", () => {
  it("편집 권한이면 생성 화면을 연다", async () => {
    const router = await renderAt(`${LIST_PATH}/new`, "HQ_LEAD")

    expect(router.state.location.pathname).toBe(`${LIST_PATH}/new`)
    expect(
      await screen.findByRole("heading", { name: "새 기수 생성" }),
    ).toBeInTheDocument()
  })

  it("읽기 권한으로 URL에 들어오면 기수 목록으로 돌려보낸다", async () => {
    const router = await renderAt(`${LIST_PATH}/new`, "HQ_ADMIN")

    expect(router.state.location.pathname).toBe(LIST_PATH)
    expect(
      await screen.findByRole("heading", { name: "기수 설정" }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole("heading", { name: "새 기수 생성" }),
    ).not.toBeInTheDocument()
  })
})

describe("새 기수 생성 요청", () => {
  it("입력한 활동 파트를 기수 값과 함께 생성 API에 넘긴다", async () => {
    vi.mocked(generationApi.create).mockResolvedValue({
      ...ELEVENTH,
      id: "12",
      generation: "12",
    })
    const router = await renderAt(`${LIST_PATH}/new`, "HQ_LEAD")
    const type = (name: string, value: string) =>
      fireEvent.change(screen.getByRole("textbox", { name }), {
        target: { value },
      })

    await screen.findByRole("textbox", { name: "기수" })
    type("기수", "12")
    type("시작 날짜", "20260901")
    type("시작 시간", "0000")
    type("종료 날짜", "20270228")
    type("종료 시간", "2359")
    type("리크루팅 시작 날짜", "20260810")
    type("리크루팅 시작 시간", "0900")
    type("리크루팅 종료 날짜", "20260824")
    type("리크루팅 종료 시간", "2359")
    type("파트 01 이름", "PM")
    type("파트 02 이름", "Design")
    type("파트 03 이름", " Web ")
    type("파트 04 이름", "Android")
    fireEvent.click(screen.getByRole("button", { name: "기수 생성" }))
    fireEvent.click(await screen.findByRole("button", { name: "생성하기" }))

    await waitFor(() =>
      expect(generationApi.create).toHaveBeenCalledWith("101", {
        generation: "12",
        startDate: "2026-09-01",
        startTime: "00:00",
        endDate: "2027-02-28",
        endTime: "23:59",
        recruitingStartDate: "2026-08-10",
        recruitingStartTime: "09:00",
        recruitingEndDate: "2026-08-24",
        recruitingEndTime: "23:59",
        parts: ["PM", "Design", "Web", "Android"],
      }),
    )
    await waitFor(() => expect(router.state.location.pathname).toBe(LIST_PATH))
  })
})

describe("기수 관리 화면 조회", () => {
  it("상세를 불러오는 동안 안내를 보여 주고, 불러오면 서버 값으로 폼을 채운다", async () => {
    let resolveDetail: (detail: GenerationDetail) => void = () => {}
    vi.mocked(generationApi.detail).mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveDetail = resolve
        }),
    )

    await renderAt(`${LIST_PATH}/11`, "HQ_LEAD")

    expect(
      await screen.findByText("기수 정보를 불러오고 있어요."),
    ).toHaveAttribute("role", "status")
    await act(async () =>
      resolveDetail(toDetail({ ...ELEVENTH, startTime: "09:00" })),
    )

    expect(
      await screen.findByRole("textbox", { name: "시작 시간" }),
    ).toHaveValue("09:00")
    expect(generationApi.detail).toHaveBeenCalledWith("11", "101")
    expect(
      screen.getByText(
        "생성된 기수의 정보를 확인하고 수정하거나 삭제할 수 있어요.",
      ),
    ).toBeInTheDocument()
  })

  it("슈퍼 관리자는 직책 ID 없이 상세를 조회한다", async () => {
    await renderAt(`${LIST_PATH}/11`, "SUPER_ADMIN")

    expect(
      await screen.findByRole("button", { name: "기수 삭제" }),
    ).toBeInTheDocument()
    expect(generationApi.detail).toHaveBeenCalledWith("11", null)
  })

  it.each([
    [403, "이 기수를 조회할 권한이 없어요."],
    [404, "기수를 찾을 수 없어요."],
  ])(
    "%i 오류면 서버 문구와 목록으로 돌아가기 버튼을 보여 준다",
    async (status, message) => {
      vi.mocked(generationApi.detail).mockRejectedValue(
        serverError(status, message),
      )

      const router = await renderAt(`${LIST_PATH}/11`, "HQ_LEAD")

      const alert = await screen.findByRole("alert")
      expect(alert).toHaveTextContent(message)
      expect(
        screen.queryByRole("button", { name: "다시 시도" }),
      ).not.toBeInTheDocument()
      fireEvent.click(
        screen.getByRole("button", { name: "기수 목록으로 돌아가기" }),
      )
      await waitFor(() =>
        expect(router.state.location.pathname).toBe(LIST_PATH),
      )
    },
  )

  it("5xx 오류면 기본 문구와 다시 시도 버튼을 보여 주고, 다시 시도해 성공하면 폼을 연다", async () => {
    vi.mocked(generationApi.detail)
      .mockRejectedValueOnce(serverError(500, "Internal Server Error"))
      .mockResolvedValue(toDetail(ELEVENTH))

    await renderAt(`${LIST_PATH}/11`, "HQ_LEAD")

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "기수 정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.",
    )
    expect(screen.queryByText("Internal Server Error")).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "다시 시도" }))

    expect(await screen.findByRole("textbox", { name: "기수" })).toHaveValue(
      "11",
    )
    expect(generationApi.detail).toHaveBeenCalledTimes(2)
  })

  it("직책이 없는 다른 기수는 총괄 직책 ID로 조회하고 서버가 막으면 읽기 전용으로 보여 준다", async () => {
    const tenth: Generation = {
      id: "10",
      generation: "10",
      startDate: "2025-09-01",
      startTime: "00:00",
      endDate: "2026-02-28",
      endTime: "23:59",
      active: false,
    }
    vi.mocked(generationApi.detail).mockResolvedValue(
      toDetail(tenth, {
        canEdit: false,
        canEditParts: false,
        canDelete: false,
      }),
    )

    await renderAt(`${LIST_PATH}/10`, "HQ_LEAD")

    expect(
      await screen.findByRole("heading", { name: "10기" }),
    ).toBeInTheDocument()
    expect(generationApi.detail).toHaveBeenCalledWith("10", "101")
    expect(screen.getByRole("textbox", { name: "기수" })).toBeDisabled()
    for (const name of ["기수 삭제", "초기화", "저장"]) {
      expect(screen.queryByRole("button", { name })).not.toBeInTheDocument()
    }
    expect(
      screen.getByText("생성된 기수의 정보를 확인할 수 있어요."),
    ).toBeInTheDocument()
  })

  it("파트가 없는 운영 중인 기수(정보 수정 불가, 삭제 가능)는 기수 삭제 버튼만 보여 준다", async () => {
    vi.mocked(generationApi.detail).mockResolvedValue(
      toDetail(ELEVENTH, {
        active: true,
        canEdit: false,
        canEditParts: false,
        canDelete: true,
        parts: [],
      }),
    )

    await renderAt(`${LIST_PATH}/11`, "HQ_LEAD")

    expect(
      await screen.findByRole("button", { name: "기수 삭제" }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "저장" }),
    ).not.toBeInTheDocument()
    expect(
      screen.getByText("생성된 기수의 정보를 확인하고 삭제할 수 있어요."),
    ).toBeInTheDocument()
  })

  it("서버가 수정·삭제를 허용해도 읽기 권한 운영진에게는 버튼을 두지 않는다", async () => {
    await renderAt(`${LIST_PATH}/11`, "HQ_ADMIN")

    expect(await screen.findByRole("textbox", { name: "기수" })).toBeDisabled()
    expect(
      screen.queryByRole("button", { name: "기수 삭제" }),
    ).not.toBeInTheDocument()
  })

  it.each(["SUPER_ADMIN", "HQ_LEAD"] as const)(
    "서버가 모든 권한을 막은 과거 기수는 %s라도 수정·삭제 없이 조회만 할 수 있다",
    async (role) => {
      const past: Generation = {
        id: "10",
        generation: "10",
        startDate: "2020-03-01",
        startTime: "00:00",
        endDate: "2020-08-31",
        endTime: "23:59",
        active: false,
      }
      vi.mocked(generationApi.detail).mockResolvedValue(
        toDetail(past, {
          active: false,
          canEdit: false,
          canEditRecruitingStart: false,
          canEditParts: false,
          canDeleteParts: false,
          canDelete: false,
        }),
      )

      await renderAt(`${LIST_PATH}/10`, role)

      expect(
        await screen.findByRole("textbox", { name: "기수" }),
      ).toBeDisabled()
      expect(
        screen.getByRole("textbox", { name: "파트 01 이름" }),
      ).toBeDisabled()
      for (const name of ["기수 삭제", "초기화", "저장"]) {
        expect(screen.queryByRole("button", { name })).not.toBeInTheDocument()
      }
      expect(
        screen.getByText("생성된 기수의 정보를 확인할 수 있어요."),
      ).toBeInTheDocument()
    },
  )

  it("활동 종료일이 지났어도 서버가 허용하면 화면이 시각을 다시 계산해 막지 않는다", async () => {
    // 공식 리크루팅 종료 전이라 서버는 아직 설정이 열려 있다고 본다
    vi.mocked(generationApi.detail).mockResolvedValue(
      toDetail(
        {
          ...ELEVENTH,
          startDate: "2020-03-01",
          endDate: "2020-08-31",
        },
        { canDeleteParts: true },
      ),
    )

    await renderAt(`${LIST_PATH}/11`, "HQ_LEAD")

    expect(await screen.findByRole("textbox", { name: "기수" })).toBeEnabled()
    expect(screen.getByRole("button", { name: "기수 삭제" })).toBeVisible()
    expect(screen.getByRole("button", { name: "파트 01 삭제" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "추가하기" })).toBeEnabled()
  })

  it("읽기 권한 운영진에게는 서버가 허용해도 추가하기를 비활성으로 둔다", async () => {
    vi.mocked(generationApi.detail).mockResolvedValue(
      toDetail(ELEVENTH, { canDeleteParts: true }),
    )

    await renderAt(`${LIST_PATH}/11`, "HQ_ADMIN")

    expect(await screen.findByRole("textbox", { name: "기수" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "추가하기" })).toBeDisabled()
  })
})

describe("기수 관리 화면 수정", () => {
  const change = (name: string, value: string) =>
    fireEvent.change(screen.getByRole("textbox", { name }), {
      target: { value },
    })
  const save = async () => {
    fireEvent.click(screen.getByRole("button", { name: "저장" }))
    fireEvent.click(await screen.findByRole("button", { name: "저장하기" }))
  }
  const partField = () => screen.getByRole("textbox", { name: "파트 01 이름" })

  it("운영 중인 기수는 등록된 파트를 보여 주고 바꾼 파트 이름만 저장한다", async () => {
    let parts = [{ partId: "1", name: "PM" }]
    vi.mocked(generationApi.detail).mockImplementation(async () =>
      toDetail(ELEVENTH, { active: true, canEdit: false, parts }),
    )
    vi.mocked(generationApi.update).mockImplementation(async () => {
      parts = [{ partId: "1", name: "Server" }]
      return ELEVENTH
    })

    await renderAt(`${LIST_PATH}/11`, "HQ_LEAD")
    expect(
      await screen.findByRole("textbox", { name: "파트 01 이름" }),
    ).toHaveValue("PM")
    expect(
      screen.getByText(
        "생성된 기수의 정보를 확인하고 수정하거나 삭제할 수 있어요.",
      ),
    ).toBeInTheDocument()

    change("파트 01 이름", "Server")
    await save()

    await waitFor(() =>
      expect(generationApi.update).toHaveBeenCalledWith("11", "101", {
        parts: {
          renamed: [{ partId: "1", name: "Server" }],
          added: [],
          deletedIds: [],
        },
      }),
    )
    expect(partField()).toHaveValue("Server")
    expect(screen.getByRole("button", { name: "저장" })).toBeDisabled()
  })

  it("공식 리크루팅이 시작된 기수는 시작 칸을 잠그고 종료만 바꿔 저장한다", async () => {
    const detail = toDetail(ELEVENTH, {
      recruitingStartDate: "2099-02-09",
      recruitingStartTime: "09:00",
      recruitingEndDate: "2099-02-23",
      recruitingEndTime: "23:59",
      canEditRecruitingStart: false,
    })
    vi.mocked(generationApi.detail).mockResolvedValue(detail)
    vi.mocked(generationApi.update).mockResolvedValue(ELEVENTH)

    await renderAt(`${LIST_PATH}/11`, "HQ_LEAD")
    expect(
      await screen.findByRole("textbox", { name: "리크루팅 시작 날짜" }),
    ).toBeDisabled()
    expect(
      screen.getByRole("textbox", { name: "리크루팅 시작 시간" }),
    ).toBeDisabled()
    expect(
      screen.getByRole("textbox", { name: "리크루팅 시작 날짜" }),
    ).toHaveValue("2099-02-09")

    change("리크루팅 종료 날짜", "20990224")
    await save()

    await waitFor(() => expect(generationApi.update).toHaveBeenCalledOnce())
    const info = vi.mocked(generationApi.update).mock.calls[0]?.[2].info
    expect(info).toMatchObject({
      recruitingEndDate: "2099-02-24",
      recruitingEndTime: "23:59",
    })
    expect(info).not.toHaveProperty("recruitingStartDate")
    expect(info).not.toHaveProperty("recruitingStartTime")
  })

  it("기수 번호와 파트 이름을 함께 저장해 상세·목록이 다시 조회돼도 바꾼 파트가 남는다", async () => {
    let saved: Generation = ELEVENTH
    let parts = [{ partId: "1", name: "PM" }]
    vi.mocked(generationApi.detail).mockImplementation(async () =>
      toDetail(saved, { parts }),
    )
    vi.mocked(generationApi.update).mockImplementation(async () => {
      saved = { ...ELEVENTH, generation: "12" }
      parts = [{ partId: "1", name: "Server" }]
      return saved
    })

    await renderAt(`${LIST_PATH}/11`, "HQ_LEAD")
    expect(
      await screen.findByRole("button", { name: "기수 삭제" }),
    ).toBeInTheDocument()
    expect(generationApi.list).toHaveBeenCalled()
    vi.mocked(generationApi.list).mockImplementation(async () => [saved])

    change("파트 01 이름", "Server")
    change("기수", "12")
    await save()

    await waitFor(() =>
      expect(generationApi.update).toHaveBeenCalledWith("11", "101", {
        info: {
          generation: "12",
          startDate: "2099-03-01",
          startTime: "00:00",
          endDate: "2099-08-31",
          endTime: "23:59",
          recruitingStartDate: "",
          recruitingStartTime: "",
          recruitingEndDate: "",
          recruitingEndTime: "",
        },
        parts: {
          renamed: [{ partId: "1", name: "Server" }],
          added: [],
          deletedIds: [],
        },
      }),
    )
    expect(
      await screen.findByRole("heading", { name: "12기" }),
    ).toBeInTheDocument()
    expect(partField()).toHaveValue("Server")
    expect(screen.getByRole("button", { name: "저장" })).toBeDisabled()
  })

  it("저장 후 상세 재조회가 5xx로 실패해도 폼과 파트 입력을 유지하고, 다시 시도로 복구한다", async () => {
    const updated: Generation = { ...ELEVENTH, generation: "12" }
    const parts = [{ partId: "1", name: "Server" }]
    vi.mocked(generationApi.detail)
      .mockResolvedValueOnce(toDetail(ELEVENTH))
      .mockRejectedValueOnce(serverError(500, "Internal Server Error"))
      .mockResolvedValueOnce(toDetail(updated, { parts }))
    vi.mocked(generationApi.update).mockResolvedValue(updated)

    await renderAt(`${LIST_PATH}/11`, "HQ_LEAD")
    expect(await screen.findByRole("textbox", { name: "기수" })).toHaveValue(
      "11",
    )

    change("파트 01 이름", "Server")
    change("기수", "12")
    await save()

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "최신 기수 정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.",
    )
    // 재조회 실패 중에도 폼이 언마운트되지 않아 입력한 파트가 남는다
    expect(partField()).toHaveValue("Server")

    fireEvent.click(screen.getByRole("button", { name: "다시 시도" }))

    await waitFor(() =>
      expect(screen.queryByRole("alert")).not.toBeInTheDocument(),
    )
    expect(screen.getByRole("heading", { name: "12기" })).toBeInTheDocument()
    expect(partField()).toHaveValue("Server")
  })

  it("새 파트를 저장한 뒤 상세 재조회가 실패하면 파트를 저장할 수 없고, 다시 시도로 풀린다", async () => {
    const withWeb = toDetail(ELEVENTH, {
      parts: [
        { partId: "1", name: "PM" },
        { partId: "2", name: "Web" },
      ],
    })
    vi.mocked(generationApi.detail)
      .mockResolvedValueOnce(toDetail(ELEVENTH))
      .mockRejectedValueOnce(serverError(500, "Internal Server Error"))
      .mockResolvedValueOnce(withWeb)
    vi.mocked(generationApi.update).mockResolvedValue(ELEVENTH)

    await renderAt(`${LIST_PATH}/11`, "HQ_LEAD")
    fireEvent.click(await screen.findByRole("button", { name: "추가하기" }))
    change("파트 02 이름", "Web")
    await save()

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "최신 기수 정보를 불러오지 못했어요.",
    )
    expect(generationApi.update).toHaveBeenLastCalledWith("11", "101", {
      parts: { renamed: [], added: ["Web"], deletedIds: [] },
    })
    // partId를 모르는 새 파트를 또 저장하지 못하게 막는다
    expect(screen.getByRole("textbox", { name: "파트 02 이름" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "추가하기" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "저장" })).toBeDisabled()

    fireEvent.click(screen.getByRole("button", { name: "다시 시도" }))

    await waitFor(() =>
      expect(screen.queryByRole("alert")).not.toBeInTheDocument(),
    )
    await waitFor(() =>
      expect(
        screen.getByRole("textbox", { name: "파트 02 이름" }),
      ).toBeEnabled(),
    )
    change("파트 02 이름", "Server")
    await save()
    await waitFor(() =>
      expect(generationApi.update).toHaveBeenLastCalledWith("11", "101", {
        parts: {
          renamed: [{ partId: "2", name: "Server" }],
          added: [],
          deletedIds: [],
        },
      }),
    )
  })

  it("그사이 파트를 지울 수 없게 돼 저장이 거절되면 서버 문구를 보여 주고 상세를 다시 조회해 폼을 서버 값으로 되돌린다", async () => {
    const message = "공식 리크루팅이 시작되어 파트를 삭제할 수 없어요."
    vi.mocked(generationApi.detail).mockResolvedValue(
      toDetail(ELEVENTH, {
        canDeleteParts: true,
        parts: [
          { partId: "1", name: "PM" },
          { partId: "2", name: "Design" },
        ],
      }),
    )
    vi.mocked(generationApi.update).mockRejectedValue(
      serverError(409, message, "RECRUITING-0602"),
    )

    await renderAt(`${LIST_PATH}/11`, "HQ_LEAD")
    fireEvent.click(await screen.findByRole("button", { name: "파트 02 삭제" }))
    expect(screen.queryByRole("textbox", { name: "파트 02 이름" })).toBeNull()
    expect(generationApi.detail).toHaveBeenCalledTimes(1)
    await save()

    expect(await toastText(message)).toBeVisible()
    await waitFor(() => expect(generationApi.detail).toHaveBeenCalledTimes(2))
    // 보낼 수 없게 된 삭제가 화면에 남지 않는다
    expect(
      await screen.findByRole("textbox", { name: "파트 02 이름" }),
    ).toHaveValue("Design")
  })

  it("저장이 거절된 뒤 상세 재조회도 실패하면 다시 시도로 최신 값을 받은 때에 폼을 되돌린다", async () => {
    const message = "선택한 활동 파트를 해당 기수에서 찾을 수 없어요."
    vi.mocked(generationApi.detail)
      .mockResolvedValueOnce(
        toDetail(ELEVENTH, {
          parts: [
            { partId: "1", name: "PM" },
            { partId: "2", name: "Design" },
          ],
        }),
      )
      .mockRejectedValueOnce(serverError(500))
      .mockResolvedValueOnce(toDetail(ELEVENTH))
    vi.mocked(generationApi.update).mockRejectedValue(
      serverError(404, message, "RECRUITING-0601"),
    )

    await renderAt(`${LIST_PATH}/11`, "HQ_LEAD")
    await screen.findByRole("textbox", { name: "파트 02 이름" })
    change("파트 02 이름", "디자인")
    await save()

    expect(await toastText(message)).toBeVisible()
    // 오래된 캐시로 되돌리지 않는다
    expect(
      await screen.findByRole("button", { name: "다시 시도" }),
    ).toBeVisible()
    expect(screen.getByRole("textbox", { name: "파트 02 이름" })).toHaveValue(
      "디자인",
    )

    fireEvent.click(screen.getByRole("button", { name: "다시 시도" }))

    // 다른 운영진이 지운 파트가 폼에 남지 않는다
    await waitFor(() =>
      expect(
        screen.queryByRole("textbox", { name: "파트 02 이름" }),
      ).toBeNull(),
    )
    expect(partField()).toHaveValue("PM")
  })

  it("이미 있는 기수 번호라 409로 거절되면 고친 값을 그대로 둔다", async () => {
    const message = "이미 존재하는 기수예요. 기존 기수를 확인해주세요."
    vi.mocked(generationApi.detail).mockResolvedValue(toDetail(ELEVENTH))
    vi.mocked(generationApi.update).mockRejectedValue(
      serverError(409, message, "ORGANIZATION-0028"),
    )

    await renderAt(`${LIST_PATH}/11`, "HQ_LEAD")
    fireEvent.change(await screen.findByRole("textbox", { name: "기수" }), {
      target: { value: "10" },
    })
    fireEvent.change(screen.getByRole("textbox", { name: "파트 01 이름" }), {
      target: { value: "기획" },
    })
    await save()

    expect(await toastText(message)).toBeVisible()
    expect(screen.getByRole("textbox", { name: "기수" })).toHaveValue("10")
    expect(screen.getByRole("textbox", { name: "파트 01 이름" })).toHaveValue(
      "기획",
    )
    expect(generationApi.detail).toHaveBeenCalledTimes(1)
  })

  it("삭제한 파트의 커리큘럼 캐시만 비운다", async () => {
    vi.mocked(generationApi.detail).mockResolvedValue(
      toDetail(ELEVENTH, {
        canDeleteParts: true,
        parts: [
          { partId: "1", name: "PM" },
          { partId: "2", name: "Design" },
        ],
      }),
    )
    vi.mocked(generationApi.update).mockResolvedValue(ELEVENTH)

    const router = await renderAt(`${LIST_PATH}/11`, "HQ_LEAD")
    const { queryClient } = router.options.context as {
      queryClient: QueryClient
    }
    // 직책 ID는 기수 화면과 달라도 기수 ID와 partId만 맞으면 지운다
    queryClient.setQueryData(curriculumKeys.part("11", "101", "2"), "design")
    queryClient.setQueryData(
      curriculumKeys.part("11", null, "2"),
      "design-null",
    )
    queryClient.setQueryData(curriculumKeys.part("11", "101", "1"), "pm")
    queryClient.setQueryData(
      curriculumKeys.part("12", "101", "2"),
      "other-gisu",
    )

    fireEvent.click(await screen.findByRole("button", { name: "파트 02 삭제" }))
    await save()

    await waitFor(() =>
      expect(
        queryClient.getQueryData(curriculumKeys.part("11", "101", "2")),
      ).toBeUndefined(),
    )
    expect(
      queryClient.getQueryData(curriculumKeys.part("11", null, "2")),
    ).toBeUndefined()
    expect(
      queryClient.getQueryData(curriculumKeys.part("11", "101", "1")),
    ).toBe("pm")
    expect(
      queryClient.getQueryData(curriculumKeys.part("12", "101", "2")),
    ).toBe("other-gisu")
  })

  it.each([
    [403, "이 기수를 조회할 권한이 없어요."],
    [404, "기수를 찾을 수 없어요."],
  ])(
    "기존 상세가 있어도 재조회가 %i로 실패하면 폼 대신 오류 화면을 보여 준다",
    async (status, message) => {
      const updated: Generation = { ...ELEVENTH, generation: "12" }
      vi.mocked(generationApi.detail)
        .mockResolvedValueOnce(toDetail(ELEVENTH))
        .mockRejectedValueOnce(serverError(status, message))
      vi.mocked(generationApi.update).mockResolvedValue(updated)

      await renderAt(`${LIST_PATH}/11`, "HQ_LEAD")
      fireEvent.change(await screen.findByRole("textbox", { name: "기수" }), {
        target: { value: "12" },
      })

      fireEvent.click(screen.getByRole("button", { name: "저장" }))
      fireEvent.click(await screen.findByRole("button", { name: "저장하기" }))

      expect(await screen.findByRole("alert")).toHaveTextContent(message)
      expect(
        screen.queryByRole("textbox", { name: "기수" }),
      ).not.toBeInTheDocument()
      expect(
        screen.getByRole("button", { name: "기수 목록으로 돌아가기" }),
      ).toBeInTheDocument()
    },
  )
})

describe("기수 관리 화면 삭제", () => {
  const TENTH: Generation = {
    id: "10",
    generation: "10",
    startDate: "2025-09-01",
    startTime: "00:00",
    endDate: "2026-02-28",
    endTime: "23:59",
    active: false,
  }

  it("삭제하기를 누르면 즉시 삭제 요청을 보내고 되돌리기 없는 토스트와 함께 목록으로 이동한다", async () => {
    vi.mocked(generationApi.remove).mockImplementation(async () => {
      vi.mocked(generationApi.list).mockResolvedValue([TENTH])
    })
    const router = await renderAt(`${LIST_PATH}/11`, "HQ_LEAD")

    fireEvent.click(await screen.findByRole("button", { name: "기수 삭제" }))
    fireEvent.click(await screen.findByRole("button", { name: "삭제하기" }))

    await waitFor(() =>
      expect(generationApi.remove).toHaveBeenCalledWith("11", "101"),
    )
    await waitFor(() => expect(router.state.location.pathname).toBe(LIST_PATH))
    const deletedToast = (await toastText("기수가 삭제되었어요.")).closest(
      ".umc-toast",
    ) as HTMLElement
    expect(deletedToast).toBeVisible()
    expect(within(deletedToast).queryByText("되돌리기")).not.toBeInTheDocument()
    // error 토스트는 aria-hidden으로 닫기 버튼의 접근성 이름이 비어 속성으로 확인한다
    expect(
      deletedToast.querySelector('button[aria-label="닫기"]'),
    ).toBeInTheDocument()
    expect(await screen.findByText("UMC 10기")).toBeInTheDocument()
    expect(screen.queryByText("UMC 11기")).not.toBeInTheDocument()
    // 삭제한 기수의 상세를 다시 조회해 404를 내지 않는다
    expect(generationApi.detail).toHaveBeenCalledTimes(1)
  })

  it("삭제 후 목록 재조회가 늦게 끝나도 목록 화면에 삭제한 기수 카드가 보이지 않는다", async () => {
    let resolveRefetch: (list: Generation[]) => void = () => {}
    vi.mocked(generationApi.remove).mockImplementation(async () => {
      vi.mocked(generationApi.list).mockImplementation(
        () =>
          new Promise((resolve) => {
            resolveRefetch = resolve
          }),
      )
    })

    const router = await renderAt(`${LIST_PATH}/11`, "HQ_LEAD")
    // 기존 목록 캐시([ELEVENTH])가 채워진 상태에서 삭제를 시작한다
    expect(
      await screen.findByRole("button", { name: "기수 삭제" }),
    ).toBeInTheDocument()
    expect(generationApi.list).toHaveBeenCalled()

    fireEvent.click(screen.getByRole("button", { name: "기수 삭제" }))
    fireEvent.click(await screen.findByRole("button", { name: "삭제하기" }))

    await waitFor(() => expect(router.state.location.pathname).toBe(LIST_PATH))
    // 재조회 응답 전에도 캐시에서 지워져 삭제한 기수 카드가 보이지 않아야 한다
    expect(screen.queryByText("UMC 11기")).not.toBeInTheDocument()

    await act(async () => resolveRefetch([TENTH]))
    expect(await screen.findByText("UMC 10기")).toBeInTheDocument()
    expect(screen.queryByText("UMC 11기")).not.toBeInTheDocument()
  })

  it("삭제 요청이 거절되면 서버 문구를 토스트로 알리고 기수 관리 화면에 머문다", async () => {
    const message = "연결된 모집 시즌이 있어 기수를 삭제할 수 없어요."
    vi.mocked(generationApi.remove).mockRejectedValue(serverError(409, message))
    const router = await renderAt(`${LIST_PATH}/11`, "HQ_LEAD")

    fireEvent.click(await screen.findByRole("button", { name: "기수 삭제" }))
    fireEvent.click(await screen.findByRole("button", { name: "삭제하기" }))

    expect(await toastText(message)).toBeVisible()
    expect(router.state.location.pathname).toBe(`${LIST_PATH}/11`)
    expect(screen.getByRole("textbox", { name: "기수" })).toHaveValue("11")
  })

  it("그사이 리크루팅이 시작돼 삭제가 409로 거절되면 상세를 다시 받아 삭제 버튼을 없앤다", async () => {
    const message = "리크루팅이 시작된 기수는 삭제할 수 없어요."
    vi.mocked(generationApi.remove).mockRejectedValue(
      serverError(409, message, "ORGANIZATION-0111"),
    )
    await renderAt(`${LIST_PATH}/11`, "HQ_LEAD")
    const deleteButton = await screen.findByRole("button", {
      name: "기수 삭제",
    })
    vi.mocked(generationApi.detail).mockResolvedValue(
      toDetail(ELEVENTH, { canDelete: false, canEditRecruitingStart: false }),
    )

    fireEvent.click(deleteButton)
    fireEvent.click(await screen.findByRole("button", { name: "삭제하기" }))

    expect(await toastText(message)).toBeInTheDocument()
    await waitFor(() =>
      expect(
        screen.queryByRole("button", { name: "기수 삭제" }),
      ).not.toBeInTheDocument(),
    )
  })
})
