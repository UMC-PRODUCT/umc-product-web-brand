import { describe, expect, it } from "vitest"

import { buildSubmitRequest } from "@/pages/recruiting/_applicant/notices/-components/apply/applicationAnswers"
import { buildApplicationSteps } from "@/pages/recruiting/_applicant/notices/-components/apply/applicationSteps"

import { createMockApplyForm } from "./application.mock"

type ApplyTrack =
  | "PLAN"
  | "DESIGN"
  | "WEB_PRODUCT_ENGINEER"
  | "MOBILE_PRODUCT_ENGINEER"

function trackQuestions(track: ApplyTrack) {
  const plan = buildApplicationSteps(createMockApplyForm("n").sections, track)
  const step = plan.steps[plan.trackStepIndex ?? -1]
  return (step?.items ?? []).flatMap((item) =>
    item.kind === "question" ? [{ number: item.number, ...item.question }] : [],
  )
}

const EXPECT_TITLE = "UMC를 통해 얻어가고 싶은 것과 기대하는 바를 서술해주세요."
const PORTFOLIO_TITLE =
  "본인을 표현할 수 있는 포트폴리오 또는 프로젝트 경험 관련 서류를 제출해 주세요."
const PORTFOLIO_DESCRIPTION =
  "협업하면서 어려웠던 점과 극복한 방법, 협업을 어떻게 진행했는지, 해당 프로젝트를 진행한 이유, 프로젝트 내 나의 파트 등을 자세하게 서술해 주세요\n앱 런칭 프로젝트를 진행함에 있어 협업은 필수이므로 소통, 적극성 등 다양한 역량이 중요합니다. 협업 경험이 없는 경우 자기소개서를 제출하셔도 괜찮습니다.\n\n• 하나의 PDF 파일로 병합 후 제출 부탁드립니다.\n• 최대 파일 크기는 10MB입니다."
const PRODUCT_ENGINEER_TITLES = [
  "코딩 경험 유무 & 개발 경험이 있는 언어를 알려주세요.",
  "본인의 깃허브 링크를 제출해주세요.",
  EXPECT_TITLE,
  PORTFOLIO_TITLE,
]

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

  describe("파트 문항", () => {
    it("PM은 세 문항이다", () => {
      const questions = trackQuestions("PLAN")

      expect(questions.map((q) => [q.number, q.title, q.type])).toEqual([
        [
          "01",
          "실제로 개발하고 싶은 서비스가 있다면 어떤 서비스를 만들고 싶으신가요?",
          "LONG_TEXT",
        ],
        ["02", EXPECT_TITLE, "LONG_TEXT"],
        ["03", PORTFOLIO_TITLE, "PORTFOLIO"],
      ])
      expect(questions[0]?.description).toBe(
        "500자 내외로 작성해주세요.\nUMC는 학기 중에 배운 것을 바탕으로 방학동안 팀을 구성하여 앱 런칭을 진행해요.",
      )
    })

    it("Design은 세 문항이고 툴 문항 설명을 줄바꿈으로 나눈다", () => {
      const questions = trackQuestions("DESIGN")

      expect(questions.map((q) => [q.number, q.title, q.type])).toEqual([
        [
          "01",
          "디자인 경험 유무 & 다룰 수 있는 툴을 알려주세요.",
          "SHORT_TEXT",
        ],
        ["02", EXPECT_TITLE, "LONG_TEXT"],
        ["03", PORTFOLIO_TITLE, "PORTFOLIO"],
      ])
      expect(questions[0]?.description).toBe(
        "다룰 수 있는 툴을 쉼표로 구분하여 나열해 주세요! 없는 경우 없음으로 적어주세요.\nex) figma, xd",
      )
    })

    it.each(["WEB_PRODUCT_ENGINEER", "MOBILE_PRODUCT_ENGINEER"] as const)(
      "%s는 같은 네 문항이다",
      (track) => {
        const questions = trackQuestions(track)

        expect(questions.map((q) => [q.number, q.title, q.type])).toEqual([
          ["01", PRODUCT_ENGINEER_TITLES[0], "SHORT_TEXT"],
          ["02", PRODUCT_ENGINEER_TITLES[1], "SHORT_TEXT"],
          ["03", EXPECT_TITLE, "LONG_TEXT"],
          ["04", PORTFOLIO_TITLE, "PORTFOLIO"],
        ])
        expect(questions[0]?.description).toBe(
          "개발 경험이 있는 언어들을 쉼표로 구분하여 나열해 주세요! 없는 경우 없음으로 적어주세요.\nex) Java, C++",
        )
        expect(questions[1]?.description).toBeNull()
      },
    )

    it("Web PE와 Mobile PE는 문항 id만 다르다", () => {
      const web = trackQuestions("WEB_PRODUCT_ENGINEER")
      const mobile = trackQuestions("MOBILE_PRODUCT_ENGINEER")

      expect(mobile.map((q) => q.title)).toEqual(web.map((q) => q.title))
      expect(
        mobile.some((m) => web.some((w) => w.questionId === m.questionId)),
      ).toBe(false)
    })

    it("모든 파트 문항은 필수이고 기대 문항과 포트폴리오 문항은 같은 안내를 쓴다", () => {
      for (const track of [
        "PLAN",
        "DESIGN",
        "WEB_PRODUCT_ENGINEER",
        "MOBILE_PRODUCT_ENGINEER",
      ] as const) {
        const questions = trackQuestions(track)
        const expectation = questions.find((q) => q.title === EXPECT_TITLE)
        const portfolio = questions.find((q) => q.type === "PORTFOLIO")

        expect(questions.every((q) => q.required)).toBe(true)
        expect(expectation).toMatchObject({
          type: "LONG_TEXT",
          description: "500자 내외로 작성해주세요.",
          maxLength: 500,
        })
        expect(portfolio?.description).toBe(PORTFOLIO_DESCRIPTION)
      }
    })

    it("파트 안의 긴 글 문항은 모두 500자까지 쓸 수 있다", () => {
      for (const track of [
        "PLAN",
        "DESIGN",
        "WEB_PRODUCT_ENGINEER",
        "MOBILE_PRODUCT_ENGINEER",
      ] as const) {
        for (const question of trackQuestions(track)) {
          expect(question.maxLength).toBe(
            question.type === "LONG_TEXT" ? 500 : undefined,
          )
        }
      }
    })

    it("파트마다 제출 요청에는 그 파트의 답만 담긴다", () => {
      const { sections } = createMockApplyForm("n")
      const answers = Object.fromEntries(
        sections.flatMap((section) =>
          section.questions
            .filter((q) => q.type === "SHORT_TEXT" || q.type === "LONG_TEXT")
            .map((q) => [q.questionId, { text: "답" }]),
        ),
      )

      for (const track of [
        "PLAN",
        "DESIGN",
        "WEB_PRODUCT_ENGINEER",
        "MOBILE_PRODUCT_ENGINEER",
      ] as const) {
        const own = new Set(trackQuestions(track).map((q) => q.questionId))
        const others = new Set(
          sections
            .filter((s) => s.type === "TRACK" && s.track !== track)
            .flatMap((s) => s.questions.map((q) => q.questionId)),
        )
        const sent = buildSubmitRequest("n", track, sections, answers).answers

        expect(sent.some((a) => own.has(a.questionId))).toBe(true)
        expect(sent.some((a) => others.has(a.questionId))).toBe(false)
      }
    })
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
