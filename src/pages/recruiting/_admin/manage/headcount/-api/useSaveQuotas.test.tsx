import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { act, renderHook, waitFor } from "@testing-library/react"
import { type ReactNode } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { quotaApi } from "@/api/quota.api"

import {
  type ChapterQuota,
  type QuotaSnapshot,
  type SchoolQuotaRow,
} from "../-components/headcountTypes"
import { useSaveQuotas } from "./useSaveQuotas"

vi.mock("@/api/quota.api", () => ({
  quotaApi: { getQuotas: vi.fn(), saveQuotas: vi.fn() },
}))

const HA: SchoolQuotaRow = {
  schoolId: "101",
  schoolName: "하국대",
  hasApplicants: true,
  applicantCountByPart: null,
  quotaByPart: { plan: 0, design: 0, webPe: 0, mobilePe: 0 },
}

const OTTER: ChapterQuota = {
  chapterId: "42",
  chapterName: "수달",
  status: "manual",
  updatedAt: new Date(2026, 11, 1),
  parts: [{ partId: "plan", label: "PM", applicantCount: 10 }],
  rows: [HA],
}

const BASE: QuotaSnapshot = { chapters: [OTTER], revision: "rev-1" }

const EDITED_CHAPTERS: readonly ChapterQuota[] = [
  {
    ...OTTER,
    rows: [
      { ...HA, quotaByPart: { plan: 1, design: 1, webPe: 2, mobilePe: 3 } },
    ],
  },
]

const DRAFT = { chapters: EDITED_CHAPTERS, base: BASE }

function renderSaveQuotas({
  onSaved = vi.fn(),
  onFailed = vi.fn(),
}: {
  onSaved?: (savedChapters: readonly ChapterQuota[]) => void
  onFailed?: (error: unknown) => void
} = {}) {
  const queryClient = new QueryClient()
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  const view = renderHook(() => useSaveQuotas("7", { onSaved, onFailed }), {
    wrapper,
  })
  return { ...view, queryClient }
}

describe("useSaveQuotas", () => {
  afterEach(() => {
    vi.clearAllMocks()
  })

  it("저장에 성공하면 보낸 표로 저장 처리를 먼저 하고 그 기수의 TO를 다시 조회한다", async () => {
    vi.mocked(quotaApi.saveQuotas).mockResolvedValue()
    const calls: string[] = []
    const onSaved = vi.fn(() => {
      calls.push("saved")
    })
    const { result, queryClient } = renderSaveQuotas({ onSaved })
    const invalidate = vi
      .spyOn(queryClient, "invalidateQueries")
      .mockImplementation(async () => {
        calls.push("refetch")
      })

    await act(() => result.current.mutateAsync(DRAFT))

    expect(quotaApi.saveQuotas).toHaveBeenCalledWith("7", {
      revision: "rev-1",
      schools: [{ schoolId: 101, plan: 1, design: 1, webPe: 2, mobilePe: 3 }],
    })
    expect(onSaved).toHaveBeenCalledWith(EDITED_CHAPTERS)
    expect(calls).toEqual(["saved", "refetch"])
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["headcount", "7"] })
  })

  it("다시 조회가 끝날 때까지 저장 중으로 남는다", async () => {
    vi.mocked(quotaApi.saveQuotas).mockResolvedValue()
    const { result, queryClient } = renderSaveQuotas()
    let finishRefetch = () => {}
    vi.spyOn(queryClient, "invalidateQueries").mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          finishRefetch = resolve
        }),
    )

    act(() => result.current.mutate(DRAFT))
    await waitFor(() =>
      expect(queryClient.invalidateQueries).toHaveBeenCalled(),
    )
    expect(result.current.isPending).toBe(true)

    act(() => finishRefetch())
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
  })

  it("저장에 실패하면 실패를 알리고 저장 처리도 다시 조회도 하지 않는다", async () => {
    const conflict = new Error("conflict")
    vi.mocked(quotaApi.saveQuotas).mockRejectedValue(conflict)
    const onSaved = vi.fn()
    const onFailed = vi.fn()
    const { result, queryClient } = renderSaveQuotas({ onSaved, onFailed })
    const invalidate = vi.spyOn(queryClient, "invalidateQueries")

    await act(async () => {
      await result.current.mutateAsync(DRAFT).catch(() => undefined)
    })

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(onFailed).toHaveBeenCalledWith(conflict)
    expect(onSaved).not.toHaveBeenCalled()
    expect(invalidate).not.toHaveBeenCalled()
  })

  it("저장 요청 중에 화면을 떠나도 실패를 알린다", async () => {
    let failSave: (error: Error) => void = () => {}
    vi.mocked(quotaApi.saveQuotas).mockImplementation(
      () =>
        new Promise<void>((_, reject) => {
          failSave = reject
        }),
    )
    const onFailed = vi.fn()
    const { result, unmount, queryClient } = renderSaveQuotas({ onFailed })

    act(() => result.current.mutate(DRAFT))
    await waitFor(() => expect(quotaApi.saveQuotas).toHaveBeenCalled())
    unmount()
    const conflict = new Error("conflict")
    failSave(conflict)

    await waitFor(() => expect(queryClient.isMutating()).toBe(0))
    expect(onFailed).toHaveBeenCalledWith(conflict)
  })
})
