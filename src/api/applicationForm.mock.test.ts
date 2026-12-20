import { describe, expect, it } from "vitest"

import { createMockApplicationForm } from "./applicationForm.mock"
import { type QuestionType } from "./applicationForm.types"

const ALL_QUESTION_TYPES: QuestionType[] = [
  "SHORT_TEXT",
  "LONG_TEXT",
  "RADIO",
  "CHECKBOX",
  "DROPDOWN",
  "SCHEDULE",
  "FILE",
  "PORTFOLIO",
]
const CHOICE_QUESTION_TYPES = new Set<QuestionType>([
  "RADIO",
  "CHECKBOX",
  "DROPDOWN",
])

const form = createMockApplicationForm("7")
const questions = form.sections.flatMap((section) => section.questions)

describe("createMockApplicationForm", () => {
  it("넘긴 공고 id로 양식을 만든다", () => {
    expect(form.noticeId).toBe("7")
  })

  it("문항 종류 8가지를 모두 담는다", () => {
    expect(new Set(questions.map(({ type }) => type))).toEqual(
      new Set(ALL_QUESTION_TYPES),
    )
  })

  it("선택지는 선택형 문항에만 있다", () => {
    for (const question of questions) {
      expect(question.options.length > 0).toBe(
        CHOICE_QUESTION_TYPES.has(question.type),
      )
    }
  })

  it("공통 섹션 하나와 기본 파트 4개의 파트 섹션을 섹션 순서대로 담는다", () => {
    expect(
      form.sections.map(({ type, track, orderNo }) => ({
        type,
        track,
        orderNo,
      })),
    ).toEqual([
      { type: "COMMON", track: null, orderNo: "0" },
      { type: "TRACK", track: "PLAN", orderNo: "1" },
      { type: "TRACK", track: "DESIGN", orderNo: "2" },
      { type: "TRACK", track: "WEB_PRODUCT_ENGINEER", orderNo: "3" },
      { type: "TRACK", track: "MOBILE_PRODUCT_ENGINEER", orderNo: "4" },
    ])
  })

  it("섹션 안의 문항과 문항 안의 선택지 순서는 0부터 이어진다", () => {
    for (const section of form.sections) {
      expect(section.questions.map(({ orderNo }) => orderNo)).toEqual(
        section.questions.map((_, index) => String(index)),
      )
    }
    for (const question of questions) {
      expect(question.options.map(({ orderNo }) => orderNo)).toEqual(
        question.options.map((_, index) => String(index)),
      )
    }
  })

  it("양식 안의 섹션, 문항, 선택지 id가 겹치지 않는다", () => {
    const ids = [
      ...form.sections.map(({ sectionId }) => `section:${sectionId}`),
      ...questions.map(({ questionId }) => `question:${questionId}`),
      ...questions.flatMap(({ options }) =>
        options.map(({ optionId }) => `option:${optionId}`),
      ),
    ]

    expect(new Set(ids).size).toBe(ids.length)
  })

  it("면접 가능 시간은 면접 날짜마다 한국 시간 09:00부터 19:30까지 30분 칸이다", () => {
    expect(form.interviewSlots).toHaveLength(44)
    expect(form.interviewSlots.slice(0, 2)).toEqual([
      "2026-09-05T00:00:00Z",
      "2026-09-05T00:30:00Z",
    ])
    expect(form.interviewSlots.at(21)).toBe("2026-09-05T10:30:00Z")
    expect(form.interviewSlots.at(22)).toBe("2026-09-06T00:00:00Z")
    expect(form.interviewSlots.at(-1)).toBe("2026-09-06T10:30:00Z")
  })

  it("서버 시각을 밀리초까지 담은 UTC ISO 문자열로 돌려준다", () => {
    const serverNow = new Date("2026-12-15T14:59:30.123Z")

    expect(createMockApplicationForm("7", serverNow).serverTime).toBe(
      "2026-12-15T14:59:30.123Z",
    )
  })
})
