import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { api } from "./client"
import { isRetryableError } from "./errors"
import {
  getMyApplication,
  getMyApplications,
  getSubmittedAnswers,
  MyApplicationNotFoundError,
} from "./myApplication.api"

vi.mock("./client", () => ({ api: { get: vi.fn() } }))

const mockedGet = vi.mocked(api.get)

const respond = (result: unknown) =>
  mockedGet.mockResolvedValue({ data: { success: true, result } })

const notice = {
  noticeId: "7",
  title: "가천대 UMC 11기 정규 모집",
  schoolName: null,
  schoolLogoImageUrl: null,
  recruitableTracks: ["PLAN", "DESIGN"],
  documentStartAt: "2027-01-01T00:00:00Z",
  documentEndAt: "2027-01-10T14:59:00Z",
}

const card = (overrides: object = {}) => ({
  applicationId: "40",
  submittedAt: "2027-01-05T00:00:00Z",
  result: "PENDING",
  noticeStatus: "OPEN",
  notice,
  ...overrides,
})

beforeEach(() => {
  vi.stubEnv("VITE_API_MOCK", "false")
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.clearAllMocks()
})

describe("내 지원서 API", () => {
  it.each([
    ["PENDING", "pending"],
    ["DOCUMENT_PASSED", "document-passed"],
    ["ACCEPTED", "passed"],
    ["REJECTED", "failed"],
    // 서버에 새로 생긴 값
    ["WAITLISTED", "pending"],
  ])("결과 %s는 %s로 바꾼다", async (result, expected) => {
    respond({ applications: [card({ result })] })

    const [application] = await getMyApplications()

    expect(mockedGet).toHaveBeenCalledWith("/recruiting/applications")
    expect(application?.result).toBe(expected)
  })

  it("제출 시각이 없는 옛 지원서와 모집 상태를 그대로 담는다", async () => {
    respond({
      applications: [
        card(),
        card({ submittedAt: null, noticeStatus: "CLOSED" }),
      ],
    })

    const applications = await getMyApplications()

    expect(applications.map(({ noticeStatus }) => noticeStatus)).toEqual([
      "open",
      "closed",
    ])
    expect(applications[1]?.submittedAt).toBeNull()
    expect(applications[0]?.notice.parts).toEqual(["pm", "design"])
    expect(applications[0]?.interview).toBeNull()
  })

  it("지원한 공고 상세의 파트를 바꾸고, 화면에 없는 파트는 null로 둔다", async () => {
    respond(card({ appliedTrack: "WEB_PRODUCT_ENGINEER" }))
    expect((await getMyApplication("40")).part).toBe("web-pe")
    expect(mockedGet).toHaveBeenCalledWith("/recruiting/applications/40")

    respond(card({ appliedTrack: "INFRA_PLUS" }))
    expect((await getMyApplication("40")).part).toBeNull()
  })

  it("제출한 답변은 서버 응답을 그대로 돌려준다", async () => {
    const answers = { applicationId: "40", sections: [] }
    respond(answers)

    expect(await getSubmittedAnswers("40")).toEqual(answers)
    expect(mockedGet).toHaveBeenCalledWith(
      "/recruiting/applications/40/answers",
    )
  })

  it("없거나 남의 지원서면 MyApplicationNotFoundError를 던진다", async () => {
    mockedGet.mockRejectedValue(
      Object.assign(new Error("없음"), {
        isAxiosError: true,
        response: { status: 404, data: { code: "RECRUITING-0004" } },
      }),
    )

    for (const request of [getMyApplication, getSubmittedAnswers]) {
      const error = await request("41").catch((reason: unknown) => reason)
      expect(error).toBeInstanceOf(MyApplicationNotFoundError)
      expect(isRetryableError(error)).toBe(false)
    }
  })
})
