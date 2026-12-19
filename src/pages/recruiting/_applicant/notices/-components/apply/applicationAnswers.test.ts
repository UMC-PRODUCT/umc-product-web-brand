import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import {
  type ApplicationAnswerDrafts,
  type ApplyFormQuestion,
  type ApplyFormSection,
  type ApplyQuestionType,
} from "@/api/application.types"

import {
  buildSubmitRequest,
  findMissingRequiredQuestions,
  isQuestionAnswered,
} from "./applicationAnswers"
import {
  buildApplicationSteps,
  FIRST_CHOICE_QUESTION_ID,
} from "./applicationSteps"

function question(
  id: string,
  type: ApplyQuestionType,
  required = true,
  orderNo = "0",
): ApplyFormQuestion {
  return {
    questionId: id,
    title: id,
    description: null,
    type,
    required,
    orderNo,
    options: [],
  }
}

const SECTIONS: ApplyFormSection[] = [
  {
    sectionId: "c1",
    type: "COMMON",
    track: null,
    title: "공통",
    description: null,
    orderNo: "0",
    questions: [
      question("name", "SHORT_TEXT", true, "0"),
      question("gender", "RADIO", false, "1"),
      question("interest", "CHECKBOX", false, "2"),
      question("area", "DROPDOWN", false, "3"),
    ],
  },
  {
    sectionId: "t-plan",
    type: "TRACK",
    track: "PLAN",
    title: "PM",
    description: null,
    orderNo: "1",
    questions: [question("pm-why", "LONG_TEXT", true)],
  },
  {
    sectionId: "t-design",
    type: "TRACK",
    track: "DESIGN",
    title: "Design",
    description: null,
    orderNo: "2",
    questions: [question("design-why", "LONG_TEXT", true)],
  },
  {
    sectionId: "c2",
    type: "COMMON",
    track: null,
    title: "활동",
    description: null,
    orderNo: "3",
    questions: [
      question("schedule", "SCHEDULE", true, "0"),
      question("portfolio", "PORTFOLIO", false, "1"),
      question("resume", "FILE", false, "2"),
    ],
  },
]

const FILE = { fileId: "f1", name: "a.pdf" }

describe("isQuestionAnswered", () => {
  it("공백만 있는 글은 답이 아니다", () => {
    expect(
      isQuestionAnswered(question("q", "SHORT_TEXT"), { text: "   " }),
    ).toBe(false)
    expect(
      isQuestionAnswered(question("q", "SHORT_TEXT"), { text: "답" }),
    ).toBe(true)
  })

  it("포트폴리오는 링크나 파일 중 하나면 답이다", () => {
    const portfolio = question("q", "PORTFOLIO")
    expect(isQuestionAnswered(portfolio, undefined)).toBe(false)
    expect(isQuestionAnswered(portfolio, { text: "https://a.b" })).toBe(true)
    expect(isQuestionAnswered(portfolio, { text: "github.com/umc" })).toBe(true)
    expect(isQuestionAnswered(portfolio, { files: [FILE] })).toBe(true)
  })

  it("포트폴리오에 링크로 읽히지 않는 글만 있으면 답이 아니다", () => {
    const portfolio = question("q", "PORTFOLIO")
    for (const text of ["포트폴리오", "1234", "resume.pdf", "javascript:x"]) {
      expect(isQuestionAnswered(portfolio, { text })).toBe(false)
    }
    // 파일이 있으면 글자와 상관없이 답이다
    expect(isQuestionAnswered(portfolio, { text: "1234", files: [FILE] })).toBe(
      true,
    )
  })

  it("선택, 일정, 파일은 한 개 이상 있어야 답이다", () => {
    expect(
      isQuestionAnswered(question("q", "CHECKBOX"), { optionIds: [] }),
    ).toBe(false)
    expect(isQuestionAnswered(question("q", "SCHEDULE"), { times: [] })).toBe(
      false,
    )
    expect(isQuestionAnswered(question("q", "FILE"), { files: [FILE] })).toBe(
      true,
    )
  })
})

describe("findMissingRequiredQuestions", () => {
  const plan = buildApplicationSteps(SECTIONS, "PLAN")

  it("고른 파트의 필수 문항만 화면 순서대로 돌려준다", () => {
    const missing = findMissingRequiredQuestions(plan, {}, "PLAN")

    expect(missing).toEqual([
      { stepIndex: 0, questionId: "name" },
      { stepIndex: 1, questionId: "pm-why" },
      { stepIndex: 2, questionId: "schedule" },
    ])
  })

  it("다른 파트의 필수 문항은 보지 않는다", () => {
    const missing = findMissingRequiredQuestions(
      buildApplicationSteps(SECTIONS, "DESIGN"),
      { name: { text: "이름" }, schedule: { times: ["t"] } },
      "DESIGN",
    )

    expect(missing).toEqual([{ stepIndex: 1, questionId: "design-why" }])
  })

  it("희망 파트를 고르지 않으면 희망 파트가 빠진다", () => {
    const noChoice = buildApplicationSteps(SECTIONS, null)
    const missing = findMissingRequiredQuestions(noChoice, {}, null)

    // 공통 문항 한 단계 앞에 파트 단계가 없어 희망 파트가 첫 단계의 첫 문항이다
    expect(missing[0]).toEqual({
      stepIndex: 0,
      questionId: FIRST_CHOICE_QUESTION_ID,
    })
    expect(missing).toContainEqual({ stepIndex: 0, questionId: "name" })
  })

  it("모두 답했으면 비어 있다", () => {
    const answers: ApplicationAnswerDrafts = {
      name: { text: "이름" },
      "pm-why": { text: "이유" },
      schedule: { times: ["2026-10-24T09:00:00+09:00"] },
    }

    expect(findMissingRequiredQuestions(plan, answers, "PLAN")).toEqual([])
  })
})

describe("buildSubmitRequest", () => {
  const answers: ApplicationAnswerDrafts = {
    name: { text: "이름" },
    gender: { optionIds: ["o1"] },
    interest: { optionIds: [] },
    area: { optionIds: ["o2", "o2"] },
    "pm-why": { text: "PM 이유" },
    // 파트를 바꾸기 전에 쓴 답은 화면에 남아 있지만 보내지 않는다
    "design-why": { text: "Design 이유" },
    schedule: {
      times: ["2026-10-25T09:00:00+09:00", "2026-10-24T09:30:00+09:00"],
    },
    portfolio: { text: "https://a.b", files: [FILE] },
    resume: { files: [] },
  }

  it("공통 문항과 고른 파트 문항의 답만 담는다", () => {
    const request = buildSubmitRequest("n1", "PLAN", SECTIONS, answers)

    expect(request.noticeId).toBe("n1")
    expect(request.firstChoice).toBe("PLAN")
    expect(request.answers.map((answer) => answer.questionId)).toEqual([
      "name",
      "gender",
      "area",
      "pm-why",
      "schedule",
      "portfolio",
    ])
  })

  it("빈 값과 빈 배열은 넣지 않고 선택지는 중복을 뺀다", () => {
    const request = buildSubmitRequest("n1", "PLAN", SECTIONS, answers)

    const byId = Object.fromEntries(
      request.answers.map((answer) => [answer.questionId, answer]),
    )
    expect(byId.interest).toBeUndefined()
    expect(byId.resume).toBeUndefined()
    expect(byId.area).toEqual({ questionId: "area", selectedOptionIds: ["o2"] })
    for (const answer of request.answers) {
      for (const list of [
        answer.selectedOptionIds,
        answer.fileIds,
        answer.times,
      ]) {
        expect(list ?? ["x"]).not.toEqual([])
      }
    }
  })

  it("면접 일정은 시간순이다", () => {
    const request = buildSubmitRequest("n1", "PLAN", SECTIONS, answers)

    expect(
      request.answers.find((answer) => answer.questionId === "schedule")?.times,
    ).toEqual(["2026-10-24T09:30:00+09:00", "2026-10-25T09:00:00+09:00"])
  })

  it("포트폴리오는 파일이 있으면 파일만 보낸다", () => {
    const request = buildSubmitRequest("n1", "PLAN", SECTIONS, answers)

    expect(
      request.answers.find((answer) => answer.questionId === "portfolio"),
    ).toEqual({ questionId: "portfolio", fileIds: ["f1"] })
  })

  it("포트폴리오는 링크만 있으면 textValue로 보낸다", () => {
    const request = buildSubmitRequest("n1", "PLAN", SECTIONS, {
      portfolio: { text: "https://a.b" },
    })

    expect(request.answers).toEqual([
      { questionId: "portfolio", textValue: "https://a.b" },
    ])
  })

  it("포트폴리오 링크는 scheme을 붙인 주소로 보낸다", () => {
    const request = buildSubmitRequest("n1", "PLAN", SECTIONS, {
      portfolio: { text: " github.com/umc " },
    })

    expect(request.answers).toEqual([
      { questionId: "portfolio", textValue: "https://github.com/umc" },
    ])
  })

  it("포트폴리오에 링크로 읽히지 않는 글만 있으면 보내지 않는다", () => {
    const request = buildSubmitRequest("n1", "PLAN", SECTIONS, {
      portfolio: { text: "포트폴리오" },
    })

    expect(request.answers).toEqual([])
  })

  it("다른 파트를 고르면 그 파트 문항을 담는다", () => {
    const request = buildSubmitRequest("n1", "DESIGN", SECTIONS, answers)

    expect(request.answers.map((answer) => answer.questionId)).toContain(
      "design-why",
    )
    expect(request.answers.map((answer) => answer.questionId)).not.toContain(
      "pm-why",
    )
  })
})

describe("날짜 문항", () => {
  // 오늘을 2026-12-19로 고정한다
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] })
    vi.setSystemTime(new Date(2026, 11, 19, 12, 0, 0))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  const date = (required = true) => question("birth", "DATE", required)

  it.each([
    ["2004-12-20", true],
    ["2026-12-19", true],
    ["1900-01-01", true],
    ["2004-12", false],
    ["2004-12-2", false],
    ["2025-02-30", false],
    ["1899-12-31", false],
    ["2026-12-20", false],
    ["", false],
    ["   ", false],
  ])("isQuestionAnswered는 %s를 %s로 본다", (text, expected) => {
    expect(isQuestionAnswered(date(), { text })).toBe(expected)
  })

  it("답이 없으면 답이 아니다", () => {
    expect(isQuestionAnswered(date(), undefined)).toBe(false)
  })

  describe("제출 전 검사", () => {
    const sections: ApplyFormSection[] = [
      {
        sectionId: "c1",
        type: "COMMON",
        track: null,
        title: "기본",
        description: null,
        orderNo: "0",
        questions: [
          question("birth", "DATE", true, "0"),
          question("birth-optional", "DATE", false, "1"),
        ],
      },
    ]
    const plan = buildApplicationSteps(sections, null)

    const missing = (answers: ApplicationAnswerDrafts) =>
      findMissingRequiredQuestions(plan, answers, "PLAN").filter(
        (item) => item.questionId !== FIRST_CHOICE_QUESTION_ID,
      )

    it("필수 날짜가 비었거나 덜 쓴 날짜, 없는 날짜, 미래 날짜면 빠진 문항으로 본다", () => {
      for (const text of ["", "2004-12", "2025-02-30", "2026-12-20"]) {
        expect(missing({ birth: { text } })).toEqual([
          { stepIndex: 0, questionId: "birth" },
        ])
      }
    })

    it("올바른 날짜면 통과한다", () => {
      expect(missing({ birth: { text: "2004-12-20" } })).toEqual([])
    })

    it("선택 날짜가 비어 있으면 막지 않는다", () => {
      expect(
        missing({
          birth: { text: "2004-12-20" },
          "birth-optional": { text: "" },
        }),
      ).toEqual([])
    })

    it("선택 날짜에 올바르지 않은 값이 있으면 조용히 버리지 않고 막는다", () => {
      for (const text of ["2004-12", "2025-02-30", "2026-12-20"]) {
        expect(
          missing({
            birth: { text: "2004-12-20" },
            "birth-optional": { text },
          }),
        ).toEqual([{ stepIndex: 0, questionId: "birth-optional" }])
      }
    })
  })

  it("제출 요청에는 올바른 날짜만 textValue로 담는다", () => {
    const sections: ApplyFormSection[] = [
      {
        sectionId: "c1",
        type: "COMMON",
        track: null,
        title: "기본",
        description: null,
        orderNo: "0",
        questions: [
          question("birth", "DATE", true, "0"),
          question("birth-optional", "DATE", false, "1"),
        ],
      },
    ]

    expect(
      buildSubmitRequest("n1", "PLAN", sections, {
        birth: { text: " 2004-12-20 " },
        "birth-optional": { text: "2004-12" },
      }).answers,
    ).toEqual([{ questionId: "birth", textValue: "2004-12-20" }])
  })
})

describe("포트폴리오 문항 제출 전 검사", () => {
  const sections: ApplyFormSection[] = [
    {
      sectionId: "c1",
      type: "COMMON",
      track: null,
      title: "기본",
      description: null,
      orderNo: "0",
      questions: [
        question("portfolio", "PORTFOLIO", true, "0"),
        question("portfolio-optional", "PORTFOLIO", false, "1"),
      ],
    },
  ]
  const plan = buildApplicationSteps(sections, null)

  const missing = (answers: ApplicationAnswerDrafts) =>
    findMissingRequiredQuestions(plan, answers, "PLAN").filter(
      (item) => item.questionId !== FIRST_CHOICE_QUESTION_ID,
    )

  it("필수 포트폴리오에 링크가 아닌 글만 있으면 빠진 문항으로 본다", () => {
    for (const text of ["", "포트폴리오", "1234", "resume.pdf"]) {
      expect(missing({ portfolio: { text } })).toEqual([
        { stepIndex: 0, questionId: "portfolio" },
      ])
    }
  })

  it("링크나 파일이면 통과한다", () => {
    expect(missing({ portfolio: { text: "https://a.b" } })).toEqual([])
    expect(missing({ portfolio: { files: [FILE] } })).toEqual([])
  })

  it("선택 포트폴리오가 비어 있으면 막지 않는다", () => {
    expect(
      missing({ portfolio: { files: [FILE] }, "portfolio-optional": {} }),
    ).toEqual([])
  })

  it("선택 포트폴리오에 링크가 아닌 글이 있으면 조용히 버리지 않고 막는다", () => {
    expect(
      missing({
        portfolio: { files: [FILE] },
        "portfolio-optional": { text: "포트폴리오" },
      }),
    ).toEqual([{ stepIndex: 0, questionId: "portfolio-optional" }])
  })

  it("선택 포트폴리오에 링크나 파일이 있으면 통과한다", () => {
    expect(
      missing({
        portfolio: { files: [FILE] },
        "portfolio-optional": { text: "github.com/umc" },
      }),
    ).toEqual([])
    expect(
      missing({
        portfolio: { files: [FILE] },
        "portfolio-optional": { text: "포트폴리오", files: [FILE] },
      }),
    ).toEqual([])
  })
})
