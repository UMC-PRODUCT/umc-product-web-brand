import { describe, expect, it } from "vitest"

import {
  type CurriculumDetailResponse,
  type CurriculumSummaryResponse,
  type CurriculumWeekResponse,
} from "@/api/curriculum.types"

import { findCurriculumId, toCurriculumCards } from "./curriculumCards"

function summary(
  curriculumId: string,
  part: CurriculumSummaryResponse["part"],
): CurriculumSummaryResponse {
  return {
    curriculumId,
    part,
    title: `${part} 커리큘럼`,
    workbookCount: "0",
    missionCount: "0",
    weeks: [],
  }
}

function week(
  weekId: string,
  weekNo: string,
  extra: boolean,
  title: string,
  workbooks: CurriculumWeekResponse["workbooks"] = [],
): CurriculumWeekResponse {
  return {
    weekId,
    weekNo,
    extra,
    title,
    startAt: "2026-08-31T15:00:00Z",
    endAt: "2027-02-27T14:59:59.999999Z",
    workbooks,
  }
}

describe("findCurriculumId", () => {
  const curriculums = [
    summary("2", "PLAN"),
    summary("3", "DESIGN"),
    summary("4", "WEB_PRODUCT_ENGINEER"),
    summary("5", "MOBILE_PRODUCT_ENGINEER"),
    summary("9", "WEB"),
  ]

  it("파트 탭을 응답 파트에 대응해 커리큘럼 id를 찾는다", () => {
    expect(findCurriculumId(curriculums, "pm")).toBe("2")
    expect(findCurriculumId(curriculums, "design")).toBe("3")
    expect(findCurriculumId(curriculums, "web")).toBe("4")
    expect(findCurriculumId(curriculums, "mobile")).toBe("5")
  })

  it("파트에 커리큘럼이 없으면 null을 돌려준다", () => {
    expect(findCurriculumId([summary("9", "WEB")], "web")).toBeNull()
  })
})

describe("toCurriculumCards", () => {
  it("주차를 응답 배열 순서대로 카드로 바꾸고 id는 문자열 그대로 둔다", () => {
    const detail: CurriculumDetailResponse = {
      curriculumId: "3",
      part: "DESIGN",
      title: "11기 디자인 커리큘럼",
      weeks: [
        week("10", "1", false, "1주차"),
        week("11", "1", true, "1주차 보충", [
          {
            workbookId: "37",
            title: "워크북",
            description: null,
            url: null,
            content: null,
            type: "EXTRA",
            status: "RELEASED",
            missions: [
              {
                missionId: "36",
                title: "학습 내용 정리",
                description: null,
                missionType: "MEMO",
                necessary: true,
              },
            ],
          },
        ]),
        week("12", "0", false, "0주차"),
      ],
    }

    expect(toCurriculumCards(detail)).toEqual([
      { id: "10", title: "1주차", workbooks: [] },
      {
        id: "11",
        title: "1주차 보충",
        workbooks: [
          {
            id: "37",
            title: "워크북",
            missions: [{ id: "36", title: "학습 내용 정리" }],
          },
        ],
      },
      { id: "12", title: "0주차", workbooks: [] },
    ])
  })
})
