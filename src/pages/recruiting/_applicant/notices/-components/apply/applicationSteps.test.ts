import { describe, expect, it } from "vitest"

import { createMockApplicationForm } from "@/api/applicationForm.mock"
import {
  type ChallengerTrack,
  type RecruitingApplicationFormV2Question,
  type RecruitingApplicationFormV2Section,
} from "@/api/applicationForm.types"

import { buildApplicationSteps } from "./applicationSteps"

const TRACKS: ChallengerTrack[] = [
  "PLAN",
  "DESIGN",
  "WEB_PRODUCT_ENGINEER",
  "MOBILE_PRODUCT_ENGINEER",
]

function question(id: string): RecruitingApplicationFormV2Question {
  return {
    questionId: id,
    title: `문항 ${id}`,
    description: null,
    type: "SHORT_TEXT",
    required: true,
    orderNo: "0",
    options: [],
  }
}

function commonSection(
  id: string,
  orderNo: number,
  questionIds: string[],
): RecruitingApplicationFormV2Section {
  return {
    sectionId: id,
    type: "COMMON",
    track: null,
    title: `공통 ${id}`,
    description: null,
    orderNo: String(orderNo),
    questions: questionIds.map((questionId, index) => ({
      ...question(questionId),
      orderNo: String(index),
    })),
  }
}

function trackSection(
  track: ChallengerTrack,
  orderNo: number,
): RecruitingApplicationFormV2Section {
  return {
    sectionId: `t-${track}`,
    type: "TRACK",
    track,
    title: `${track} 파트`,
    description: null,
    orderNo: String(orderNo),
    questions: [
      { ...question(`${track}-1`), orderNo: "0" },
      { ...question(`${track}-2`), orderNo: "1" },
    ],
  }
}

// 시안: 기본 문항, 공통 문항, 파트별 질문, 활동 관련 문항
const DESIGN_FORM: RecruitingApplicationFormV2Section[] = [
  commonSection("c1", 0, ["name", "gender"]),
  commonSection("c2", 1, ["motive"]),
  ...TRACKS.map((track, index) => trackSection(track, 2 + index)),
  commonSection("c3", 6, ["schedule", "confirm"]),
]

function questionIds(
  plan: ReturnType<typeof buildApplicationSteps>,
  stepIndex: number,
): string[] {
  return (plan.steps[stepIndex]?.items ?? []).map((item) =>
    item.kind === "part-choice" ? "part-choice" : item.question.questionId,
  )
}

describe("buildApplicationSteps 시안처럼 [공통, 공통, 파트 x4, 공통]", () => {
  it("공통은 한 단계씩, 파트 섹션은 한 단계로 합쳐 4단계가 된다", () => {
    const plan = buildApplicationSteps(DESIGN_FORM, "PLAN")

    expect(plan.steps.map((step) => step.kind)).toEqual([
      "common",
      "common",
      "track",
      "common",
    ])
    expect(plan.trackStepIndex).toBe(2)
  })

  it("희망 파트는 파트 단계 바로 앞 단계의 첫 문항이다", () => {
    const plan = buildApplicationSteps(DESIGN_FORM, "PLAN")

    expect(plan.partChoiceStepIndex).toBe(1)
    expect(questionIds(plan, 0)).toEqual(["name", "gender"])
    expect(questionIds(plan, 1)).toEqual(["part-choice", "motive"])
  })

  it("문항 번호는 단계마다 01부터이고 희망 파트가 01이다", () => {
    const plan = buildApplicationSteps(DESIGN_FORM, "PLAN")

    expect(plan.steps[0]?.items.map((item) => item.number)).toEqual([
      "01",
      "02",
    ])
    expect(plan.steps[1]?.items.map((item) => item.number)).toEqual([
      "01",
      "02",
    ])
    expect(plan.steps[2]?.items.map((item) => item.number)).toEqual([
      "01",
      "02",
    ])
    expect(plan.steps[3]?.items.map((item) => item.number)).toEqual([
      "01",
      "02",
    ])
  })

  it("파트 단계는 고른 파트 문항만 담는다", () => {
    const plan = buildApplicationSteps(DESIGN_FORM, "DESIGN")

    expect(questionIds(plan, 2)).toEqual(["DESIGN-1", "DESIGN-2"])
  })

  it("파트를 바꾸면 파트 단계 문항이 바뀐다", () => {
    const pm = buildApplicationSteps(DESIGN_FORM, "PLAN")
    const web = buildApplicationSteps(DESIGN_FORM, "WEB_PRODUCT_ENGINEER")

    expect(questionIds(pm, 2)).toEqual(["PLAN-1", "PLAN-2"])
    expect(questionIds(web, 2)).toEqual([
      "WEB_PRODUCT_ENGINEER-1",
      "WEB_PRODUCT_ENGINEER-2",
    ])
    expect(web.steps).toHaveLength(pm.steps.length)
  })

  it("파트 선택지는 파트 섹션의 track을 순서대로 중복 없이 만든다", () => {
    const plan = buildApplicationSteps(
      [...DESIGN_FORM, trackSection("PLAN", 9)],
      null,
    )

    expect(plan.parts).toEqual(TRACKS)
  })

  it("희망 파트가 없으면 파트 단계는 비어 있고 단계 수는 같다", () => {
    const plan = buildApplicationSteps(DESIGN_FORM, null)

    expect(plan.steps).toHaveLength(4)
    expect(plan.steps[2]?.items).toEqual([])
    expect(questionIds(plan, 1)).toEqual(["part-choice", "motive"])
  })

  it("섹션 순서는 orderNo 기준이다", () => {
    const plan = buildApplicationSteps([...DESIGN_FORM].reverse(), "PLAN")

    expect(questionIds(plan, 0)).toEqual(["name", "gender"])
    expect(plan.steps).toHaveLength(4)
  })
})

describe("buildApplicationSteps #257 mock (공통 1 + 파트 4)", () => {
  const { sections } = createMockApplicationForm("1")

  it("파트 단계가 맨 앞이 아니면 공통 단계에 희망 파트를 끼운다", () => {
    const plan = buildApplicationSteps(sections, "PLAN")

    expect(plan.steps).toHaveLength(2)
    expect(plan.partChoiceStepIndex).toBe(0)
    expect(plan.steps[0]?.items[0]?.kind).toBe("part-choice")
    expect(plan.steps[0]?.items[1]?.number).toBe("02")
    expect(plan.steps[1]?.kind).toBe("track")
  })
})

describe("buildApplicationSteps 그 밖의 양식", () => {
  it("파트 단계가 맨 앞이면 파트 단계의 첫 문항이 희망 파트다", () => {
    const plan = buildApplicationSteps(
      [
        ...TRACKS.map((track, index) => trackSection(track, index)),
        commonSection("c1", 9, ["a"]),
      ],
      "DESIGN",
    )

    expect(plan.trackStepIndex).toBe(0)
    expect(plan.partChoiceStepIndex).toBe(0)
    expect(questionIds(plan, 0)).toEqual([
      "part-choice",
      "DESIGN-1",
      "DESIGN-2",
    ])
    expect(plan.steps[0]?.items.map((item) => item.number)).toEqual([
      "01",
      "02",
      "03",
    ])
  })

  it("파트 섹션이 없으면 희망 파트를 만들지 않는다", () => {
    const plan = buildApplicationSteps(
      [commonSection("c1", 0, ["a"]), commonSection("c2", 1, ["b"])],
      null,
    )

    expect(plan.steps).toHaveLength(2)
    expect(plan.parts).toEqual([])
    expect(plan.partChoiceStepIndex).toBeNull()
    expect(plan.trackStepIndex).toBeNull()
    expect(questionIds(plan, 0)).toEqual(["a"])
  })

  it("섹션이 없으면 단계도 없다", () => {
    const plan = buildApplicationSteps([], null)

    expect(plan.steps).toEqual([])
  })
})
