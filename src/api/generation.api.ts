import { type Generation, type GenerationInput } from "./generation.types"

// 기수 조회·생성·수정·삭제 API가 아직 없어 화면 흐름만 mock으로 연결한다.
// API가 생기면 ENDPOINTS에 경로를 추가하고 이 파일의 함수만 실제 요청으로 바꾼다.
// 처음 목록의 id는 기수 번호와 같고, 새로 만든 기수는 번호와 상관없는 id를 받는다.
// 기수 번호는 수정할 수 있어 id로 쓰면 수정 뒤 만든 기수와 id가 겹친다. 실제 id(gisuId)와도 이어지지 않는다

// 화면 확인용 예시 값. 상반기 기수는 3~8월, 하반기 기수는 9월~다음 해 2월로 둔다
function createSampleGeneration(generation: number): Generation {
  const year = 2021 + Math.floor((generation - 1) / 2)
  const isFirstHalf = generation % 2 === 1
  return {
    id: String(generation),
    generation: String(generation),
    startDate: isFirstHalf ? `${year}-03-01` : `${year}-09-01`,
    startTime: "00:00",
    endDate: isFirstHalf ? `${year}-08-31` : `${year + 1}-02-28`,
    endTime: "23:59",
  }
}

// 생성·삭제가 목록에 바로 보이도록 모듈 안에 들고 있는다. 새로고침하면 처음 값으로 돌아간다
let sampleGenerations: Generation[] = Array.from({ length: 11 }, (_, index) =>
  createSampleGeneration(11 - index),
)
let removedGenerations: Generation[] = []
let createdCount = 0

// 기수 관리 화면이 목록에 없는 기수(내 정보의 현재 기수 등)를 열 때 쓰는 예시 값
export function getSampleGeneration(generation: string): GenerationInput {
  return { ...createSampleGeneration(Number(generation) || 1), generation }
}

export class GenerationCreateError extends Error {}
export class GenerationUpdateError extends Error {}

// 서버가 거절하는 경우(이미 있는 기수 번호)를 mock에서는 같은 기수 번호로 흉내 낸다. exceptId는 수정 중인 자기 자신
function hasGeneration(generation: string, exceptId?: string): boolean {
  return sampleGenerations.some(
    (item) => item.generation === generation && item.id !== exceptId,
  )
}

export const generationApi = {
  // 최근 기수부터
  list: async (): Promise<Generation[]> =>
    [...sampleGenerations].sort(
      (a, b) => Number(b.generation) - Number(a.generation),
    ),

  create: async (input: GenerationInput): Promise<Generation> => {
    if (hasGeneration(input.generation))
      throw new GenerationCreateError("이미 있는 기수예요.")
    createdCount += 1
    const created = { ...input, id: `created-${createdCount}` }
    sampleGenerations = [...sampleGenerations, created]
    return created
  },

  // 목록에 없는 기수(예시 값으로 보여 준 기수)는 저장할 곳이 없어 실패로 돌려준다
  update: async (id: string, input: GenerationInput): Promise<void> => {
    if (!sampleGenerations.some((item) => item.id === id))
      throw new GenerationUpdateError("없는 기수예요.")
    if (hasGeneration(input.generation, id))
      throw new GenerationUpdateError("이미 있는 기수예요.")
    sampleGenerations = sampleGenerations.map((item) =>
      item.id === id ? { ...input, id } : item,
    )
  },

  remove: async (id: string): Promise<void> => {
    removedGenerations = [
      ...removedGenerations,
      ...sampleGenerations.filter((item) => item.id === id),
    ]
    sampleGenerations = sampleGenerations.filter((item) => item.id !== id)
  },

  // 삭제 토스트의 "되돌리기"에서 부른다
  restore: async (id: string): Promise<void> => {
    const restored = removedGenerations.filter((item) => item.id === id)
    removedGenerations = removedGenerations.filter((item) => item.id !== id)
    sampleGenerations = [...sampleGenerations, ...restored]
  },
}
