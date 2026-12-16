import {
  type ActivityPartCurriculumItemResponse,
  type ActivityPartCurriculumPublicationResponse,
  type ActivityPartCurriculumResponse,
  type ActivityPartCurriculumWorkbookResponse,
  type PublishActivityPartCurriculumRequest,
  type ReplaceActivityPartCurriculumRequest,
} from "./curriculum.types"

const MOCK_SEED_UPDATED_AT = "2026-07-03T17:48:00Z"
const MOCK_SEED_REVISION = "seed"
const KOREA_OFFSET_MS = 9 * 60 * 60 * 1000
const DAY_MS = 24 * 60 * 60 * 1000

export const MOCK_CURRICULUM_STALE_MESSAGE =
  "커리큘럼이 변경됐어요. 다시 조회한 뒤 저장해주세요."
export const MOCK_CURRICULUM_INVALID_MESSAGE =
  "저장한 커리큘럼과 워크북, 미션의 이름을 확인해주세요."

export class MockCurriculumRequestError extends Error {
  readonly isAxiosError = true
  readonly response: { status: number; data: { code: string; message: string } }

  constructor(status: number, code: string, message: string) {
    super(message)
    this.response = { status, data: { code, message } }
  }
}

interface MockDraft {
  revision: string
  updatedAt: string | null
  curriculums: ActivityPartCurriculumItemResponse[]
}

interface MockPartState {
  draft: MockDraft
  currentPublication: ActivityPartCurriculumPublicationResponse | null
  pendingPublication: ActivityPartCurriculumPublicationResponse | null
}

function workbook(
  workbookId: string,
  title: string,
  missionTitles: readonly string[],
): ActivityPartCurriculumWorkbookResponse {
  return {
    workbookId,
    title,
    missions: missionTitles.map((missionTitle, index) => ({
      missionId: `${workbookId}-m${index + 1}`,
      title: missionTitle,
    })),
  }
}

function curriculum(
  curriculumId: string,
  title: string,
  workbooks: ActivityPartCurriculumWorkbookResponse[],
): ActivityPartCurriculumItemResponse {
  return {
    curriculumId,
    title,
    workbookCount: workbooks.length,
    missionCount: workbooks.reduce(
      (total, item) => total + item.missions.length,
      0,
    ),
    workbooks,
  }
}

function createSeedCurriculums(): ActivityPartCurriculumItemResponse[] {
  return [
    curriculum("mock-c1", "주니어 커리큘럼", [
      workbook("mock-c1-w1", "Hug, Fill, Fixed 개념 익히기", [
        "Frame 개념 알기",
        "활용 예시 및 주의사항 알기",
        "원리 복습 및 단축키 알기",
      ]),
      workbook("mock-c1-w2", "간격과 정렬 다루기", [
        "Gap과 Padding 구분하기",
        "정렬 기준 바꿔 보기",
      ]),
    ]),
    curriculum("mock-c2", "시니어 커리큘럼", [
      workbook("mock-c2-w1", "Variant 설계하기", [
        "속성 이름 정하기",
        "상태별 Variant 만들기",
        "인스턴스에서 속성 바꿔 보기",
      ]),
    ]),
  ]
}

const mockParts = new Map<string, MockPartState>()

function partKey(gisuId: string, partId: string) {
  return `${gisuId}:${partId}`
}

function readPart(gisuId: string, partId: string): MockPartState {
  const key = partKey(gisuId, partId)
  const existing = mockParts.get(key)
  if (existing) return existing
  const created: MockPartState = {
    draft: {
      revision: MOCK_SEED_REVISION,
      updatedAt: MOCK_SEED_UPDATED_AT,
      curriculums: createSeedCurriculums(),
    },
    currentPublication: null,
    pendingPublication: null,
  }
  mockParts.set(key, created)
  return created
}

function applyEffectivePublication(state: MockPartState) {
  const pending = state.pendingPublication
  if (pending === null || Date.parse(pending.effectiveAt) > Date.now()) return
  state.currentPublication = pending
  state.pendingPublication = null
}

function toResponse(
  partId: string,
  state: MockPartState,
): ActivityPartCurriculumResponse {
  applyEffectivePublication(state)
  return {
    partId,
    partName: partId,
    revision: state.draft.revision,
    updatedAt: state.draft.updatedAt,
    canEdit: true,
    currentPublication: state.currentPublication,
    pendingPublication: state.pendingPublication,
    curriculums: structuredClone(state.draft.curriculums),
  }
}

function createId() {
  return crypto.randomUUID()
}

function staleError() {
  return new MockCurriculumRequestError(
    409,
    "CURRICULUM-0040",
    MOCK_CURRICULUM_STALE_MESSAGE,
  )
}

export function getMockPartCurriculum(
  gisuId: string,
  partId: string,
): ActivityPartCurriculumResponse {
  return toResponse(partId, readPart(gisuId, partId))
}

export function replaceMockPartCurriculum(
  gisuId: string,
  partId: string,
  request: ReplaceActivityPartCurriculumRequest,
): ActivityPartCurriculumResponse {
  const state = readPart(gisuId, partId)
  if (state.draft.revision !== request.revision) throw staleError()
  state.draft = {
    revision: createId(),
    updatedAt: new Date().toISOString(),
    curriculums: request.curriculums.map((item) =>
      curriculum(
        item.curriculumId ?? createId(),
        item.title,
        item.workbooks.map((workbookItem) => ({
          workbookId: workbookItem.workbookId ?? createId(),
          title: workbookItem.title,
          missions: workbookItem.missions.map((mission) => ({
            missionId: mission.missionId ?? createId(),
            title: mission.title,
          })),
        })),
      ),
    ),
  }
  return toResponse(partId, state)
}

function hasMissingTitle(
  curriculums: readonly ActivityPartCurriculumItemResponse[],
) {
  return curriculums.some(
    (item) =>
      item.title.trim() === "" ||
      item.workbooks.some(
        (workbookItem) =>
          workbookItem.title.trim() === "" ||
          workbookItem.missions.some((mission) => mission.title.trim() === ""),
      ),
  )
}

function nextKoreaMidnight(now: number) {
  const koreaDay = Math.floor((now + KOREA_OFFSET_MS) / DAY_MS)
  return new Date((koreaDay + 1) * DAY_MS - KOREA_OFFSET_MS).toISOString()
}

export function publishMockPartCurriculum(
  gisuId: string,
  partId: string,
  request: PublishActivityPartCurriculumRequest,
): ActivityPartCurriculumPublicationResponse {
  const state = readPart(gisuId, partId)
  applyEffectivePublication(state)
  const samePublication = [
    state.pendingPublication,
    state.currentPublication,
  ].find((publication) => publication?.revision === request.revision)
  if (samePublication) return samePublication
  if (state.draft.revision !== request.revision) throw staleError()
  if (
    state.draft.updatedAt === null ||
    hasMissingTitle(state.draft.curriculums)
  )
    throw new MockCurriculumRequestError(
      400,
      "CURRICULUM-0041",
      MOCK_CURRICULUM_INVALID_MESSAGE,
    )
  const now = Date.now()
  const publication: ActivityPartCurriculumPublicationResponse = {
    revision: state.draft.revision,
    updatedAt: state.draft.updatedAt,
    requestedAt: new Date(now).toISOString(),
    effectiveAt: nextKoreaMidnight(now),
  }
  state.pendingPublication = publication
  return publication
}

export function resetMockPartCurriculums() {
  mockParts.clear()
}
