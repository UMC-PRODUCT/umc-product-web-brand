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

import {
  SchoolDeleteConflictError,
  SchoolNotFoundError,
} from "@/api/school.api"
import {
  type SchoolDetail,
  type SchoolInput,
  type SchoolSummary,
} from "@/api/school.types"
import { type RoleAssignment } from "@/pages/recruiting/-permission/roles"
import { routeTree } from "@/routeTree.gen"

import { chapterKeys } from "../../chapters/-api/chapters.queries"
import {
  type SchoolDetailResult,
  type SchoolListResult,
} from "../-api/useSchools"
import {
  SCHOOL_CREATED_MESSAGE,
  SCHOOL_DELETE_ASSIGNED_MESSAGE,
  SCHOOL_DELETE_FAILED_MESSAGE,
  SCHOOL_DELETED_MESSAGE,
  SCHOOL_UPDATED_MESSAGE,
} from "./SchoolInfoForm"

// 운영진 진입 가드는 SSO와 내 정보 API를 부른다. 테스트에서는 정한 역할로 통과시킨다
const viewerAssignments = vi.hoisted(() => ({
  current: [{ role: "HQ_LEAD" }] as RoleAssignment[],
}))
vi.mock("@/pages/recruiting/_admin/-guard/load-admin-access", () => ({
  loadAdminAccess: async () => ({
    status: "allowed",
    viewer: { assignments: viewerAssignments.current },
  }),
}))
// 헤더는 내 정보 API를 따로 불러서 이 테스트와 상관없는 요청이 나간다
vi.mock("@/components/recruiting/AdminHeader", () => ({
  AdminHeader: () => null,
}))

const schoolHooks = vi.hoisted(() => ({
  useSchoolList: vi.fn<(generationId: string) => SchoolListResult>(),
  useSchoolDetail:
    vi.fn<(generationId: string, schoolId: string) => SchoolDetailResult>(),
  create: vi.fn<(input: SchoolInput) => Promise<void>>(),
  update:
    vi.fn<
      (
        schoolId: string,
        input: SchoolInput,
        revision: string | null,
      ) => Promise<void>
    >(),
  remove: vi.fn<(schoolId: string, revision: string | null) => Promise<void>>(),
  reload: vi.fn<(schoolId: string) => Promise<void>>(),
}))

vi.mock("../-api/useSchools", () => ({
  useSchoolList: (generationId: string) =>
    schoolHooks.useSchoolList(generationId),
  useSchoolDetail: (generationId: string, schoolId: string) =>
    schoolHooks.useSchoolDetail(generationId, schoolId),
  useSchoolActions: () => ({
    create: schoolHooks.create,
    update: schoolHooks.update,
    remove: schoolHooks.remove,
    reload: schoolHooks.reload,
  }),
}))

const SCHOOLS_PATH = "/recruiting/settings/generations/11/schools"

const SAMPLE_DETAIL: SchoolDetail = {
  schoolId: "101",
  schoolName: "숙명여자대학교",
  shortName: "숙명여대",
  chapterId: "1",
  chapterName: "수달",
  memberCount: 72,
  logoUrl: "https://example.com/smwu.png",
  canEdit: true,
  instagramUrl: "https://instagram.com/umc_smwu",
  youtubeUrl: "",
  kakaoUrl: "",
  memo: "11기 참여 학교",
  revision: "rev-1",
}

const SAMPLE_LIST: SchoolSummary[] = [
  {
    schoolId: SAMPLE_DETAIL.schoolId,
    schoolName: SAMPLE_DETAIL.schoolName,
    chapterId: SAMPLE_DETAIL.chapterId,
    chapterName: SAMPLE_DETAIL.chapterName,
    memberCount: SAMPLE_DETAIL.memberCount,
    logoUrl: SAMPLE_DETAIL.logoUrl,
    canEdit: SAMPLE_DETAIL.canEdit,
  },
]

function setDetailResult(overrides: Partial<SchoolDetailResult> = {}) {
  schoolHooks.useSchoolDetail.mockReturnValue({
    data: SAMPLE_DETAIL,
    isPending: false,
    isError: false,
    error: null,
    ...overrides,
  })
}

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

function getBreadcrumbLabels() {
  const nav = screen.getByRole("navigation", { name: "브레드크럼" })
  return within(nav)
    .getAllByRole("listitem")
    .map((item) => item.textContent)
}

const toastMessage = (text: string) =>
  screen.findByText(text, { selector: ".umc-toast__message" })

// 라우터의 스크롤 복원이 jsdom에 없는 window.scrollTo를 부른다
beforeAll(() => {
  vi.spyOn(window, "scrollTo").mockImplementation(() => {})
})

beforeEach(() => {
  schoolHooks.useSchoolList.mockReturnValue({
    data: SAMPLE_LIST,
    isPending: false,
    isError: false,
  })
  setDetailResult()
  schoolHooks.create.mockResolvedValue(undefined)
  schoolHooks.update.mockResolvedValue(undefined)
  schoolHooks.remove.mockResolvedValue(undefined)
})

afterEach(() => {
  viewerAssignments.current = [{ role: "HQ_LEAD" }]
  vi.clearAllMocks()
})

describe("학교 등록 화면", () => {
  it("편집 권한이면 등록 폼과 브레드크럼을 보여 준다", async () => {
    const router = await renderAt(`${SCHOOLS_PATH}/new`, [{ role: "HQ_LEAD" }])

    expect(router.state.location.pathname).toBe(`${SCHOOLS_PATH}/new`)
    expect(
      await screen.findByRole("heading", { name: "학교 등록" }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText("공식 이름")).toBeInTheDocument()
    expect(getBreadcrumbLabels().slice(-2)).toEqual(["학교 관리", "학교 등록"])
  })

  it("등록을 저장하면 create 액션을 호출하고 완료 토스트와 함께 학교 목록으로 이동한다", async () => {
    const originalCreateObjectURL = Object.getOwnPropertyDescriptor(
      URL,
      "createObjectURL",
    )
    const originalRevokeObjectURL = Object.getOwnPropertyDescriptor(
      URL,
      "revokeObjectURL",
    )
    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      writable: true,
      value: vi.fn(() => "blob:new-school-logo"),
    })
    Object.defineProperty(URL, "revokeObjectURL", {
      configurable: true,
      writable: true,
      value: vi.fn(),
    })
    try {
      const router = await renderAt(`${SCHOOLS_PATH}/new`, [
        { role: "HQ_LEAD" },
      ])
      const logo = new File(["logo"], "logo.png", { type: "image/png" })

      fireEvent.change(await screen.findByLabelText("공식 이름"), {
        target: { value: "한국대학교" },
      })
      fireEvent.change(screen.getByLabelText("약칭"), {
        target: { value: "한국대" },
      })
      const fileInput =
        document.querySelector<HTMLInputElement>("input[type='file']")
      if (!fileInput) throw new Error("로고 파일 입력을 찾지 못했습니다")
      fireEvent.change(fileInput, { target: { files: [logo] } })
      fireEvent.click(screen.getByRole("button", { name: "저장" }))

      await waitFor(() =>
        expect(schoolHooks.create).toHaveBeenCalledWith(
          expect.objectContaining({
            schoolName: "한국대학교",
            shortName: "한국대",
            logoFile: logo,
          }),
        ),
      )
      expect(await toastMessage(SCHOOL_CREATED_MESSAGE)).toBeVisible()
      await waitFor(() =>
        expect(router.state.location.pathname).toBe(SCHOOLS_PATH),
      )
    } finally {
      if (originalCreateObjectURL) {
        Object.defineProperty(URL, "createObjectURL", originalCreateObjectURL)
      } else {
        Reflect.deleteProperty(URL, "createObjectURL")
      }
      if (originalRevokeObjectURL) {
        Object.defineProperty(URL, "revokeObjectURL", originalRevokeObjectURL)
      } else {
        Reflect.deleteProperty(URL, "revokeObjectURL")
      }
    }
  })

  it.each<[string, RoleAssignment[]]>([
    ["CHAPTER_ADMIN", [{ role: "CHAPTER_ADMIN", chapterId: "1" }]],
    ["SCHOOL_ADMIN", [{ role: "SCHOOL_ADMIN", schoolId: "101" }]],
  ])(
    "등록 권한이 없는 %s로 URL에 들어오면 학교 목록으로 돌려보낸다",
    async (_, assignments) => {
      const router = await renderAt(`${SCHOOLS_PATH}/new`, assignments)

      expect(router.state.location.pathname).toBe(SCHOOLS_PATH)
      expect(
        await screen.findByRole("heading", { name: "학교 관리" }),
      ).toBeInTheDocument()
      expect(
        screen.queryByRole("heading", { name: "학교 등록" }),
      ).not.toBeInTheDocument()
    },
  )
})

describe("학교 상세 화면", () => {
  it.each<[string, RoleAssignment[]]>([
    ["HQ_LEAD", [{ role: "HQ_LEAD" }]],
    ["HQ_ADMIN", [{ role: "HQ_ADMIN" }]],
  ])(
    "%s이고 상세 응답 canEdit이 true면 학교 등록 폼과 학교 삭제 버튼을 본다",
    async (_, assignments) => {
      await renderAt(`${SCHOOLS_PATH}/101`, assignments)

      expect(
        await screen.findByRole("heading", { name: "학교 등록" }),
      ).toBeInTheDocument()
      expect(await screen.findByLabelText("공식 이름")).toHaveValue(
        "숙명여자대학교",
      )
      expect(
        screen.getByRole("button", { name: "학교 삭제" }),
      ).toBeInTheDocument()
      expect(getBreadcrumbLabels().slice(-2)).toEqual([
        "학교 관리",
        "학교 등록",
      ])
    },
  )

  it.each<[string, RoleAssignment[]]>([
    [
      "본인 학교 CHAPTER_ADMIN",
      [{ role: "CHAPTER_ADMIN", chapterId: "1", schoolId: "101" }],
    ],
    ["본인 학교 SCHOOL_ADMIN", [{ role: "SCHOOL_ADMIN", schoolId: "101" }]],
  ])(
    "%s이고 상세 응답 canEdit이 true면 학교 수정 폼은 볼 수 있지만 학교 삭제 버튼은 보지 못한다",
    async (_, assignments) => {
      await renderAt(`${SCHOOLS_PATH}/101`, assignments)

      expect(
        await screen.findByRole("heading", { name: "학교 등록" }),
      ).toBeInTheDocument()
      expect(await screen.findByLabelText("공식 이름")).toHaveValue(
        "숙명여자대학교",
      )
      expect(
        screen.queryByRole("button", { name: "학교 삭제" }),
      ).not.toBeInTheDocument()
    },
  )

  it("상세 응답 canEdit이 false면 학교 정보 읽기 전용과 확인 버튼을 보여 주고, 확인을 누르면 목록으로 이동한다", async () => {
    setDetailResult({
      data: { ...SAMPLE_DETAIL, canEdit: false },
    })
    const router = await renderAt(`${SCHOOLS_PATH}/101`, [{ role: "HQ_LEAD" }])

    expect(
      await screen.findByRole("heading", { name: "학교 정보" }),
    ).toBeInTheDocument()
    expect(await screen.findByText("숙명여자대학교")).toBeInTheDocument()
    expect(screen.queryByLabelText("공식 이름")).not.toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "학교 삭제" }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "초기화" }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "저장" }),
    ).not.toBeInTheDocument()
    expect(getBreadcrumbLabels().slice(-2)).toEqual(["학교 관리", "학교 정보"])

    fireEvent.click(screen.getByRole("button", { name: "확인" }))
    await waitFor(() => {
      expect(router.state.location.pathname).toBe(SCHOOLS_PATH)
    })
  })

  it("수정을 저장하면 update 액션을 호출하고 완료 토스트와 함께 목록으로 이동한다", async () => {
    const router = await renderAt(`${SCHOOLS_PATH}/101`, [{ role: "HQ_LEAD" }])

    fireEvent.change(await screen.findByLabelText("약칭"), {
      target: { value: "숙대" },
    })
    fireEvent.click(screen.getByRole("button", { name: "저장" }))

    await waitFor(() =>
      expect(schoolHooks.update).toHaveBeenCalledWith(
        "101",
        expect.objectContaining({
          schoolName: "숙명여자대학교",
          shortName: "숙대",
          logoFile: null,
        }),
        "rev-1",
      ),
    )
    expect(await toastMessage(SCHOOL_UPDATED_MESSAGE)).toBeVisible()
    await waitFor(() =>
      expect(router.state.location.pathname).toBe(SCHOOLS_PATH),
    )
  })

  it("삭제에 성공하면 되돌리기 없는 삭제 토스트와 함께 학교 목록으로 이동한다", async () => {
    const router = await renderAt(`${SCHOOLS_PATH}/101`, [{ role: "HQ_LEAD" }])

    fireEvent.click(await screen.findByRole("button", { name: "학교 삭제" }))
    fireEvent.click(await screen.findByRole("button", { name: "삭제하기" }))

    await waitFor(() =>
      expect(schoolHooks.remove).toHaveBeenCalledWith("101", "rev-1"),
    )
    await waitFor(() =>
      expect(router.state.location.pathname).toBe(SCHOOLS_PATH),
    )
    const deletedToast = (await toastMessage(SCHOOL_DELETED_MESSAGE)).closest(
      ".umc-toast",
    ) as HTMLElement
    expect(deletedToast).toBeVisible()
    expect(deletedToast).toHaveAttribute("data-color", "error")
    expect(within(deletedToast).queryByText("되돌리기")).not.toBeInTheDocument()
    expect(
      deletedToast.querySelector('button[aria-label="닫기"]'),
    ).toBeInTheDocument()
  })

  it("지부에 배정된 학교 삭제가 충돌하면 지부 배정 해제 안내 토스트를 띄우고 상세 화면에 머문다", async () => {
    schoolHooks.remove.mockRejectedValue(
      new SchoolDeleteConflictError("서버 충돌 문구"),
    )
    const router = await renderAt(`${SCHOOLS_PATH}/101`, [{ role: "HQ_LEAD" }])

    fireEvent.click(await screen.findByRole("button", { name: "학교 삭제" }))
    fireEvent.click(await screen.findByRole("button", { name: "삭제하기" }))

    const message = await toastMessage(SCHOOL_DELETE_ASSIGNED_MESSAGE)
    expect(message).toBeVisible()
    expect(message.closest(".umc-toast")).toHaveAttribute("data-color", "error")
    expect(router.state.location.pathname).toBe(`${SCHOOLS_PATH}/101`)
  })

  it("지부 미배정 학교 삭제가 충돌하면 서버 오류 문구를 토스트로 띄우고 상세 화면에 머문다", async () => {
    const serverMessage = "연결된 모집 시즌이 있어 삭제할 수 없어요."
    setDetailResult({
      data: { ...SAMPLE_DETAIL, chapterId: null, chapterName: null },
    })
    schoolHooks.remove.mockRejectedValue(
      new SchoolDeleteConflictError(serverMessage),
    )
    const router = await renderAt(`${SCHOOLS_PATH}/101`, [{ role: "HQ_LEAD" }])

    fireEvent.click(await screen.findByRole("button", { name: "학교 삭제" }))
    fireEvent.click(await screen.findByRole("button", { name: "삭제하기" }))

    const message = await toastMessage(serverMessage)
    expect(message).toBeVisible()
    expect(message.closest(".umc-toast")).toHaveAttribute("data-color", "error")
    expect(router.state.location.pathname).toBe(`${SCHOOLS_PATH}/101`)
  })

  it("삭제가 일반 오류로 실패하면 기본 실패 토스트를 띄우고 상세 화면에 머문다", async () => {
    schoolHooks.remove.mockRejectedValue(new Error("network error"))
    const router = await renderAt(`${SCHOOLS_PATH}/101`, [{ role: "HQ_LEAD" }])

    fireEvent.click(await screen.findByRole("button", { name: "학교 삭제" }))
    fireEvent.click(await screen.findByRole("button", { name: "삭제하기" }))

    const message = await toastMessage(SCHOOL_DELETE_FAILED_MESSAGE)
    expect(message).toBeVisible()
    expect(message.closest(".umc-toast")).toHaveAttribute("data-color", "error")
    expect(router.state.location.pathname).toBe(`${SCHOOLS_PATH}/101`)
  })

  it("상세 데이터가 이미 있으면 재조회가 실패해도 오류 화면 대신 폼을 유지한다", async () => {
    setDetailResult({
      data: SAMPLE_DETAIL,
      isPending: false,
      isError: true,
      error: new Error("refetch failed"),
    })
    await renderAt(`${SCHOOLS_PATH}/101`, [{ role: "HQ_LEAD" }])

    expect(await screen.findByLabelText("공식 이름")).toHaveValue(
      "숙명여자대학교",
    )
    expect(screen.queryByRole("alert")).not.toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "학교 목록으로 돌아가기" }),
    ).not.toBeInTheDocument()
  })

  it("상세 데이터가 있어도 재조회에서 학교를 찾지 못하면 폼 대신 미발견 안내를 보여 준다", async () => {
    setDetailResult({
      data: SAMPLE_DETAIL,
      isPending: false,
      isError: true,
      error: new SchoolNotFoundError("학교를 찾을 수 없어요."),
    })
    await renderAt(`${SCHOOLS_PATH}/101`, [{ role: "HQ_LEAD" }])

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "학교를 찾을 수 없어요.",
    )
    expect(screen.queryByLabelText("공식 이름")).not.toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "학교 목록으로 돌아가기" }),
    ).toBeInTheDocument()
  })

  it("없는 학교 ID로 들어오면 미발견 안내와 목록 이동 버튼을 보여 준다", async () => {
    setDetailResult({
      data: undefined,
      isError: true,
      error: new SchoolNotFoundError("학교를 찾을 수 없어요."),
    })
    const router = await renderAt(`${SCHOOLS_PATH}/9999`, [{ role: "HQ_LEAD" }])

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "학교를 찾을 수 없어요.",
    )
    fireEvent.click(
      screen.getByRole("button", { name: "학교 목록으로 돌아가기" }),
    )
    await waitFor(() => {
      expect(router.state.location.pathname).toBe(SCHOOLS_PATH)
    })
  })
})

describe("학교 변경 뒤 지부 배정 캐시", () => {
  // 지부 관리 화면은 지부 배정 응답의 학교 목록을 쓰므로, 학교가 바뀌면 다시 받아야 한다
  function seedChapterAssignments(router: { options: unknown }) {
    const { queryClient } = (
      router.options as { context: { queryClient: QueryClient } }
    ).context
    queryClient.setQueryData(chapterKeys.list("11"), {
      revision: "rev-1",
      chapters: [],
      schools: [],
    })
    return () =>
      queryClient.getQueryState(chapterKeys.list("11"))?.isInvalidated
  }

  it("학교를 수정하면 해당 기수의 지부 배정 캐시를 무효화한다", async () => {
    const router = await renderAt(`${SCHOOLS_PATH}/101`, [{ role: "HQ_LEAD" }])
    const isInvalidated = seedChapterAssignments(router)

    fireEvent.change(await screen.findByLabelText("약칭"), {
      target: { value: "숙대" },
    })
    fireEvent.click(screen.getByRole("button", { name: "저장" }))

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(SCHOOLS_PATH),
    )
    expect(isInvalidated()).toBe(true)
  })

  it("학교를 삭제하면 해당 기수의 지부 배정 캐시를 무효화한다", async () => {
    const router = await renderAt(`${SCHOOLS_PATH}/101`, [{ role: "HQ_LEAD" }])
    const isInvalidated = seedChapterAssignments(router)

    fireEvent.click(await screen.findByRole("button", { name: "학교 삭제" }))
    fireEvent.click(await screen.findByRole("button", { name: "삭제하기" }))

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(SCHOOLS_PATH),
    )
    expect(isInvalidated()).toBe(true)
  })

  it("학교를 등록하면 해당 기수의 지부 배정 캐시를 무효화한다", async () => {
    const originalCreateObjectURL = Object.getOwnPropertyDescriptor(
      URL,
      "createObjectURL",
    )
    const originalRevokeObjectURL = Object.getOwnPropertyDescriptor(
      URL,
      "revokeObjectURL",
    )
    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      writable: true,
      value: vi.fn(() => "blob:new-school-logo"),
    })
    Object.defineProperty(URL, "revokeObjectURL", {
      configurable: true,
      writable: true,
      value: vi.fn(),
    })
    try {
      const router = await renderAt(`${SCHOOLS_PATH}/new`, [
        { role: "HQ_LEAD" },
      ])
      const isInvalidated = seedChapterAssignments(router)

      fireEvent.change(await screen.findByLabelText("공식 이름"), {
        target: { value: "한국대학교" },
      })
      fireEvent.change(screen.getByLabelText("약칭"), {
        target: { value: "한국대" },
      })
      const fileInput =
        document.querySelector<HTMLInputElement>("input[type='file']")
      if (!fileInput) throw new Error("로고 파일 입력을 찾지 못했습니다")
      fireEvent.change(fileInput, {
        target: {
          files: [new File(["logo"], "logo.png", { type: "image/png" })],
        },
      })
      fireEvent.click(screen.getByRole("button", { name: "저장" }))

      await waitFor(() =>
        expect(router.state.location.pathname).toBe(SCHOOLS_PATH),
      )
      expect(isInvalidated()).toBe(true)
    } finally {
      if (originalCreateObjectURL) {
        Object.defineProperty(URL, "createObjectURL", originalCreateObjectURL)
      } else {
        Reflect.deleteProperty(URL, "createObjectURL")
      }
      if (originalRevokeObjectURL) {
        Object.defineProperty(URL, "revokeObjectURL", originalRevokeObjectURL)
      } else {
        Reflect.deleteProperty(URL, "revokeObjectURL")
      }
    }
  })
})

describe("학교 목록 이동 연결", () => {
  it("학교 등록 버튼을 누르면 검색 쿼리 없이 등록 화면으로 이동한다", async () => {
    const router = await renderAt(`${SCHOOLS_PATH}?q=숙명`, [
      { role: "HQ_LEAD" },
    ])

    fireEvent.click(await screen.findByRole("button", { name: "학교 등록" }))
    await waitFor(() => {
      expect(router.state.location.pathname).toBe(`${SCHOOLS_PATH}/new`)
    })
    expect(router.state.location.searchStr).toBe("")
  })

  it("학교 카드를 누르면 검색 쿼리 없이 해당 학교 상세로 이동한다", async () => {
    const router = await renderAt(`${SCHOOLS_PATH}?q=숙명`, [
      { role: "HQ_LEAD" },
    ])

    fireEvent.click(await screen.findByRole("link", { name: /숙명여자대학교/ }))
    await waitFor(() => {
      expect(router.state.location.pathname).toBe(`${SCHOOLS_PATH}/101`)
    })
    expect(router.state.location.searchStr).toBe("")
  })
})
