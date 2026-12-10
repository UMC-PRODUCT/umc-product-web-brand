import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { act, renderHook } from "@testing-library/react"
import { type ReactNode } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { quotaApi } from "@/api/quota.api"

import { useAutoAssignQuotas } from "./useAutoAssignQuotas"

vi.mock("@/api/quota.api", () => ({
  quotaApi: { getQuotas: vi.fn(), previewQuotas: vi.fn() },
}))

function renderAutoAssign() {
  const queryClient = new QueryClient()
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  return renderHook(() => useAutoAssignQuotas("7"), { wrapper })
}

describe("useAutoAssignQuotas", () => {
  afterEach(() => {
    vi.clearAllMocks()
  })

  it("지부 탭에서는 지부 id를 숫자로 보내고 결과를 표 형태로 돌려준다", async () => {
    vi.mocked(quotaApi.previewQuotas).mockResolvedValue({
      chapters: [
        {
          chapterId: "42",
          chapterName: "수달",
          schools: [
            {
              schoolId: "29",
              schoolName: "중앙대",
              plan: "1",
              design: "1",
              webPe: "5",
              mobilePe: "5",
            },
          ],
        },
      ],
    })
    const { result } = renderAutoAssign()

    const assigned = await act(() => result.current.mutateAsync("42"))

    expect(quotaApi.previewQuotas).toHaveBeenCalledWith("7", { chapterId: 42 })
    expect(assigned[0]?.quotaBySchoolId.get("29")).toEqual({
      plan: 1,
      design: 1,
      webPe: 5,
      mobilePe: 5,
    })
  })

  it("전체 탭에서는 지부 id를 null로 보낸다", async () => {
    vi.mocked(quotaApi.previewQuotas).mockResolvedValue({ chapters: [] })
    const { result } = renderAutoAssign()

    await act(() => result.current.mutateAsync(null))

    expect(quotaApi.previewQuotas).toHaveBeenCalledWith("7", {
      chapterId: null,
    })
  })
})
