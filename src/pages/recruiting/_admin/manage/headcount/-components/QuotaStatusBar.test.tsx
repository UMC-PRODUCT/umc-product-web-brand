import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { QuotaStatusBar } from "./QuotaStatusBar"
import { formatUpdatedAt } from "./UpdatedAtLabel"

const UPDATED_AT = new Date(2026, 10, 6, 9, 5)

describe("formatUpdatedAt", () => {
  it("연도 두 자리와 24시간 시각으로 쓴다", () => {
    expect(formatUpdatedAt(UPDATED_AT)).toBe("26-11-06 09:05")
  })
})

describe("QuotaStatusBar", () => {
  it.each([
    ["unset", "TO 설정 전"],
    ["auto", "자동 배정 중"],
    ["manual", "임의 배정 중"],
  ] as const)("%s 상태는 %s로 보여 준다", (status, label) => {
    render(<QuotaStatusBar status={status} updatedAt={UPDATED_AT} />)

    expect(screen.getByText(label)).toBeInTheDocument()
    expect(screen.getByText("26-11-06 09:05")).toBeInTheDocument()
  })
})
