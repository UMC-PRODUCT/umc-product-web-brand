import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import {
  getApplicationForm,
  NoticeClosedError,
  SubmitApplicationError,
  submitApplication,
  submitApplicationPreview,
} from "./application.api"
import { type SubmitApplicationRequest } from "./application.types"
import { api } from "./client"
import { isRetryableError } from "./errors"
import { NoticeNotFoundError } from "./notice.api"

vi.mock("./client", () => ({ api: { get: vi.fn(), post: vi.fn() } }))

const mockedGet = vi.mocked(api.get)
const mockedPost = vi.mocked(api.post)

const serverError = (status: number, code: string, message = "서버 문장") =>
  Object.assign(new Error(message), {
    isAxiosError: true,
    response: { status, data: { success: false, code, message } },
  })

const request: SubmitApplicationRequest = {
  noticeId: "7",
  firstChoice: "DESIGN",
  answers: [{ questionId: "101", textValue: "답" }],
  clientRequestedAt: "2027-01-05T00:00:00.000Z",
}

beforeEach(() => {
  vi.stubEnv("VITE_API_MOCK", "false")
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.useRealTimers()
  vi.clearAllMocks()
})

describe("getApplicationForm", () => {
  it("공고의 양식을 조회한다", async () => {
    const form = {
      noticeId: "7",
      sections: [],
      interviewSlots: [],
      serverTime: "2027-01-05T00:00:00.000Z",
    }
    mockedGet.mockResolvedValue({ data: { success: true, result: form } })

    expect(await getApplicationForm("7")).toEqual(form)
    expect(mockedGet).toHaveBeenCalledWith(
      "/recruiting/notices/7/application-form",
    )
  })

  it("마감된 공고와 없는 공고를 구분한다", async () => {
    mockedGet.mockRejectedValueOnce(serverError(409, "RECRUITING-0332"))
    const error = await getApplicationForm("7").catch(
      (reason: unknown) => reason,
    )
    expect(error).toBeInstanceOf(NoticeClosedError)
    expect(isRetryableError(error)).toBe(false)

    mockedGet.mockRejectedValueOnce(serverError(404, "RECRUITING-0002"))
    await expect(getApplicationForm("7")).rejects.toBeInstanceOf(
      NoticeNotFoundError,
    )
  })
})

describe("submitApplication", () => {
  it("요청을 그대로 보내고 제출한 지원서를 돌려준다", async () => {
    const result = {
      applicationId: "40",
      applicationState: "SUBMITTED",
      appliedTrack: "DESIGN",
    }
    mockedPost.mockResolvedValue({ data: { success: true, result } })

    expect(await submitApplication(request)).toEqual(result)
    expect(mockedPost).toHaveBeenCalledWith(
      "/recruiting/applications",
      request,
      { timeout: 30_000 },
    )
  })

  it.each([
    [409, "RECRUITING-0301", "already-applied"],
    [409, "RECRUITING-0302", "already-applied"],
    [409, "RECRUITING-0303", "already-applied"],
    [409, "RECRUITING-0332", "closed"],
    [409, "RECRUITING-0334", "processing"],
    [409, "RECRUITING-0322", "busy"],
    [400, "FORM-0010", "rejected"],
    [500, "COMMON-500", "rejected"],
    [504, "", "unknown"],
  ])(
    "%i %s이면 %s로 나누고 다시 보내지 않는다",
    async (status, code, failure) => {
      mockedPost.mockRejectedValue(serverError(status, code))

      const error = await submitApplication(request).catch(
        (reason: unknown) => reason,
      )

      expect(error).toBeInstanceOf(SubmitApplicationError)
      expect(error).toMatchObject({ failure, message: "서버 문장" })
      expect(mockedPost).toHaveBeenCalledTimes(1)
    },
  )

  it("응답을 받지 못하면 제출 여부를 알 수 없다고 알린다", async () => {
    mockedPost.mockRejectedValue(
      Object.assign(new Error("timeout"), { isAxiosError: true }),
    )

    await expect(submitApplication(request)).rejects.toMatchObject({
      failure: "unknown",
    })
    expect(mockedPost).toHaveBeenCalledTimes(1)
  })
})

describe("submitApplicationPreview", () => {
  it("서버로 보내지 않는다", async () => {
    vi.useFakeTimers()
    const submitted = submitApplicationPreview(request)
    await vi.runAllTimersAsync()

    expect((await submitted).appliedTrack).toBe("DESIGN")
    expect(mockedPost).not.toHaveBeenCalled()
  })
})
