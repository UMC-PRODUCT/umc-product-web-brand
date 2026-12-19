import { describe, expect, it } from "vitest"

import { type Generation } from "./generation.types"
import {
  canCreateNextGeneration,
  fromIsoToKst,
  isGenerationEnded,
  isWithinMaxRecruitingDays,
  toCreateGenerationRequest,
  toGeneration,
  toGenerationDetail,
  toKstIsoString,
  toUpdateGenerationRequest,
} from "./generationPeriod"

describe("generationPeriod", () => {
  it("한국 자정(00:00) 시작을 전날 15:00:00Z로 바꾸고 되돌린다", () => {
    const iso = toKstIsoString("2026-03-01", "00:00")

    expect(iso).toBe("2026-02-28T15:00:00Z")
    expect(fromIsoToKst(iso)).toEqual({ date: "2026-03-01", time: "00:00" })
  })

  it("시작은 00초(:00Z), 종료는 분의 마지막 순간(59.999Z)으로 변환한다", () => {
    expect(toKstIsoString("2026-03-01", "09:00", "start")).toBe(
      "2026-03-01T00:00:00Z",
    )
    expect(toKstIsoString("2026-08-31", "23:59", "end")).toBe(
      "2026-08-31T14:59:59.999Z",
    )
    expect(fromIsoToKst("2026-08-31T14:59:59.999Z")).toEqual({
      date: "2026-08-31",
      time: "23:59",
    })
  })

  it("월말과 연말을 넘어가는 경계에서도 시작·종료 날짜와 시간이 어긋나지 않는다", () => {
    // 연초 자정 → 전년도 12월 31일 15:00:00Z
    expect(toKstIsoString("2026-01-01", "00:00", "start")).toBe(
      "2025-12-31T15:00:00Z",
    )
    expect(fromIsoToKst("2025-12-31T15:00:00Z")).toEqual({
      date: "2026-01-01",
      time: "00:00",
    })

    // 연말 종료 23:59 → 14:59:59.999Z
    expect(toKstIsoString("2026-12-31", "23:59", "end")).toBe(
      "2026-12-31T14:59:59.999Z",
    )
    expect(fromIsoToKst("2026-12-31T14:59:59.999Z")).toEqual({
      date: "2026-12-31",
      time: "23:59",
    })

    // UTC 기준 연말 밤 → 한국 다음 해 1월 1일 새벽
    expect(fromIsoToKst("2026-12-31T23:59:59.999Z")).toEqual({
      date: "2027-01-01",
      time: "08:59",
    })

    // 윤년 2월 29일 → 3월 1일 경계
    expect(toKstIsoString("2028-03-01", "08:30", "start")).toBe(
      "2028-02-29T23:30:00Z",
    )
    expect(toKstIsoString("2028-03-01", "08:30", "end")).toBe(
      "2028-02-29T23:30:59.999Z",
    )
    expect(fromIsoToKst("2028-02-29T23:30:59.999Z")).toEqual({
      date: "2028-03-01",
      time: "08:30",
    })
  })

  it.each([
    ["2026-03-01", "00:00"],
    ["2026-03-01", "09:00"],
    ["2026-08-31", "23:59"],
    ["2026-12-31", "23:59"],
    ["2027-01-01", "00:00"],
    ["2028-02-29", "12:34"],
  ])("시작·종료 왕복 변환(%s %s)이 모두 원래 값과 같다", (date, time) => {
    expect(fromIsoToKst(toKstIsoString(date, time, "start"))).toEqual({
      date,
      time,
    })
    expect(fromIsoToKst(toKstIsoString(date, time, "end"))).toEqual({
      date,
      time,
    })
  })

  it("서버의 마이크로초 종료 시각(59.999999Z)과 오프셋 ISO도 화면 값으로 변환한다", () => {
    expect(fromIsoToKst("2027-02-27T14:59:59.999999Z")).toEqual({
      date: "2027-02-27",
      time: "23:59",
    })
    expect(fromIsoToKst("2026-03-01T09:00:00+09:00")).toEqual({
      date: "2026-03-01",
      time: "09:00",
    })
  })

  const createInput = {
    generation: "12",
    startDate: "2026-09-01",
    startTime: "00:00",
    endDate: "2027-02-28",
    endTime: "23:59",
    recruitingStartDate: "2026-08-10",
    recruitingStartTime: "09:00",
    recruitingEndDate: "2026-08-24",
    recruitingEndTime: "23:59",
  }

  it("화면 입력을 생성 요청 본문으로 바꿀 때 시작은 00초, 종료는 59.999초로 보내고 공식 리크루팅 기간도 담는다", () => {
    expect(toCreateGenerationRequest(createInput)).toEqual({
      generation: 12,
      startAt: "2026-08-31T15:00:00Z",
      endAt: "2027-02-28T14:59:59.999Z",
      recruitingStartAt: "2026-08-10T00:00:00Z",
      recruitingEndAt: "2026-08-24T14:59:59.999Z",
    })
  })

  it("생성 본문의 활동 파트 이름은 앞뒤 공백을 빼서 담고, 없거나 비면 parts를 생략한다", () => {
    expect(
      toCreateGenerationRequest({ ...createInput, parts: [" PM ", "Design"] })
        .parts,
    ).toEqual([{ name: "PM" }, { name: "Design" }])
    expect(toCreateGenerationRequest(createInput)).not.toHaveProperty("parts")
    expect(
      toCreateGenerationRequest({ ...createInput, parts: [] }),
    ).not.toHaveProperty("parts")
  })

  it("서버 기수 응답을 화면 Generation 객체로 바꾼다", () => {
    expect(
      toGeneration({
        gisuId: "12",
        generation: "12",
        startAt: "2026-08-31T15:00:00Z",
        endAt: "2027-02-28T14:59:59.999999Z",
        active: true,
      }),
    ).toEqual({
      id: "12",
      generation: "12",
      startDate: "2026-09-01",
      startTime: "00:00",
      endDate: "2027-02-28",
      endTime: "23:59",
      active: true,
    })
  })

  const updateInfo = {
    generation: "13",
    startDate: "2027-03-01",
    startTime: "09:30",
    endDate: "2027-08-31",
    endTime: "23:59",
  }
  const updateInfoRequest = {
    generation: 13,
    startAt: "2027-03-01T00:30:00Z",
    endAt: "2027-08-31T14:59:59.999Z",
  }

  const noPartChanges = { renamed: [], added: [], deletedIds: [] }
  const recruitingInfo = {
    recruitingStartDate: "2027-02-08",
    recruitingStartTime: "09:00",
    recruitingEndDate: "2027-02-22",
    recruitingEndTime: "23:59",
  }

  it("기수 정보만 수정하면 시작은 00초, 종료는 59.999초로 보내고 parts를 담지 않는다", () => {
    expect(toUpdateGenerationRequest({ info: updateInfo })).toEqual(
      updateInfoRequest,
    )
    expect(
      toUpdateGenerationRequest({ info: updateInfo, parts: noPartChanges }),
    ).toEqual(updateInfoRequest)
  })

  it("공식 리크루팅 기간은 날짜와 시간이 모두 있는 쪽만 담는다", () => {
    expect(
      toUpdateGenerationRequest({
        info: { ...updateInfo, ...recruitingInfo },
      }),
    ).toEqual({
      ...updateInfoRequest,
      recruitingStartAt: "2027-02-08T00:00:00Z",
      recruitingEndAt: "2027-02-22T14:59:59.999Z",
    })
    // 시작을 고칠 수 없으면 시작 두 칸을 비워 recruitingStartAt을 아예 보내지 않는다
    const withoutStart = toUpdateGenerationRequest({
      info: {
        ...updateInfo,
        ...recruitingInfo,
        recruitingStartDate: "",
        recruitingStartTime: "",
      },
    })
    expect(withoutStart).not.toHaveProperty("recruitingStartAt")
    expect(withoutStart.recruitingEndAt).toBe("2027-02-22T14:59:59.999Z")
    // 날짜만 있고 시간이 없으면 반쪽 값이라 담지 않는다
    expect(
      toUpdateGenerationRequest({
        info: {
          ...updateInfo,
          ...recruitingInfo,
          recruitingEndTime: "",
        },
      }),
    ).not.toHaveProperty("recruitingEndAt")
    // 기간이 없는 기수는 네 칸이 비어 있어 둘 다 담지 않는다
    expect(
      toUpdateGenerationRequest({
        info: {
          ...updateInfo,
          recruitingStartDate: "",
          recruitingStartTime: "",
          recruitingEndDate: "",
          recruitingEndTime: "",
        },
      }),
    ).toStrictEqual(updateInfoRequest)
  })

  it("파트만 수정하면 기수 번호와 기간 없이 parts만 보낸다", () => {
    expect(
      toUpdateGenerationRequest({
        parts: {
          renamed: [{ partId: "7", name: " Server " }],
          added: [],
          deletedIds: [],
        },
      }),
    ).toStrictEqual({ parts: [{ partId: 7, name: "Server" }] })
  })

  it("추가는 partId 없이 이름만, 삭제는 deletePartIds 숫자 목록으로 보내고 빈 목록은 키를 만들지 않는다", () => {
    expect(
      toUpdateGenerationRequest({
        parts: {
          renamed: [{ partId: "7", name: "Server" }],
          added: [" iOS ", "Flutter"],
          deletedIds: ["8", "9"],
        },
      }),
    ).toStrictEqual({
      parts: [
        { partId: 7, name: "Server" },
        { name: "iOS" },
        { name: "Flutter" },
      ],
      deletePartIds: [8, 9],
    })
    expect(
      toUpdateGenerationRequest({
        parts: { renamed: [], added: [], deletedIds: ["8"] },
      }),
    ).toStrictEqual({ deletePartIds: [8] })
    expect(
      toUpdateGenerationRequest({
        parts: { renamed: [], added: ["iOS"], deletedIds: [] },
      }),
    ).toStrictEqual({ parts: [{ name: "iOS" }] })
  })

  it("기수 정보와 파트를 함께 수정하면 한 본문에 담는다", () => {
    expect(
      toUpdateGenerationRequest({
        info: updateInfo,
        parts: {
          renamed: [{ partId: "7", name: "Server" }],
          added: [],
          deletedIds: [],
        },
      }),
    ).toEqual({
      ...updateInfoRequest,
      parts: [{ partId: 7, name: "Server" }],
    })
  })

  it("서버 기수 상세 응답을 수정·삭제 가능 여부가 있는 화면 객체로 바꾼다", () => {
    expect(
      toGenerationDetail({
        gisuId: "12",
        generation: "12",
        startAt: "2026-08-31T15:00:00Z",
        endAt: "2027-02-28T14:59:59.999999Z",
        active: false,
        recruitingStartAt: "2026-08-10T00:00:00Z",
        recruitingEndAt: "2026-08-24T14:59:59.999999Z",
        canEdit: true,
        canEditRecruitingStart: false,
        canEditParts: true,
        canDeleteParts: false,
        canDelete: false,
        parts: [{ partId: "7", name: "PM" }],
      }),
    ).toEqual({
      id: "12",
      generation: "12",
      startDate: "2026-09-01",
      startTime: "00:00",
      endDate: "2027-02-28",
      endTime: "23:59",
      active: false,
      recruitingStartDate: "2026-08-10",
      recruitingStartTime: "09:00",
      recruitingEndDate: "2026-08-24",
      recruitingEndTime: "23:59",
      canEdit: true,
      canEditRecruitingStart: false,
      canEditParts: true,
      canDeleteParts: false,
      canDelete: false,
      parts: [{ partId: "7", name: "PM" }],
    })
  })

  it("공식 리크루팅 시각이 null이면 상세의 기간 칸을 빈 문자열로 바꾼다", () => {
    const detail = toGenerationDetail({
      gisuId: "12",
      generation: "12",
      startAt: "2026-08-31T15:00:00Z",
      endAt: "2027-02-28T14:59:59.999999Z",
      active: false,
      recruitingStartAt: null,
      recruitingEndAt: null,
      canEdit: true,
      canEditRecruitingStart: true,
      canEditParts: true,
      canDeleteParts: false,
      canDelete: true,
      parts: [],
    })

    expect(detail).toMatchObject({
      recruitingStartDate: "",
      recruitingStartTime: "",
      recruitingEndDate: "",
      recruitingEndTime: "",
    })
  })

  describe("공식 리크루팅 기간 25일 제한", () => {
    // 한국 날짜로 시작일과 종료일을 포함해 최대 25일이다 (날짜 차이 24일까지)
    it.each([
      ["같은 날", "2026-03-01", "2026-03-01", true],
      ["포함 25일", "2026-03-01", "2026-03-25", true],
      ["포함 26일", "2026-03-01", "2026-03-26", false],
      ["2월 말 포함 25일", "2027-02-04", "2027-02-28", true],
      ["2월 말 포함 26일", "2027-02-03", "2027-02-28", false],
      ["윤년 2월 포함 25일", "2028-02-05", "2028-02-29", true],
      ["윤년 2월 포함 26일", "2028-02-04", "2028-02-29", false],
      ["연말을 넘는 포함 25일", "2026-12-20", "2027-01-13", true],
      ["연말을 넘는 포함 26일", "2026-12-20", "2027-01-14", false],
    ])("%s (%s ~ %s)이면 %s이다", (_label, start, end, expected) => {
      expect(isWithinMaxRecruitingDays(start, end)).toBe(expected)
    })
  })

  it("활동 종료 시각(KST 59.999초)에 도달한 기수를 과거 기수로 판별한다", () => {
    const period = { endDate: "2026-08-31", endTime: "23:59" }
    const endMs = Date.parse("2026-08-31T14:59:59.999Z")

    expect(isGenerationEnded(period, endMs - 1)).toBe(false)
    expect(isGenerationEnded(period, endMs)).toBe(true)
    expect(isGenerationEnded(period, endMs + 60_000)).toBe(true)
  })

  describe("새 기수를 만들 수 있는 시점", () => {
    const CURRENT: Generation = {
      id: "11",
      generation: "11",
      startDate: "2026-03-01",
      startTime: "00:00",
      endDate: "2026-08-31",
      endTime: "23:59",
      active: true,
    }
    // 2026-08-31의 50일 전은 2026-07-12이다
    const openMs = Date.parse("2026-07-12T00:00:00+09:00")

    it("현재 기수 종료일 50일 전 0시(한국 시간)부터 만들 수 있다", () => {
      expect(canCreateNextGeneration([CURRENT], openMs - 1)).toBe(false)
      expect(canCreateNextGeneration([CURRENT], openMs)).toBe(true)
    })

    it("현재 기수가 아닌 기수의 종료일은 보지 않는다", () => {
      const next = {
        ...CURRENT,
        id: "12",
        endDate: "2027-02-28",
        active: false,
      }

      expect(canCreateNextGeneration([next, CURRENT], openMs)).toBe(true)
    })

    it("현재 기수가 없으면 만들 수 있다", () => {
      expect(canCreateNextGeneration([], openMs - 1)).toBe(true)
      expect(
        canCreateNextGeneration([{ ...CURRENT, active: false }], openMs - 1),
      ).toBe(true)
    })
  })
})
