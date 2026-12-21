import { describe, expect, it } from "vitest"

import { getRecruitedTracks } from "./noticePart"

describe("getRecruitedTracks", () => {
  it("공고의 모집 파트를 PM, Design, Web PE, Mobile PE 순서로 돌려준다", () => {
    expect(
      getRecruitedTracks(["mobile-pe", "pm", "web-pe", "design"], "DESIGN"),
    ).toEqual([
      "PLAN",
      "DESIGN",
      "WEB_PRODUCT_ENGINEER",
      "MOBILE_PRODUCT_ENGINEER",
    ])
  })

  it("지원한 파트는 모집 파트에 없어도 포함하고, 모집 파트를 모르면 지원한 파트만 돌려준다", () => {
    expect(getRecruitedTracks(["pm"], "DESIGN")).toEqual(["PLAN", "DESIGN"])
    expect(getRecruitedTracks([], "WEB_PRODUCT_ENGINEER")).toEqual([
      "WEB_PRODUCT_ENGINEER",
    ])
    expect(getRecruitedTracks([], "INFRA_PLUS")).toEqual(["INFRA_PLUS"])
  })
})
