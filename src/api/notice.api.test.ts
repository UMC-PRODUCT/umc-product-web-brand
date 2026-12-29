import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { api } from "./client"
import { isRetryableError } from "./errors"
import {
  getApplyStatus,
  getClosedNotices,
  getEligibility,
  getNotice,
  getOpenNotice,
  getPublicNotices,
  MemberSchoolMissingError,
  NoticeNotFoundError,
  toApplyStatus,
} from "./notice.api"
import {
  type IneligibleReason,
  type NoticeCardResponse,
  type NoticeDetailResponse,
} from "./notice.types"

vi.mock("./client", () => ({ api: { get: vi.fn() } }))

const mockedGet = vi.mocked(api.get)

const respond = (result: unknown) =>
  mockedGet.mockResolvedValue({ data: { success: true, result } })

const serverError = (status: number, code: string, message = "서버 문장") =>
  Object.assign(new Error(message), {
    isAxiosError: true,
    response: { status, data: { success: false, code, message } },
  })

const card: NoticeCardResponse = {
  noticeId: "7",
  title: "가천대 UMC 11기 정규 모집",
  schoolName: "가천대학교",
  schoolLogoImageUrl: null,
  recruitableTracks: ["PLAN", "MOBILE_PRODUCT_ENGINEER", "INFRA_PLUS"],
  documentStartAt: "2027-01-01T00:00:00Z",
  documentEndAt: "2027-01-10T14:59:00Z",
}

const detail: NoticeDetailResponse = {
  ...card,
  createdAt: "2026-12-30T00:00:00Z",
  announcement: "첫 줄\n둘째 줄",
  documentResultPublishedAt: "2027-01-12T05:00:00Z",
  interviewStartAt: null,
  interviewEndAt: null,
  finalResultPublishedAt: "2027-01-20T05:00:00Z",
}

afterEach(() => {
  vi.unstubAllEnvs()
  vi.clearAllMocks()
})

describe("모집 공고 API (서버 요청)", () => {
  beforeEach(() => {
    vi.stubEnv("VITE_API_MOCK", "false")
  })

  it("비로그인 목록은 토큰 없이 요청하고 문자열 숫자와 파트를 화면 값으로 바꾼다", async () => {
    respond({ generation: "11", notices: [card], page: "2", totalPages: "3" })

    const page = await getPublicNotices("closed", 2)

    expect(mockedGet).toHaveBeenCalledWith("/recruiting/notices/public", {
      params: { status: "CLOSED", page: 2 },
      skipAuth: true,
    })
    const { recruitableTracks: _tracks, ...common } = card
    expect(page).toEqual({
      generation: 11,
      // 화면에 없는 INFRA_PLUS는 뺀다
      notices: [{ ...common, parts: ["pm", "mobile-pe"] }],
      page: 2,
      totalPages: 3,
    })
  })

  it("기수 사이 공백기면 generation이 null이고 공고가 없다", async () => {
    respond({ generation: null, notices: [], page: "1", totalPages: "0" })

    expect(await getPublicNotices("open", 1)).toEqual({
      generation: null,
      notices: [],
      page: 1,
      totalPages: 0,
    })
  })

  it("진행 중인 공고의 본문을 그대로 두고, 없으면 null을 준다", async () => {
    respond({ generation: "11", notice: detail })
    const open = await getOpenNotice()
    expect(mockedGet).toHaveBeenCalledWith("/recruiting/notices/open")
    expect(open.generation).toBe(11)
    expect(open.notice?.announcement).toBe("첫 줄\n둘째 줄")
    expect(open.notice?.parts).toEqual(["pm", "mobile-pe"])

    respond({ generation: "11", notice: null })
    expect(await getOpenNotice()).toEqual({ generation: 11, notice: null })
  })

  it("마감된 공고 목록을 조회한다", async () => {
    respond({ generation: "11", notices: [card] })

    const { notices } = await getClosedNotices()

    expect(mockedGet).toHaveBeenCalledWith("/recruiting/notices/closed")
    expect(notices.map(({ noticeId }) => noticeId)).toEqual(["7"])
  })

  it("공고 본문을 조회하고 404면 NoticeNotFoundError를 던진다", async () => {
    respond(detail)
    expect((await getNotice("7")).noticeId).toBe("7")
    expect(mockedGet).toHaveBeenCalledWith("/recruiting/notices/7")

    mockedGet.mockRejectedValue(serverError(404, "RECRUITING-0002"))
    const error = await getNotice("8").catch((reason: unknown) => reason)
    expect(error).toBeInstanceOf(NoticeNotFoundError)
    expect(isRetryableError(error)).toBe(false)
  })

  it("학교가 없는 회원이면 서버 문장을 담은 MemberSchoolMissingError를 던진다", async () => {
    mockedGet.mockRejectedValue(serverError(400, "MEMBER-0009", "학교 없음"))

    for (const request of [
      getOpenNotice,
      getClosedNotices,
      () => getNotice("7"),
      () => getEligibility("7"),
    ]) {
      const error = await request().catch((reason: unknown) => reason)
      expect(error).toBeInstanceOf(MemberSchoolMissingError)
      expect(error).toHaveProperty("message", "학교 없음")
      expect(isRetryableError(error)).toBe(false)
    }
  })

  it("다른 오류는 그대로 던진다", async () => {
    const error = serverError(500, "COMMON-500")
    mockedGet.mockRejectedValue(error)

    await expect(getNotice("7")).rejects.toBe(error)
  })

  it("지원 가능 여부를 조회해 화면 상태로 바꾼다", async () => {
    respond({
      applicationState: "SUBMITTED",
      canApply: false,
      applicationId: "40",
      reasons: ["ALREADY_APPLIED"],
      serverTime: "2027-01-05T00:00:00.000Z",
    })

    expect((await getEligibility("7")).applicationId).toBe("40")
    expect(mockedGet).toHaveBeenCalledWith(
      "/recruiting/applications/eligibility",
      { params: { noticeId: "7" } },
    )
    expect(await getApplyStatus("7")).toBe("already-applied")
  })
})

describe("toApplyStatus", () => {
  it.each<[IneligibleReason[], string]>([
    [["ALREADY_APPLIED"], "already-applied"],
    [["ACTIVE_IN_GISU"], "already-applied"],
    [["ACTIVE_IN_OTHER_SCHOOL", "ACTIVE_IN_GISU"], "already-applied"],
    // 마감과 겹치면 이미 지원한 것을 먼저 알린다
    [["APPLICATION_CLOSED", "ACTIVE_IN_GISU"], "already-applied"],
    [["APPLICATION_CLOSED"], "closed"],
    [["NOT_MY_SCHOOL"], "closed"],
  ])("%j이면 %s다", (reasons, expected) => {
    expect(toApplyStatus({ canApply: false, reasons })).toBe(expected)
  })

  it("지원할 수 있으면 available이다", () => {
    expect(toApplyStatus({ canApply: true, reasons: [] })).toBe("available")
  })
})

describe("모집 공고 API (mock)", () => {
  beforeEach(() => {
    vi.stubEnv("VITE_API_MOCK", "true")
  })

  it("서버를 부르지 않고 6개씩 나눠 준다", async () => {
    const first = await getPublicNotices("open", 1)
    const last = await getPublicNotices("open", first.totalPages)

    expect(first.notices).toHaveLength(6)
    expect(last.notices.length).toBeLessThanOrEqual(6)
    expect(last.notices[0]?.noticeId).not.toBe(first.notices[0]?.noticeId)
    expect(mockedGet).not.toHaveBeenCalled()
  })

  it("범위를 넘는 페이지는 마지막 페이지로 맞춘다", async () => {
    const { page, totalPages } = await getPublicNotices("closed", 999)
    expect(page).toBe(totalPages)
  })

  it("없는 공고면 NoticeNotFoundError를 던진다", async () => {
    await expect(getNotice("unknown")).rejects.toBeInstanceOf(
      NoticeNotFoundError,
    )
  })
})
