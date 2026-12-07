import { describe, expect, it } from "vitest"

import { withTopicParticle } from "./topicParticle"

describe("withTopicParticle", () => {
  it.each([
    ["수달", "수달은"],
    ["디자인", "디자인은"],
    ["기획", "기획은"],
    ["서버", "서버는"],
    ["PM", "PM은"],
    ["Web PE", "Web PE는"],
    ["Mobile PE", "Mobile PE는"],
    ["iOS", "iOS는"],
    ["Design", "Design은"],
    ["Web", "Web은"],
    ["Spring", "Spring은"],
    ["Android", "Android는"],
    ["Node.js", "Node.js는"],
    ["11기", "11기는"],
    ["11", "11은"],
    ["2", "2는"],
  ])("%s 뒤에는 %s처럼 붙는다", (word, expected) => {
    expect(withTopicParticle(word)).toBe(expected)
  })
})
