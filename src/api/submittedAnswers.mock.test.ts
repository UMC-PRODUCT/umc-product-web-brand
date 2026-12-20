import { describe, expect, it } from "vitest"

import { convertSubmittedAnswers } from "@/pages/recruiting/_applicant/applications/-components/submittedAnswers"

import { getMockMyApplications } from "./myApplication.mock"
import { getMockSubmittedAnswers } from "./submittedAnswers.mock"

describe("getMockSubmittedAnswers", () => {
  it("mock 지원서마다 공고 값과 이어지고 시안과 같은 4단계로 나뉜다", () => {
    for (const application of getMockMyApplications()) {
      const response = getMockSubmittedAnswers(application.applicationId)

      expect(response?.noticeId).toBe(application.notice.noticeId)
      expect(response?.noticeTitle).toBe(application.notice.title)
      expect(response?.schoolLogoImageUrl).toBe(
        application.notice.schoolLogoImageUrl,
      )
      expect(response && convertSubmittedAnswers(response).steps).toHaveLength(
        4,
      )
    }
  })

  it("없는 지원서는 null이다", () => {
    expect(getMockSubmittedAnswers("unknown")).toBeNull()
  })

  it("공통 섹션과 지원한 파트 섹션만 담는다", () => {
    const response = getMockSubmittedAnswers("application-1")

    const tracks = response?.sections.flatMap((section) =>
      section.type === "TRACK" ? [section.track] : [],
    )
    expect(tracks).toEqual([response?.appliedTrack])
  })

  it("application-4는 지워진 선택지·지워진 파일·칸 밖 시각·비워 둔 선택 문항을 담는다", () => {
    const response = getMockSubmittedAnswers("application-4")
    const questions =
      response?.sections.flatMap((section) => section.questions) ?? []

    expect(
      questions.some((q) =>
        q.answer.selectedOptions.some((option) => option.optionId === null),
      ),
    ).toBe(true)
    expect(
      questions.some((q) => q.answer.files.some((file) => file.deleted)),
    ).toBe(true)
    const times = questions.flatMap((q) => q.answer.times)
    expect(times.some((time) => !response?.interviewSlots.includes(time))).toBe(
      true,
    )
    expect(
      questions.some(
        (q) =>
          !q.required &&
          q.answer.selectedOptions.length === 0 &&
          q.answer.text === null,
      ),
    ).toBe(true)
  })

  it("실제 개인정보처럼 보이는 값을 담지 않는다", () => {
    const response = getMockSubmittedAnswers("application-1")
    const texts = response?.sections
      .flatMap((section) => section.questions)
      .flatMap((q) => (q.answer.text ? [q.answer.text] : []))

    expect(texts).toContain("홍길동")
    expect(texts).toContain("010-0000-0000")
    expect(texts).toContain("example@example.com")
  })
})
