import { describe, expect, it } from "vitest"

import {
  buildInterviewScheduleGrid,
  formatSlotLabel,
  sortSlots,
} from "./interviewSlots"

// 한국 시간 2026-10-24 09:00 = 2026-10-24T00:00:00Z
function kstSlots(date: string, times: string[]): string[] {
  return times.map((time) => `${date}T${time}:00+09:00`)
}

const SLOTS = [
  ...kstSlots("2026-10-24", ["09:00", "09:30", "19:30"]),
  ...kstSlots("2026-10-25", ["10:00"]),
]

describe("buildInterviewScheduleGrid", () => {
  it("날짜 열을 한국 시간 기준으로 만든다", () => {
    const grid = buildInterviewScheduleGrid(SLOTS)

    expect(grid.days).toEqual([
      { key: "2026-10-24", label: "10월 24일 토" },
      { key: "2026-10-25", label: "10월 25일 일" },
    ])
  })

  it("UTC로 전날 15시인 시각도 한국 날짜로 묶는다", () => {
    const grid = buildInterviewScheduleGrid(["2026-10-23T15:00:00Z"])

    expect(grid.days).toEqual([{ key: "2026-10-24", label: "10월 24일 토" }])
    expect(grid.cell("2026-10-24", "00:00")).toBe("2026-10-23T15:00:00Z")
  })

  it("시간 행은 09:00부터 20:00까지 30분 22칸이고 라벨은 실제 30분 범위다", () => {
    const { rows } = buildInterviewScheduleGrid(SLOTS)

    expect(rows).toHaveLength(22)
    expect(rows[0]).toEqual({ start: "09:00", label: "09:00 ~ 09:30" })
    expect(rows[4]).toEqual({ start: "11:00", label: "11:00 ~ 11:30" })
    expect(rows[21]).toEqual({ start: "19:30", label: "19:30 ~ 20:00" })
  })

  it("면접 칸에 있는 시간만 칸 값을 돌려준다", () => {
    const grid = buildInterviewScheduleGrid(SLOTS)

    expect(grid.cell("2026-10-24", "09:00")).toBe(SLOTS[0])
    expect(grid.cell("2026-10-25", "10:00")).toBe(SLOTS[3])
    expect(grid.cell("2026-10-25", "09:00")).toBeNull()
    expect(grid.cell("2026-10-26", "09:00")).toBeNull()
  })

  it("기본 범위 밖의 칸이 있으면 행을 넓힌다", () => {
    const grid = buildInterviewScheduleGrid(
      kstSlots("2026-10-24", ["08:30", "20:00"]),
    )

    expect(grid.rows[0]?.start).toBe("08:30")
    expect(grid.rows.at(-1)?.start).toBe("20:00")
    expect(grid.cell("2026-10-24", "20:00")).not.toBeNull()
  })

  it("면접이 없으면 날짜 열이 없다", () => {
    const grid = buildInterviewScheduleGrid([])

    expect(grid.days).toEqual([])
    expect(grid.rows).toHaveLength(22)
  })
})

describe("sortSlots", () => {
  it("시간순으로 정렬한 새 배열을 돌려준다", () => {
    const input = [SLOTS[3] ?? "", SLOTS[1] ?? "", SLOTS[0] ?? ""]
    const sorted = sortSlots(input)

    expect(sorted).toEqual([SLOTS[0], SLOTS[1], SLOTS[3]])
    expect(input[0]).toBe(SLOTS[3])
  })
})

describe("formatSlotLabel", () => {
  it("날짜와 30분 범위를 읽기 쉬운 문장으로 만든다", () => {
    expect(formatSlotLabel("2026-10-24T09:00:00+09:00")).toBe(
      "10월 24일 토 09:00 ~ 09:30",
    )
  })
})
