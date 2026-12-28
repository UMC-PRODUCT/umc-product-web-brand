import { describe, expect, it } from "vitest"

import {
  type QuestionAuthor,
  type TemplateQuestion,
  type TemplateSection,
} from "@/api/questionTemplate.types"

import { createInterviewSlots } from "./interviewSlots"
import {
  canChangeQuestionType,
  canDeleteQuestion,
  canEditQuestion,
  canReorderQuestion,
  changeQuestionType,
  findIncompleteQuestionId,
} from "./questionForm"

function question(
  author: QuestionAuthor,
  overrides: Partial<TemplateQuestion> = {},
): TemplateQuestion {
  return {
    questionId: author,
    title: "질문",
    description: "",
    type: "SHORT_TEXT",
    required: true,
    author,
    options: [],
    ...overrides,
  }
}

function common(...questions: TemplateQuestion[]): TemplateSection {
  return { sectionId: "common", type: "COMMON", title: "기본 정보", questions }
}

const TRACK: TemplateSection = {
  sectionId: "PLAN",
  type: "TRACK",
  track: "PLAN",
  questions: [],
}

describe("문항 권한", () => {
  it.each([
    ["CENTRAL", "DEFAULT", { edit: true, remove: false, removeTrack: true }],
    ["CENTRAL", "CENTRAL", { edit: true, remove: true, removeTrack: true }],
    ["CENTRAL", "SCHOOL", { edit: false, remove: false, removeTrack: false }],
    ["SCHOOL", "DEFAULT", { edit: false, remove: false, removeTrack: false }],
    ["SCHOOL", "CENTRAL", { edit: false, remove: false, removeTrack: false }],
    ["SCHOOL", "SCHOOL", { edit: true, remove: true, removeTrack: true }],
  ] as const)("%s 권한이 %s 문항에 하는 일", (role, author, expected) => {
    const target = question(author)

    expect({
      edit: canEditQuestion(target, role),
      remove: canDeleteQuestion(target, common(), role),
      removeTrack: canDeleteQuestion(target, TRACK, role),
    }).toEqual(expected)
    expect(canReorderQuestion(target, role)).toBe(role === author)
  })
})

describe("문항 유형", () => {
  it("선택형으로 바꾸면 빈 보기를 하나 만들고 기존 보기는 지킨다", () => {
    const radio = changeQuestionType(question("CENTRAL"), "RADIO")
    expect(radio.options).toHaveLength(1)

    const checkbox = changeQuestionType(radio, "CHECKBOX")
    expect(checkbox.options).toEqual(radio.options)
  })

  it("메뉴에 없는 유형과 희망 파트는 유형을 바꿀 수 없다", () => {
    expect(canChangeQuestionType(question("DEFAULT", { type: "DATE" }))).toBe(
      false,
    )
    expect(
      canChangeQuestionType(
        question("DEFAULT", { type: "RADIO", hasTrackOptions: true }),
      ),
    ).toBe(false)
    expect(canChangeQuestionType(question("DEFAULT"))).toBe(true)
  })
})

describe("빈 항목 찾기", () => {
  it("공백뿐인 제목과 빈 보기를 찾는다", () => {
    const blankOption = question("CENTRAL", {
      type: "RADIO",
      options: [{ optionId: "1", content: " " }],
    })
    expect(findIncompleteQuestionId([common(blankOption)], "CENTRAL")).toBe(
      "CENTRAL",
    )
    expect(
      findIncompleteQuestionId(
        [common(question("DEFAULT", { title: "  " }))],
        "CENTRAL",
      ),
    ).toBe("DEFAULT")
  })

  it("선택형이 아니면 남아 있는 빈 보기를 보지 않는다", () => {
    const text = question("CENTRAL", {
      options: [{ optionId: "1", content: "" }],
    })
    expect(findIncompleteQuestionId([common(text)], "CENTRAL")).toBeNull()
  })

  it("고칠 수 없는 문항은 막지 않는다", () => {
    const blank = question("DEFAULT", { title: "" })
    expect(findIncompleteQuestionId([common(blank)], "SCHOOL")).toBeNull()
  })
})

describe("면접 일정 칸", () => {
  it("면접 기간의 날마다 한국 시간 9시부터 20시까지 30분 칸을 만든다", () => {
    const slots = createInterviewSlots("2026-10-24", "2026-10-25")

    expect(slots).toHaveLength(44)
    expect(slots.at(0)).toBe("2026-10-24T00:00:00.000Z")
    expect(slots.at(-1)).toBe("2026-10-25T10:30:00.000Z")
  })
})
