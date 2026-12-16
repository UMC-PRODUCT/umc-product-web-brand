import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import { ToastProvider } from "@umc-product/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { curriculumApi } from "@/api/curriculum.api"
import { type ActivityPartCurriculumResponse } from "@/api/curriculum.types"

import { AUTO_SAVE_DELAY_MS } from "../-api/autoSaver"
import {
  CURRICULUM_DELETED_MESSAGE,
  CURRICULUM_INCOMPLETE_MESSAGE,
  CurriculumEditor,
} from "./CurriculumEditor"
import { CURRICULUM_TITLE_PLACEHOLDER } from "./CurriculumListCard"
import { PUBLISH_DIALOG_TITLE } from "./PublishDialog"

vi.mock("@/api/curriculum.api", () => ({
  curriculumApi: {
    replacePartCurriculum: vi.fn(),
    publishPartCurriculum: vi.fn(),
  },
}))

const INITIAL: ActivityPartCurriculumResponse = {
  partId: "31",
  partName: "Design",
  revision: "r0",
  updatedAt: "2026-07-03T17:48:00Z",
  canEdit: true,
  currentPublication: null,
  pendingPublication: null,
  curriculums: [
    {
      curriculumId: "c1",
      title: "주니어 커리큘럼",
      workbookCount: 1,
      missionCount: 1,
      workbooks: [
        {
          workbookId: "w1",
          title: "Hug, Fill, Fixed 개념 익히기",
          missions: [{ missionId: "m1", title: "Frame 개념 알기" }],
        },
      ],
    },
  ],
}

function savedResponse(
  request: Parameters<typeof curriculumApi.replacePartCurriculum>[3],
  revision: string,
): ActivityPartCurriculumResponse {
  return {
    ...INITIAL,
    revision,
    updatedAt: "2026-07-04T17:48:00Z",
    curriculums: request.curriculums.map((curriculum, index) => ({
      curriculumId: curriculum.curriculumId ?? `new-c${index}`,
      title: curriculum.title,
      workbookCount: curriculum.workbooks.length,
      missionCount: 0,
      workbooks: curriculum.workbooks.map((workbook, workbookIndex) => ({
        workbookId: workbook.workbookId ?? `new-w${workbookIndex}`,
        title: workbook.title,
        missions: workbook.missions.map((mission, missionIndex) => ({
          missionId: mission.missionId ?? `new-m${missionIndex}`,
          title: mission.title,
        })),
      })),
    })),
  }
}

function renderEditor(onConflict = vi.fn()) {
  const queryClient = new QueryClient()
  render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <CurriculumEditor
          challengerRoleId="157"
          gisuId="6"
          initial={INITIAL}
          onConflict={onConflict}
          partId="31"
          partLabel="Design"
        />
      </ToastProvider>
    </QueryClientProvider>,
  )
  return { onConflict }
}

async function waitForAutoSave() {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(AUTO_SAVE_DELAY_MS)
  })
}

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  vi.stubGlobal("matchMedia", (query: string) => ({
    media: query,
    matches: false,
    addEventListener: () => {},
    removeEventListener: () => {},
  }))
  vi.mocked(curriculumApi.replacePartCurriculum).mockImplementation(
    (_gisuId, _roleId, _partId, request) =>
      Promise.resolve(savedResponse(request, `${request.revision}+`)),
  )
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

describe("CurriculumEditor 목록", () => {
  it("커리큘럼 카드에 워크북과 미션 개수를 보여 준다", () => {
    renderEditor()

    const card = screen.getByRole("article")
    expect(within(card).getByText("주니어 커리큘럼")).toBeInTheDocument()
    expect(within(card).getByText("워크북 1개")).toBeInTheDocument()
    expect(within(card).getByText("미션 1개")).toBeInTheDocument()
  })

  it("추가하면 빈 카드를 만들고 잠시 뒤 새 항목을 id 없이 저장한다", async () => {
    renderEditor()

    fireEvent.click(screen.getByRole("button", { name: "커리큘럼 추가하기" }))

    expect(screen.getByText(CURRICULUM_TITLE_PLACEHOLDER)).toBeInTheDocument()
    expect(curriculumApi.replacePartCurriculum).not.toHaveBeenCalled()
    await waitForAutoSave()
    expect(curriculumApi.replacePartCurriculum).toHaveBeenCalledWith(
      "6",
      "157",
      "31",
      {
        revision: "r0",
        curriculums: [
          expect.objectContaining({ curriculumId: "c1" }),
          { curriculumId: null, title: "", workbooks: [] },
        ],
      },
    )
  })

  it("저장 뒤에는 받은 revision과 id로 다음 저장을 보낸다", async () => {
    renderEditor()

    fireEvent.click(screen.getByRole("button", { name: "커리큘럼 추가하기" }))
    await waitForAutoSave()
    fireEvent.click(screen.getByRole("button", { name: "커리큘럼 추가하기" }))
    await waitForAutoSave()

    const [, , , request] =
      vi.mocked(curriculumApi.replacePartCurriculum).mock.calls[1] ?? []
    expect(request?.revision).toBe("r0+")
    expect(request?.curriculums[1]?.curriculumId).toBe("new-c1")
    expect(request?.curriculums[2]?.curriculumId).toBeNull()
  })

  it("다른 운영진이 먼저 저장해 409가 오면 최신본을 다시 불러온다", async () => {
    vi.mocked(curriculumApi.replacePartCurriculum).mockRejectedValue({
      isAxiosError: true,
      response: {
        status: 409,
        data: {
          code: "CURRICULUM-0040",
          message: "커리큘럼이 변경됐어요. 다시 조회한 뒤 저장해주세요.",
        },
      },
    })
    const { onConflict } = renderEditor()

    fireEvent.click(screen.getByRole("button", { name: "커리큘럼 추가하기" }))
    await waitForAutoSave()

    expect(onConflict).toHaveBeenCalledTimes(1)
    expect(
      await screen.findAllByText(
        "커리큘럼이 변경됐어요. 다시 조회한 뒤 저장해주세요.",
      ),
    ).not.toHaveLength(0)
  })
})

describe("CurriculumEditor 게시", () => {
  it("이름이 빈 항목이 있으면 게시하지 않고 안내한다", async () => {
    renderEditor()

    fireEvent.click(screen.getByRole("button", { name: "커리큘럼 추가하기" }))
    fireEvent.click(screen.getByRole("button", { name: "게시하기" }))

    expect(
      await screen.findAllByText(CURRICULUM_INCOMPLETE_MESSAGE),
    ).not.toHaveLength(0)
    expect(screen.queryByText(PUBLISH_DIALOG_TITLE)).not.toBeInTheDocument()
  })

  it("저장을 기다리는 동안 빈 항목을 추가하면 저장 뒤 다시 막는다", async () => {
    let finishFirstSave = () => {}
    vi.mocked(curriculumApi.replacePartCurriculum).mockImplementationOnce(
      (_gisuId, _roleId, _partId, request) =>
        new Promise((resolve) => {
          finishFirstSave = () => resolve(savedResponse(request, "r1"))
        }),
    )
    renderEditor()
    fireEvent.click(
      screen.getByRole("button", { name: "주니어 커리큘럼 워크북 편집" }),
    )
    fireEvent.change(screen.getByDisplayValue("주니어 커리큘럼"), {
      target: { value: "주니어 커리큘럼 2" },
    })
    fireEvent.click(screen.getByRole("button", { name: "이전" }))

    fireEvent.click(screen.getByRole("button", { name: "게시하기" }))
    fireEvent.click(screen.getByRole("button", { name: "커리큘럼 추가하기" }))
    await act(async () => {
      finishFirstSave()
    })

    expect(
      await screen.findAllByText(CURRICULUM_INCOMPLETE_MESSAGE),
    ).not.toHaveLength(0)
    const [, , , lastRequest] =
      vi.mocked(curriculumApi.replacePartCurriculum).mock.calls.at(-1) ?? []
    expect(lastRequest?.curriculums.at(-1)).toEqual({
      curriculumId: null,
      title: "",
      workbooks: [],
    })
    expect(screen.queryByText(PUBLISH_DIALOG_TITLE)).not.toBeInTheDocument()
  })

  it("저장을 마친 뒤 게시 모달을 열고 확인하면 마지막 revision으로 게시한다", async () => {
    vi.mocked(curriculumApi.publishPartCurriculum).mockResolvedValue({
      revision: "r0",
      updatedAt: INITIAL.updatedAt ?? "",
      requestedAt: "2026-07-04T18:00:00Z",
      effectiveAt: "2026-07-04T15:00:00Z",
    })
    renderEditor()

    fireEvent.click(screen.getByRole("button", { name: "게시하기" }))
    const dialog = await screen.findByRole("alertdialog")
    expect(within(dialog).getByText("After")).toBeInTheDocument()
    fireEvent.click(within(dialog).getByRole("button", { name: "게시하기" }))

    await waitFor(() =>
      expect(curriculumApi.publishPartCurriculum).toHaveBeenCalledWith(
        "6",
        "157",
        "31",
        { revision: "r0" },
      ),
    )
  })
})

describe("CurriculumEditor 게시 충돌", () => {
  it("게시가 409로 거절되면 최신본을 다시 불러온다", async () => {
    vi.mocked(curriculumApi.publishPartCurriculum).mockRejectedValue({
      isAxiosError: true,
      response: {
        status: 409,
        data: {
          code: "CURRICULUM-0040",
          message: "커리큘럼이 변경됐어요. 다시 조회한 뒤 저장해주세요.",
        },
      },
    })
    const { onConflict } = renderEditor()

    fireEvent.click(screen.getByRole("button", { name: "게시하기" }))
    const dialog = await screen.findByRole("alertdialog")
    fireEvent.click(within(dialog).getByRole("button", { name: "게시하기" }))

    await waitFor(() => expect(onConflict).toHaveBeenCalledTimes(1))
    expect(
      await screen.findAllByText(
        "커리큘럼이 변경됐어요. 다시 조회한 뒤 저장해주세요.",
      ),
    ).not.toHaveLength(0)
  })
})

describe("CurriculumEditor 워크북 편집", () => {
  it("카드를 누르면 워크북 편집 화면을 열고 이전으로 돌아온다", () => {
    renderEditor()

    fireEvent.click(
      screen.getByRole("button", { name: "주니어 커리큘럼 워크북 편집" }),
    )

    expect(
      screen.getByRole("heading", { name: "Design 워크북 편집" }),
    ).toBeInTheDocument()
    expect(screen.getByText("WorkBook 0")).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "이전" }))
    expect(screen.getByRole("article")).toBeInTheDocument()
  })

  it("삭제하기를 확인하면 커리큘럼을 지우고 목록으로 돌아온다", async () => {
    renderEditor()

    fireEvent.click(
      screen.getByRole("button", { name: "주니어 커리큘럼 워크북 편집" }),
    )
    fireEvent.click(screen.getByRole("button", { name: "삭제하기" }))
    const dialog = await screen.findByRole("alertdialog")
    fireEvent.click(within(dialog).getByRole("button", { name: "삭제하기" }))

    expect(
      await screen.findAllByText(CURRICULUM_DELETED_MESSAGE),
    ).not.toHaveLength(0)
    expect(screen.queryByRole("article")).not.toBeInTheDocument()
    await waitForAutoSave()
    expect(curriculumApi.replacePartCurriculum).toHaveBeenCalledWith(
      "6",
      "157",
      "31",
      { revision: "r0", curriculums: [] },
    )
  })
})
