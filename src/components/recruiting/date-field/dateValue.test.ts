import { describe, expect, it } from "vitest"

import {
  caretAfterFormat,
  formatDate,
  formatDateInput,
  isCompleteDateText,
  isFutureDate,
  isPartialDateText,
  isSelectableDateText,
  parseDateText,
} from "./dateValue"

describe("caretAfterFormat", () => {
  it.each([
    // 커서 앞 숫자 개수를 지키고, 새로 생긴 하이픈 뒤로 넘긴다
    ["200-12-20", 3, 3],
    ["20041", 5, 6],
    ["2004-122", 8, 9],
    // 하이픈만 지우면 하이픈 앞에 남아 다음 Backspace가 숫자를 지운다
    ["200412-20", 4, 4],
    ["2004-12-201", 11, 10],
  ])("%s의 %i번째 커서는 %i로 간다", (raw, caret, expected) => {
    expect(caretAfterFormat(raw, caret)).toBe(expected)
  })
})

describe("formatDateInput", () => {
  it.each([
    ["", ""],
    ["2", "2"],
    ["2004", "2004"],
    ["20041", "2004-1"],
    ["200412", "2004-12"],
    ["2004122", "2004-12-2"],
    ["20041220", "2004-12-20"],
  ])("%s는 %s로 맞춘다", (raw, expected) => {
    expect(formatDateInput(raw)).toBe(expected)
  })

  it("숫자가 아닌 글자는 버리고 여덟 자리까지만 남긴다", () => {
    expect(formatDateInput("2004.12.20")).toBe("2004-12-20")
    expect(formatDateInput("2004-12-20-99")).toBe("2004-12-20")
    expect(formatDateInput("abc")).toBe("")
  })

  it("하이픈 바로 뒤에서 지워도 하이픈이 다시 붙어 멈추지 않는다", () => {
    // "2004-1"에서 1을 지우면 "2004-", 하이픈을 지우면 "2004"
    expect(formatDateInput("2004-")).toBe("2004")
    expect(formatDateInput("2004")).toBe("2004")
    expect(formatDateInput("2004-12-")).toBe("2004-12")
  })
})

describe("parseDateText", () => {
  it("로컬 시간의 Date로 읽는다", () => {
    const date = parseDateText("2004-12-20")

    expect(date?.getFullYear()).toBe(2004)
    expect(date?.getMonth()).toBe(11)
    expect(date?.getDate()).toBe(20)
    expect(date?.getHours()).toBe(0)
  })

  it("윤일은 윤년에만 받는다", () => {
    expect(parseDateText("2024-02-29")).not.toBeNull()
    expect(parseDateText("2023-02-29")).toBeNull()
  })

  it.each([
    "2025-02-30",
    "2025-13-01",
    "2025-00-10",
    "2025-04-31",
    "2025-1-1",
    "2025-12",
    "",
    "20251220",
    "2025/12/20",
    "abcd-ef-gh",
    "1899-12-31",
    "0099-01-01",
  ])("%s는 읽지 않는다", (text) => {
    expect(parseDateText(text)).toBeNull()
  })

  it("1900년 1월 1일부터 받는다", () => {
    expect(parseDateText("1900-01-01")).not.toBeNull()
  })
})

describe("formatDate", () => {
  it("연월일을 0으로 채워 쓴다", () => {
    expect(formatDate(new Date(2004, 0, 5))).toBe("2004-01-05")
    expect(formatDate(new Date(2026, 11, 19, 23, 59))).toBe("2026-12-19")
  })

  it("parseDateText와 서로 되돌릴 수 있다", () => {
    const date = parseDateText("1999-03-07")

    expect(date && formatDate(date)).toBe("1999-03-07")
  })
})

describe("isFutureDate", () => {
  const today = new Date(2026, 11, 19, 15, 30)

  it("오늘은 미래가 아니다. 시각은 보지 않는다", () => {
    expect(isFutureDate(new Date(2026, 11, 19, 0, 0), today)).toBe(false)
    expect(isFutureDate(new Date(2026, 11, 19, 23, 59), today)).toBe(false)
  })

  it("내일부터 미래다", () => {
    expect(isFutureDate(new Date(2026, 11, 20), today)).toBe(true)
    expect(isFutureDate(new Date(2027, 0, 1), today)).toBe(true)
  })

  it("어제와 지난해는 미래가 아니다", () => {
    expect(isFutureDate(new Date(2026, 11, 18), today)).toBe(false)
    expect(isFutureDate(new Date(2025, 11, 31), today)).toBe(false)
  })
})

describe("글자 모양 판별", () => {
  it("완성된 글자와 덜 쓴 글자를 가른다", () => {
    expect(isCompleteDateText("2004-12-20")).toBe(true)
    expect(isCompleteDateText("2004-12-2")).toBe(false)
    expect(isPartialDateText("")).toBe(false)
    expect(isPartialDateText("2004-1")).toBe(true)
    expect(isPartialDateText("2004-12-20")).toBe(false)
  })

  it("isSelectableDateText는 있는 날짜이고 오늘까지인 글자만 받는다", () => {
    const today = new Date(2026, 11, 19)

    expect(isSelectableDateText("2026-12-19", today)).toBe(true)
    expect(isSelectableDateText("2004-12-20", today)).toBe(true)
    expect(isSelectableDateText("2026-12-20", today)).toBe(false)
    expect(isSelectableDateText("2025-02-30", today)).toBe(false)
    expect(isSelectableDateText("2004-12", today)).toBe(false)
    expect(isSelectableDateText("", today)).toBe(false)
  })
})
