import {
  type CurriculumDetailResponse,
  type CurriculumMissionResponse,
  type CurriculumSummaryResponse,
  type CurriculumWeekResponse,
  type CurriculumWeekSummaryResponse,
  type CurriculumWorkbookResponse,
} from "./curriculum.types"

const MOCK_WEEK_START_AT = "2026-08-31T15:00:00Z"
const MOCK_WEEK_END_AT = "2027-02-27T14:59:59.999999Z"
const MOCK_CURRICULUM_NOT_FOUND_MESSAGE = "커리큘럼을 찾을 수 없어요."

function mission(missionId: string, title: string): CurriculumMissionResponse {
  return {
    missionId,
    title,
    description: null,
    missionType: "PLAIN",
    necessary: true,
  }
}

function workbook(
  workbookId: string,
  title: string,
  missions: CurriculumMissionResponse[],
): CurriculumWorkbookResponse {
  return {
    workbookId,
    title,
    description: null,
    url: null,
    content: null,
    type: "MAIN",
    status: "RELEASED",
    missions,
  }
}

function week(
  weekId: string,
  weekNo: number,
  title: string,
  workbooks: CurriculumWorkbookResponse[],
): CurriculumWeekResponse {
  return {
    weekId,
    weekNo: String(weekNo),
    extra: false,
    title,
    startAt: MOCK_WEEK_START_AT,
    endAt: MOCK_WEEK_END_AT,
    workbooks,
  }
}

const MOCK_CURRICULUMS: readonly CurriculumDetailResponse[] = [
  {
    curriculumId: "3",
    part: "DESIGN",
    title: "디자인 커리큘럼",
    weeks: [
      week("31", 1, "오토레이아웃 익히기", [
        workbook("311", "Hug, Fill, Fixed 개념 익히기", [
          mission("3111", "Frame 개념 알기"),
          mission("3112", "활용 예시 및 주의사항 알기"),
          mission("3113", "원리 복습 및 단축키 알기"),
        ]),
        workbook("312", "간격과 정렬 다루기", [
          mission("3121", "Gap과 Padding 구분하기"),
          mission("3122", "정렬 기준 바꿔 보기"),
        ]),
      ]),
      week("32", 2, "컴포넌트 만들기", [
        workbook("321", "Variant 설계하기", [
          mission("3211", "속성 이름 정하기"),
          mission("3212", "상태별 Variant 만들기"),
          mission("3213", "인스턴스에서 속성 바꿔 보기"),
        ]),
      ]),
    ],
  },
]

function countMissions(workbooks: readonly CurriculumWorkbookResponse[]) {
  return workbooks.reduce((total, item) => total + item.missions.length, 0)
}

function toWeekSummary(
  item: CurriculumWeekResponse,
): CurriculumWeekSummaryResponse {
  return {
    weekId: item.weekId,
    weekNo: item.weekNo,
    extra: item.extra,
    title: item.title,
    workbookCount: String(item.workbooks.length),
    missionCount: String(countMissions(item.workbooks)),
  }
}

function toSummary(
  curriculum: CurriculumDetailResponse,
): CurriculumSummaryResponse {
  const workbooks = curriculum.weeks.flatMap((item) => item.workbooks)
  return {
    curriculumId: curriculum.curriculumId,
    part: curriculum.part,
    title: curriculum.title,
    workbookCount: String(workbooks.length),
    missionCount: String(countMissions(workbooks)),
    weeks: curriculum.weeks.map(toWeekSummary),
  }
}

export function createMockCurriculumList(): CurriculumSummaryResponse[] {
  return MOCK_CURRICULUMS.map(toSummary)
}

export function createMockCurriculumDetail(
  curriculumId: string,
): CurriculumDetailResponse {
  const curriculum = MOCK_CURRICULUMS.find(
    (item) => item.curriculumId === curriculumId,
  )
  if (!curriculum) throw new Error(MOCK_CURRICULUM_NOT_FOUND_MESSAGE)
  return curriculum
}
