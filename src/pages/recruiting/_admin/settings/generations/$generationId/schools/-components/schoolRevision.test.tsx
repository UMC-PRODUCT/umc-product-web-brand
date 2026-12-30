import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  createMemoryHistory,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router"
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { ToastProvider } from "@umc-product/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { memberApi } from "@/api/member.api"
import { type MyInfo } from "@/api/member.types"
import {
  SchoolNotFoundError,
  SchoolRevisionConflictError,
  schoolApi,
} from "@/api/school.api"
import { type SchoolDetail } from "@/api/school.types"
import { routeTree } from "@/routeTree.gen"

import { schoolKeys } from "../-api/schools.queries"
import {
  getSchoolOverlapMessage,
  SCHOOL_DELETE_CONFLICT_MESSAGE,
  SCHOOL_SAVE_FAILED_MESSAGE,
  SCHOOL_UPDATE_CONFLICT_MESSAGE,
  SCHOOL_UPDATED_MESSAGE,
} from "./SchoolInfoForm"

// 충돌 → 재조회 → 폼 병합 → 다시 저장은 훅과 캐시, 폼이 함께 맞물려야 하므로 API 함수만 바꿔 화면 전체로 확인한다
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
vi.mock("@/api/school.api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/api/school.api")>()),
  schoolApi: {
    list: vi.fn(),
    detail: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  },
}))

const SCHOOLS_PATH = "/recruiting/settings/generations/11/schools"
const DETAIL_PATH = `${SCHOOLS_PATH}/101`

const ME: MyInfo = {
  id: "1",
  name: "운영진",
  nickname: null,
  schoolId: null,
  schoolName: null,
  profileImageLink: null,
  isSuperAdmin: true,
  currentGisuMemberInfo: null,
  challengerRoles: [],
}

const DETAIL: SchoolDetail = {
  schoolId: "101",
  schoolName: "숙명여자대학교",
  shortName: "숙명여대",
  chapterId: null,
  chapterName: null,
  memberCount: 72,
  logoUrl: "https://example.com/smwu.png",
  canEdit: true,
  instagramUrl: "",
  youtubeUrl: "",
  kakaoUrl: "",
  memo: "처음 메모",
  revision: "rev-1",
}

const conflict = () => new SchoolRevisionConflictError("변경됨")

async function renderDetail() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 30_000 } },
  })
  const router = createRouter({
    routeTree,
    context: { queryClient },
    history: createMemoryHistory({ initialEntries: [DETAIL_PATH] }),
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
  await screen.findByLabelText("약칭")
  return { router, queryClient }
}

const changeShortName = (value: string) =>
  fireEvent.change(screen.getByLabelText("약칭"), { target: { value } })
const save = () => fireEvent.click(screen.getByRole("button", { name: "저장" }))
const memo = () => screen.getByRole("textbox", { name: "메모 사항" })
const TOAST = { selector: ".umc-toast__message" }

beforeEach(() => {
  // 라우터의 스크롤 복원이 jsdom에 없는 window.scrollTo를 부른다
  vi.spyOn(window, "scrollTo").mockImplementation(() => {})
  vi.mocked(memberApi.getMe).mockResolvedValue(ME)
  vi.mocked(schoolApi.list).mockResolvedValue([])
  vi.mocked(schoolApi.detail).mockResolvedValue(DETAIL)
})

afterEach(() => {
  vi.resetAllMocks()
})

describe("학교 수정 충돌", () => {
  it("충돌하면 입력을 남기고 최신 값을 받아 안내하고, 다시 저장하면 새 revision을 보낸다", async () => {
    const { router } = await renderDetail()
    const latest = { ...DETAIL, memo: "다른 운영진 메모", revision: "rev-2" }
    vi.mocked(schoolApi.detail).mockResolvedValue(latest)
    vi.mocked(schoolApi.update).mockRejectedValueOnce(conflict())

    changeShortName("숙대")
    save()

    expect(
      await screen.findByText(SCHOOL_UPDATE_CONFLICT_MESSAGE, TOAST),
    ).toBeVisible()
    expect(schoolApi.update).toHaveBeenLastCalledWith(
      "11",
      null,
      "101",
      expect.objectContaining({ shortName: "숙대", memo: "처음 메모" }),
      "rev-1",
    )
    expect(router.state.location.pathname).toBe(DETAIL_PATH)
    expect(screen.getByLabelText("약칭")).toHaveValue("숙대")
    expect(memo()).toHaveValue("다른 운영진 메모")

    vi.mocked(schoolApi.update).mockResolvedValueOnce({
      ...latest,
      shortName: "숙대",
      revision: "rev-3",
    })
    save()

    expect(await screen.findByText(SCHOOL_UPDATED_MESSAGE, TOAST)).toBeVisible()
    expect(schoolApi.update).toHaveBeenLastCalledWith(
      "11",
      null,
      "101",
      expect.objectContaining({ shortName: "숙대", memo: "다른 운영진 메모" }),
      "rev-2",
    )
  })

  it("고친 칸도 바뀌었으면 일반 안내 대신 어느 칸인지 한 번만 알린다", async () => {
    await renderDetail()
    vi.mocked(schoolApi.detail).mockResolvedValue({
      ...DETAIL,
      shortName: "숙명",
      revision: "rev-2",
    })
    vi.mocked(schoolApi.update).mockRejectedValueOnce(conflict())

    changeShortName("숙대")
    save()

    expect(
      await screen.findByText(getSchoolOverlapMessage(["shortName"]), TOAST),
    ).toBeVisible()
    expect(
      screen.queryByText(SCHOOL_UPDATE_CONFLICT_MESSAGE, TOAST),
    ).not.toBeInTheDocument()
    expect(document.querySelectorAll(".umc-toast__message")).toHaveLength(1)
    expect(screen.getByLabelText("약칭")).toHaveValue("숙대")
  })

  it("저장하지 않아도 자동 재조회에서 고친 칸이 바뀌었으면 알린다", async () => {
    const { queryClient } = await renderDetail()
    changeShortName("숙대")
    vi.mocked(schoolApi.detail).mockResolvedValue({
      ...DETAIL,
      shortName: "숙명",
      revision: "rev-2",
    })

    await act(() => queryClient.invalidateQueries({ queryKey: schoolKeys.all }))

    expect(
      await screen.findByText(getSchoolOverlapMessage(["shortName"]), TOAST),
    ).toBeVisible()
  })

  it("충돌 뒤 재조회가 실패하면 저장 실패로 안내하고 입력을 남긴다", async () => {
    await renderDetail()
    vi.mocked(schoolApi.detail).mockRejectedValue(new Error("network"))
    vi.mocked(schoolApi.update).mockRejectedValueOnce(conflict())

    changeShortName("숙대")
    save()

    expect(
      await screen.findByText(SCHOOL_SAVE_FAILED_MESSAGE, TOAST),
    ).toBeVisible()
    expect(screen.getByLabelText("약칭")).toHaveValue("숙대")
  })

  it("충돌 뒤 재조회에서 학교가 없으면 미발견 안내로 바꾼다", async () => {
    await renderDetail()
    vi.mocked(schoolApi.detail).mockRejectedValue(
      new SchoolNotFoundError("없음"),
    )
    vi.mocked(schoolApi.update).mockRejectedValueOnce(conflict())

    changeShortName("숙대")
    save()

    expect(
      await screen.findByText("학교를 찾을 수 없어요.", { selector: "p" }),
    ).toBeInTheDocument()
    expect(screen.queryByLabelText("약칭")).not.toBeInTheDocument()
  })
})

describe("학교 수정 성공", () => {
  it("응답의 새 revision을 인원과 수정 권한을 유지한 채 상세 캐시에 넣고, 겹친 칸 안내는 띄우지 않는다", async () => {
    const { router, queryClient } = await renderDetail()
    const { memberCount: _count, canEdit: _canEdit, ...rest } = DETAIL
    vi.mocked(schoolApi.update).mockResolvedValueOnce({
      ...rest,
      // 서버가 값을 다르게 정리해 돌려줘도 내가 저장한 결과다
      shortName: "숙대(정리됨)",
      revision: "rev-2",
    })
    // 저장 뒤 재조회가 실패해도 다음에 열 때 새 revision을 쓴다
    vi.mocked(schoolApi.detail).mockRejectedValue(new Error("network"))

    changeShortName("숙대")
    save()

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(SCHOOLS_PATH),
    )
    expect(queryClient.getQueryData(schoolKeys.detail("11", "101"))).toEqual({
      ...DETAIL,
      shortName: "숙대(정리됨)",
      revision: "rev-2",
    })
    expect(
      screen.queryByText(getSchoolOverlapMessage(["shortName"]), TOAST),
    ).not.toBeInTheDocument()
  })
})

describe("학교 삭제 충돌", () => {
  it("최신 상세를 받아 안내하고 자동으로 다시 삭제하지 않으며, 다시 누르면 새 revision을 보낸다", async () => {
    const { router } = await renderDetail()
    vi.mocked(schoolApi.detail).mockResolvedValue({
      ...DETAIL,
      memo: "다른 운영진 메모",
      revision: "rev-2",
    })
    vi.mocked(schoolApi.remove).mockRejectedValueOnce(conflict())
    const confirmDelete = async () => {
      fireEvent.click(screen.getByRole("button", { name: "학교 삭제" }))
      fireEvent.click(await screen.findByRole("button", { name: "삭제하기" }))
    }

    await confirmDelete()

    expect(
      await screen.findByText(SCHOOL_DELETE_CONFLICT_MESSAGE, TOAST),
    ).toBeVisible()
    expect(schoolApi.remove).toHaveBeenCalledTimes(1)
    expect(schoolApi.remove).toHaveBeenCalledWith("11", null, "101", "rev-1")
    await waitFor(() => expect(memo()).toHaveValue("다른 운영진 메모"))
    expect(router.state.location.pathname).toBe(DETAIL_PATH)

    vi.mocked(schoolApi.remove).mockResolvedValueOnce(undefined)
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "학교 삭제" })).toBeEnabled(),
    )
    await confirmDelete()

    await waitFor(() =>
      expect(schoolApi.remove).toHaveBeenLastCalledWith(
        "11",
        null,
        "101",
        "rev-2",
      ),
    )
  })
})
