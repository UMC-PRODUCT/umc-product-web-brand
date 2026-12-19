import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { ApplicationFormHeader, stripSchoolName } from "./ApplicationFormHeader"

describe("stripSchoolName", () => {
  it("제목이 학교 이름과 공백으로 시작하면 앞에서 뗀다", () => {
    expect(
      stripSchoolName(
        "한양대학교 ERICA UMC 11기 정규 모집",
        "한양대학교 ERICA",
      ),
    ).toBe("UMC 11기 정규 모집")
  })

  it("학교 이름이 없으면 제목을 그대로 둔다", () => {
    expect(stripSchoolName("한양대학교 ERICA UMC 11기 정규 모집")).toBe(
      "한양대학교 ERICA UMC 11기 정규 모집",
    )
    expect(stripSchoolName("한양대학교 ERICA UMC 11기 정규 모집", "")).toBe(
      "한양대학교 ERICA UMC 11기 정규 모집",
    )
  })

  it("제목이 학교 이름으로 시작하지 않으면 그대로 둔다", () => {
    expect(stripSchoolName("UMC 11기 정규 모집", "한양대학교 ERICA")).toBe(
      "UMC 11기 정규 모집",
    )
  })

  it("학교 이름 바로 뒤에 공백이 아닌 글자가 이어지면 떼지 않는다", () => {
    expect(stripSchoolName("한양대학교 ERICA2 모집", "한양대학교 ERICA")).toBe(
      "한양대학교 ERICA2 모집",
    )
  })

  it("제목이 학교 이름뿐이면 비지 않게 그대로 둔다", () => {
    expect(stripSchoolName("한양대학교 ERICA ", "한양대학교 ERICA")).toBe(
      "한양대학교 ERICA ",
    )
  })

  it("학교 이름이 제목 중간에 있으면 떼지 않는다", () => {
    expect(
      stripSchoolName("UMC 한양대학교 ERICA 모집", "한양대학교 ERICA"),
    ).toBe("UMC 한양대학교 ERICA 모집")
  })
})

describe("ApplicationFormHeader", () => {
  const TITLE = "한양대학교 ERICA UMC 11기 정규 모집"

  it("공통 단계는 제목에서 학교 이름을 떼고 둘째 줄에 학교 이름을 둔다", () => {
    render(
      <ApplicationFormHeader schoolName="한양대학교 ERICA" title={TITLE} />,
    )

    expect(
      screen.getByRole("heading", { name: "UMC 11기 정규 모집" }),
    ).toBeInTheDocument()
    expect(screen.getByText("한양대학교 ERICA")).toBeInTheDocument()
  })

  it("파트 단계는 둘째 줄에 학교 이름과 파트를 함께 둔다", () => {
    render(
      <ApplicationFormHeader
        partLabel="Mobile PE"
        schoolName="한양대학교 ERICA"
        title={TITLE}
      />,
    )

    expect(screen.getByText("한양대학교 ERICA · Mobile PE")).toBeInTheDocument()
    expect(screen.queryByText(/Web PE/)).not.toBeInTheDocument()
  })

  it("학교 이름이 없으면 지금처럼 제목을 그대로 보여 준다", () => {
    render(<ApplicationFormHeader partLabel="PM" title={TITLE} />)

    expect(screen.getByRole("heading", { name: TITLE })).toBeInTheDocument()
    expect(screen.getByText("PM")).toBeInTheDocument()
  })
})
