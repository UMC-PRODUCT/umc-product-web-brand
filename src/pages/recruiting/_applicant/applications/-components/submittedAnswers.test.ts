import { describe, expect, it } from "vitest"

import { type ApplyQuestionType } from "@/api/application.types"
import { type ChallengerTrack } from "@/api/applicationForm.types"
import {
  type SubmittedAnswer,
  type SubmittedAnswersResponse,
  type SubmittedQuestion,
  type SubmittedSection,
} from "@/api/myApplication.types"

import {
  convertSubmittedAnswers,
  DELETED_FILE_NAME,
  UNNAMED_FILE_NAME,
} from "./submittedAnswers"

function answer(overrides: Partial<SubmittedAnswer> = {}): SubmittedAnswer {
  return { text: null, selectedOptions: [], files: [], times: [], ...overrides }
}

function question(
  questionId: string,
  type: ApplyQuestionType,
  overrides: Partial<SubmittedQuestion> = {},
): SubmittedQuestion {
  return {
    questionId,
    title: `문항 ${questionId}`,
    description: null,
    type,
    required: true,
    orderNo: questionId,
    options: [],
    answer: answer(),
    ...overrides,
  }
}

function common(
  sectionId: string,
  orderNo: string,
  questions: SubmittedQuestion[],
): SubmittedSection {
  return {
    sectionId,
    type: "COMMON",
    track: null,
    title: `공통 ${sectionId}`,
    description: null,
    orderNo,
    questions,
  }
}

function track(
  sectionId: string,
  orderNo: string,
  trackName: ChallengerTrack,
  questions: SubmittedQuestion[],
): SubmittedSection {
  return {
    sectionId,
    type: "TRACK",
    track: trackName,
    title: `${trackName} 파트`,
    description: null,
    orderNo,
    questions,
  }
}

function response(
  sections: SubmittedSection[],
  overrides: Partial<SubmittedAnswersResponse> = {},
): SubmittedAnswersResponse {
  return {
    applicationId: "a-1",
    noticeId: "n-1",
    noticeTitle: "공고",
    schoolName: null,
    schoolLogoImageUrl: null,
    appliedTrack: "DESIGN",
    submittedAt: null,
    interviewSlots: [],
    sections,
    ...overrides,
  }
}

function questionsOf(result: ReturnType<typeof convertSubmittedAnswers>) {
  return result.steps.flatMap((step) =>
    step.items.flatMap((item) =>
      item.kind === "question" ? [item.question] : [],
    ),
  )
}

const OPTIONS = [
  { optionId: "o1", content: "첫째", orderNo: "0", isOther: false },
  { optionId: "o2", content: "둘째", orderNo: "1", isOther: false },
]

describe("convertSubmittedAnswers", () => {
  it("텍스트와 빈 텍스트를 답으로 옮긴다", () => {
    const result = convertSubmittedAnswers(
      response([
        common("1", "0", [
          question("q1", "SHORT_TEXT", {
            answer: answer({ text: "홍길동" }),
          }),
          question("q2", "LONG_TEXT"),
        ]),
      ]),
    )

    expect(result.answers.q1?.text).toBe("홍길동")
    expect(result.answers.q2?.text).toBe("")
    expect(result.answers.q2?.optionIds).toBeUndefined()
  })

  it("고른 선택지는 optionId로 두고, 라벨은 답할 때의 내용으로 바꾼다", () => {
    const result = convertSubmittedAnswers(
      response([
        common("1", "0", [
          question("q1", "RADIO", {
            options: OPTIONS,
            answer: answer({
              selectedOptions: [{ optionId: "o2", content: "예전 둘째" }],
            }),
          }),
        ]),
      ]),
    )

    const [converted] = questionsOf(result)
    expect(result.answers.q1?.optionIds).toEqual(["o2"])
    expect(converted?.options.map((option) => option.content)).toEqual([
      "첫째",
      "예전 둘째",
    ])
  })

  it("지워진 선택지(optionId null)는 목록 끝에 임시 id로 더하고 고른 것으로 둔다", () => {
    const result = convertSubmittedAnswers(
      response([
        common("1", "0", [
          question("q1", "CHECKBOX", {
            options: OPTIONS,
            answer: answer({
              selectedOptions: [
                { optionId: "o1", content: "첫째" },
                { optionId: null, content: "지워진 것" },
                { optionId: null, content: "지워진 다른 것" },
              ],
            }),
          }),
        ]),
      ]),
    )

    const [converted] = questionsOf(result)
    const ids = converted?.options.map((option) => option.optionId) ?? []
    expect(ids).toHaveLength(4)
    expect(new Set(ids).size).toBe(4)
    expect(converted?.options.slice(2).map((option) => option.content)).toEqual(
      ["지워진 것", "지워진 다른 것"],
    )
    expect(result.answers.q1?.optionIds).toEqual(["o1", ids[2], ids[3]])
  })

  it("임시 id는 이미 있는 선택지 id와 겹치지 않는다", () => {
    const result = convertSubmittedAnswers(
      response([
        common("1", "0", [
          question("q1", "RADIO", {
            options: [
              {
                optionId: "deleted-option-q1-0",
                content: "이미 있는 것",
                orderNo: "0",
                isOther: false,
              },
            ],
            answer: answer({
              selectedOptions: [{ optionId: null, content: "지워진 것" }],
            }),
          }),
        ]),
      ]),
    )

    const [converted] = questionsOf(result)
    const added = converted?.options[1]
    expect(added?.optionId).not.toBe("deleted-option-q1-0")
    expect(result.answers.q1?.optionIds).toEqual([added?.optionId])
  })

  it("기타 선택지를 골랐고 글이 있으면 라벨에 직접 쓴 글을 붙인다", () => {
    const result = convertSubmittedAnswers(
      response([
        common("1", "0", [
          question("q1", "RADIO", {
            options: [
              ...OPTIONS,
              { optionId: "o3", content: "기타", orderNo: "2", isOther: true },
            ],
            answer: answer({
              text: "직접 쓴 글",
              selectedOptions: [{ optionId: "o3", content: "기타" }],
            }),
          }),
        ]),
      ]),
    )

    const [converted] = questionsOf(result)
    expect(converted?.options[2]?.content).toBe("기타: 직접 쓴 글")
  })

  it("지워진 선택지가 원래 기타였을 수 있어, 고른 기타가 없고 글이 있으면 지워진 첫 선택지에 글을 붙인다", () => {
    const result = convertSubmittedAnswers(
      response([
        common("1", "0", [
          question("q1", "CHECKBOX", {
            options: OPTIONS,
            answer: answer({
              text: "직접 쓴 글",
              selectedOptions: [
                { optionId: "o1", content: "첫째" },
                { optionId: null, content: "지워진 기타" },
                { optionId: null, content: "지워진 다른 것" },
              ],
            }),
          }),
        ]),
      ]),
    )

    const [converted] = questionsOf(result)
    expect(converted?.options.map((option) => option.content)).toEqual([
      "첫째",
      "둘째",
      "지워진 기타: 직접 쓴 글",
      "지워진 다른 것",
    ])
  })

  it("고른 기타 선택지가 있으면 글은 거기에만 붙고 지워진 선택지에는 붙지 않는다", () => {
    const result = convertSubmittedAnswers(
      response([
        common("1", "0", [
          question("q1", "CHECKBOX", {
            options: [
              ...OPTIONS,
              { optionId: "o3", content: "기타", orderNo: "2", isOther: true },
            ],
            answer: answer({
              text: "직접 쓴 글",
              selectedOptions: [
                { optionId: "o3", content: "기타" },
                { optionId: null, content: "지워진 것" },
              ],
            }),
          }),
        ]),
      ]),
    )

    const [converted] = questionsOf(result)
    expect(converted?.options.map((option) => option.content)).toEqual([
      "첫째",
      "둘째",
      "기타: 직접 쓴 글",
      "지워진 것",
    ])
  })

  it("지워진 선택지가 있어도 글이 없으면 라벨을 바꾸지 않는다", () => {
    const result = convertSubmittedAnswers(
      response([
        common("1", "0", [
          question("q1", "RADIO", {
            options: OPTIONS,
            answer: answer({
              selectedOptions: [{ optionId: null, content: "지워진 것" }],
            }),
          }),
        ]),
      ]),
    )

    expect(questionsOf(result)[0]?.options[2]?.content).toBe("지워진 것")
  })

  it("기타 선택지라도 글이 없으면 라벨을 바꾸지 않는다", () => {
    const result = convertSubmittedAnswers(
      response([
        common("1", "0", [
          question("q1", "RADIO", {
            options: [
              { optionId: "o3", content: "기타", orderNo: "0", isOther: true },
            ],
            answer: answer({
              selectedOptions: [{ optionId: "o3", content: "기타" }],
            }),
          }),
        ]),
      ]),
    )

    expect(questionsOf(result)[0]?.options[0]?.content).toBe("기타")
  })

  it("파일은 여러 개를 모두 옮기고, 지워진 파일은 이름만 바꿔 주소를 넣지 않는다", () => {
    const result = convertSubmittedAnswers(
      response([
        common("1", "0", [
          question("q1", "PORTFOLIO", {
            answer: answer({
              files: [
                {
                  fileId: "f1",
                  fileName: "a.pdf",
                  fileUrl: "https://example.com/a",
                  deleted: false,
                },
                {
                  fileId: "f2",
                  fileName: "old.pdf",
                  fileUrl: "https://example.com/old",
                  deleted: true,
                },
                {
                  fileId: "f3",
                  fileName: null,
                  fileUrl: null,
                  deleted: false,
                },
              ],
            }),
          }),
        ]),
      ]),
    )

    expect(result.answers.q1?.files).toEqual([
      { fileId: "f1", name: "a.pdf", url: "https://example.com/a" },
      { fileId: "f2", name: DELETED_FILE_NAME },
      { fileId: "f3", name: UNNAMED_FILE_NAME },
    ])
  })

  describe("면접 시각", () => {
    const SLOTS = [
      "2026-09-05T00:00:00Z",
      "2026-09-05T00:30:00Z",
      "2026-09-05T01:00:00Z",
    ]

    function schedule(times: string[], slots = SLOTS) {
      return convertSubmittedAnswers(
        response(
          [
            common("1", "0", [
              question("q1", "SCHEDULE", { answer: answer({ times }) }),
            ]),
          ],
          { interviewSlots: slots },
        ),
      )
    }

    it("칸 안의 시각은 칸을 늘리지 않고 그대로 고른 것으로 둔다", () => {
      const result = schedule([SLOTS[1] ?? ""])

      expect(result.interviewSlots).toEqual(SLOTS)
      expect(result.answers.q1?.times).toEqual([SLOTS[1]])
    })

    it("칸에 없는 시각은 칸에 더해 빠뜨리지 않는다", () => {
      const outside = "2026-09-07T00:00:00Z"
      const result = schedule([SLOTS[0] ?? "", outside])

      expect(result.interviewSlots).toEqual([...SLOTS, outside])
      expect(result.answers.q1?.times).toEqual([SLOTS[0], outside])
    })

    it("표기가 달라도 같은 시각이면 칸의 문자열로 맞추고 한 번만 둔다", () => {
      // 2026-09-05T00:30:00Z와 같은 시각을 +09:00으로 적은 값
      const result = schedule(["2026-09-05T09:30:00+09:00"])

      expect(result.interviewSlots).toEqual(SLOTS)
      expect(result.answers.q1?.times).toEqual(["2026-09-05T00:30:00Z"])
    })

    it("칸 밖 시각이 두 번 다른 표기로 와도 한 칸만 더한다", () => {
      const result = schedule([
        "2026-09-07T00:00:00Z",
        "2026-09-07T09:00:00+09:00",
      ])

      expect(result.interviewSlots).toEqual([...SLOTS, "2026-09-07T00:00:00Z"])
      expect(result.answers.q1?.times).toEqual([
        "2026-09-07T00:00:00Z",
        "2026-09-07T00:00:00Z",
      ])
    })
  })

  describe("단계", () => {
    const basic = common("1", "0", [question("q1", "SHORT_TEXT")])
    const activity = common("9", "9", [question("q9", "RADIO")])

    it("공통 단계, 희망 파트, 지원한 파트 단계를 지원하기와 같은 규칙으로 나눈다", () => {
      const result = convertSubmittedAnswers(
        response([
          basic,
          common("2", "1", [question("q2", "LONG_TEXT")]),
          track("3", "2", "DESIGN", [question("q3", "SHORT_TEXT")]),
          activity,
        ]),
      )

      expect(result.steps.map((step) => step.kind)).toEqual([
        "common",
        "common",
        "track",
        "common",
      ])
      // 희망 파트는 파트 단계 바로 앞 단계의 첫 문항
      expect(result.steps[1]?.items.map((item) => item.kind)).toEqual([
        "part-choice",
        "question",
      ])
      expect(result.steps.map((step) => step.track)).toEqual([
        null,
        null,
        "DESIGN",
        null,
      ])
    })

    it("문항이 없는 단계는 뺀다", () => {
      const result = convertSubmittedAnswers(
        response([
          basic,
          track("3", "2", "DESIGN", [question("q3", "SHORT_TEXT")]),
          common("8", "8", []),
          activity,
        ]),
      )

      expect(result.steps.every((step) => step.items.length > 0)).toBe(true)
      expect(result.steps.map((step) => step.kind)).toEqual([
        "common",
        "track",
        "common",
      ])
    })

    it("2지망 파트 섹션은 파트마다 단계를 하나씩 지원한 파트 단계 바로 뒤에 둔다", () => {
      const result = convertSubmittedAnswers(
        response([
          basic,
          track("3", "2", "DESIGN", [question("q3", "SHORT_TEXT")]),
          track("4", "3", "PLAN", [
            question("q4", "SHORT_TEXT"),
            question("q5", "LONG_TEXT"),
          ]),
          track("5", "4", "WEB_PRODUCT_ENGINEER", [
            question("q6", "LONG_TEXT"),
          ]),
          activity,
        ]),
      )

      expect(result.steps.map((step) => step.track)).toEqual([
        null,
        "DESIGN",
        "PLAN",
        "WEB_PRODUCT_ENGINEER",
        null,
      ])
      const second = result.steps[2]
      expect(second?.kind).toBe("track")
      expect(second?.items.map((item) => item.number)).toEqual(["01", "02"])
    })

    it("지원한 파트의 섹션이 없으면 비는 파트 단계를 빼고 2지망 단계가 그 자리에 온다", () => {
      const result = convertSubmittedAnswers(
        response([
          basic,
          track("4", "3", "PLAN", [question("q4", "SHORT_TEXT")]),
          activity,
        ]),
      )

      expect(result.steps.map((step) => step.track)).toEqual([
        null,
        "PLAN",
        null,
      ])
    })

    it("2지망 파트의 답도 answers에 담는다", () => {
      const result = convertSubmittedAnswers(
        response([
          basic,
          track("3", "2", "DESIGN", [question("q3", "SHORT_TEXT")]),
          track("4", "3", "PLAN", [
            question("q4", "SHORT_TEXT", {
              answer: answer({ text: "2지망 답" }),
            }),
          ]),
        ]),
      )

      expect(result.answers.q4?.text).toBe("2지망 답")
    })
  })
})
