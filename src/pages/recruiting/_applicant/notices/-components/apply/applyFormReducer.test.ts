import { describe, expect, it } from "vitest"

import { FIRST_CHOICE_QUESTION_ID } from "./applicationSteps"
import {
  applyFormReducer,
  hasWrittenContent,
  INITIAL_APPLY_FORM_STATE,
} from "./applyFormReducer"

describe("applyFormReducer", () => {
  it("문항 답을 문항 id별로 담는다", () => {
    const state = applyFormReducer(INITIAL_APPLY_FORM_STATE, {
      type: "set-answer",
      questionId: "q1",
      answer: { text: "답" },
    })

    expect(state.answers).toEqual({ q1: { text: "답" } })
  })

  it("파트를 바꿔도 다른 문항의 답은 남긴다", () => {
    let state = applyFormReducer(INITIAL_APPLY_FORM_STATE, {
      type: "set-first-choice",
      firstChoice: "PLAN",
    })
    state = applyFormReducer(state, {
      type: "set-answer",
      questionId: "pm-why",
      answer: { text: "PM 이유" },
    })
    state = applyFormReducer(state, {
      type: "set-first-choice",
      firstChoice: "DESIGN",
    })

    expect(state.firstChoice).toBe("DESIGN")
    expect(state.answers["pm-why"]).toEqual({ text: "PM 이유" })
  })

  it("희망 파트를 고르면 희망 파트의 미응답 강조가 풀린다", () => {
    let state = applyFormReducer(INITIAL_APPLY_FORM_STATE, {
      type: "flag-questions",
      questionIds: [FIRST_CHOICE_QUESTION_ID, "q1"],
    })
    state = applyFormReducer(state, {
      type: "set-first-choice",
      firstChoice: "PLAN",
    })

    expect(state.flaggedQuestionIds).toEqual(["q1"])
  })

  it("단계를 옮긴다", () => {
    expect(
      applyFormReducer(INITIAL_APPLY_FORM_STATE, {
        type: "go-to-step",
        stepIndex: 2,
      }).stepIndex,
    ).toBe(2)
  })
})

describe("hasWrittenContent", () => {
  it("아무것도 쓰지 않았으면 false다", () => {
    expect(hasWrittenContent(INITIAL_APPLY_FORM_STATE)).toBe(false)
  })

  it("공백뿐인 글이나 빈 선택은 내용으로 보지 않는다", () => {
    expect(
      hasWrittenContent({
        ...INITIAL_APPLY_FORM_STATE,
        answers: { a: { text: "  " }, b: { optionIds: [] }, c: { files: [] } },
      }),
    ).toBe(false)
  })

  it("날짜만 써도 내용으로 본다", () => {
    expect(
      hasWrittenContent({
        ...INITIAL_APPLY_FORM_STATE,
        answers: { birth: { text: "2004-1" } },
      }),
    ).toBe(true)
  })

  it("답이나 희망 파트가 있으면 true다", () => {
    expect(
      hasWrittenContent({
        ...INITIAL_APPLY_FORM_STATE,
        answers: { a: { text: "글" } },
      }),
    ).toBe(true)
    expect(
      hasWrittenContent({ ...INITIAL_APPLY_FORM_STATE, firstChoice: "DESIGN" }),
    ).toBe(true)
  })
})
