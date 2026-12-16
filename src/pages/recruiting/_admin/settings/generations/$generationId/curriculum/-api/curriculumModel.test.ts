import { describe, expect, it } from "vitest"

import { type ActivityPartCurriculumItemResponse } from "@/api/curriculum.types"

import { type Curriculum } from "../-components/curriculumTypes"
import {
  assignServerIds,
  toCurriculumRequests,
  toCurriculums,
} from "./curriculumModel"

const SAVED: ActivityPartCurriculumItemResponse[] = [
  {
    curriculumId: "c1",
    title: "주니어",
    workbookCount: 1,
    missionCount: 1,
    workbooks: [
      {
        workbookId: "w1",
        title: "워크북",
        missions: [{ missionId: "m1", title: "미션" }],
      },
    ],
  },
]

const LOCAL: Curriculum[] = [
  {
    id: "local-c",
    serverId: null,
    title: "주니어",
    workbooks: [
      {
        id: "local-w",
        serverId: null,
        title: "워크북",
        missions: [{ id: "local-m", serverId: null, title: "미션" }],
      },
    ],
  },
]

describe("curriculumModel", () => {
  it("응답의 id를 화면 id와 서버 id로 함께 쓴다", () => {
    const [curriculum] = toCurriculums(SAVED)

    expect(curriculum?.id).toBe("c1")
    expect(curriculum?.serverId).toBe("c1")
    expect(curriculum?.workbooks[0]?.missions[0]?.serverId).toBe("m1")
  })

  it("새 항목은 id 없이 요청한다", () => {
    expect(toCurriculumRequests(LOCAL)).toEqual([
      {
        curriculumId: null,
        title: "주니어",
        workbooks: [
          {
            workbookId: null,
            title: "워크북",
            missions: [{ missionId: null, title: "미션" }],
          },
        ],
      },
    ])
  })

  it("저장 뒤 받은 id를 화면 id는 그대로 둔 채 붙인다", () => {
    const [curriculum] = assignServerIds(LOCAL, LOCAL, SAVED)

    expect(curriculum?.id).toBe("local-c")
    expect(curriculum?.serverId).toBe("c1")
    expect(curriculum?.workbooks[0]?.serverId).toBe("w1")
    expect(curriculum?.workbooks[0]?.missions[0]?.serverId).toBe("m1")
  })

  it("저장하는 동안 추가한 항목은 서버 id 없이 남긴다", () => {
    const added: Curriculum = {
      id: "added",
      serverId: null,
      title: "",
      workbooks: [],
    }

    const result = assignServerIds([...LOCAL, added], LOCAL, SAVED)

    expect(result[1]?.serverId).toBeNull()
  })
})
