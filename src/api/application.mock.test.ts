import { describe, expect, it } from "vitest"

import { buildSubmitRequest } from "@/pages/recruiting/_applicant/notices/-components/apply/applicationAnswers"
import { buildApplicationSteps } from "@/pages/recruiting/_applicant/notices/-components/apply/applicationSteps"

import { createMockApplyForm } from "./application.mock"

function trackFirstTitle(firstChoice: "PLAN" | "DESIGN"): string | undefined {
  const plan = buildApplicationSteps(
    createMockApplyForm("n").sections,
    firstChoice,
  )
  const item = plan.steps[plan.trackStepIndex ?? -1]?.items[0]
  return item?.kind === "question" ? item.question.title : undefined
}

describe("createMockApplyForm", () => {
  it("시안과 같은 4단계로 나뉜다", () => {
    const plan = buildApplicationSteps(createMockApplyForm("n").sections, null)

    expect(plan.steps).toHaveLength(4)
    expect(plan.steps.map((step) => step.kind)).toEqual([
      "common",
      "common",
      "track",
      "common",
    ])
    expect(plan.partChoiceStepIndex).toBe(1)
    expect(plan.trackStepIndex).toBe(2)
    expect(plan.steps[1]?.items[0]?.kind).toBe("part-choice")
  })

  it("첫 단계는 시안 순서대로 아홉 문항이다", () => {
    const plan = buildApplicationSteps(createMockApplyForm("n").sections, null)
    const titles = plan.steps[0]?.items.map((item) =>
      item.kind === "question" ? item.question.title : null,
    )

    expect(titles).toEqual([
      "이름",
      "생년월일",
      "성별",
      "연락처",
      "학번",
      "학과",
      "학년",
      "노션 (Notion) 사용 이메일",
      "디스코드 (Discord) 사용 이메일",
    ])
  })

  it("생년월일은 설명 없는 필수 날짜 문항이다", () => {
    const birth = createMockApplyForm("n")
      .sections.flatMap((section) => section.questions)
      .find((question) => question.title === "생년월일")

    expect(birth).toMatchObject({
      type: "DATE",
      required: true,
      description: null,
    })
  })

  it("문항 id가 양식 전체에서 겹치지 않는다", () => {
    const ids = createMockApplyForm("n").sections.flatMap((section) =>
      section.questions.map((question) => question.questionId),
    )

    expect(new Set(ids).size).toBe(ids.length)
  })

  it("고른 파트에 따라 파트 단계의 문항이 바뀐다", () => {
    expect(trackFirstTitle("PLAN")).toBeDefined()
    expect(trackFirstTitle("DESIGN")).toBeDefined()
    expect(trackFirstTitle("PLAN")).not.toBe(trackFirstTitle("DESIGN"))
  })

  it("제출 요청에 다른 파트 문항을 담지 않는다", () => {
    const { sections } = createMockApplyForm("n")
    const otherTrackQuestionIds = new Set(
      sections
        .filter(
          (section) => section.type === "TRACK" && section.track !== "PLAN",
        )
        .flatMap((section) => section.questions.map((q) => q.questionId)),
    )
    const answers = Object.fromEntries(
      sections.flatMap((section) =>
        section.questions
          .filter((question) => question.type === "LONG_TEXT")
          .map((question) => [question.questionId, { text: "답" }]),
      ),
    )

    const request = buildSubmitRequest("n", "PLAN", sections, answers)

    expect(request.answers.length).toBeGreaterThan(0)
    for (const answer of request.answers) {
      expect(otherTrackQuestionIds.has(answer.questionId)).toBe(false)
    }
    expect(request.answers.map((answer) => answer.questionId)).toContain("301")
  })

  it("공통 장문 문항은 안내 글자 수와 같은 최대 글자 수를 가진다", () => {
    const common = createMockApplyForm("n").sections[1]

    expect(common?.questions.map((q) => q.maxLength)).toEqual([500, 500, 700])
  })

  it("면접 일정 슬롯을 담는다", () => {
    expect(createMockApplyForm("n").interviewSlots.length).toBeGreaterThan(0)
  })
})
