import { type GenerationFormValues } from "../-components/generationForm"

// 기수 조회·수정·삭제 API가 아직 없어 화면 흐름만 mock으로 연결한다.
// API가 생기면 이 파일의 함수만 실제 요청으로 바꾼다

// 마지막 기수. 기수 입력칸 아래 안내("현재 마지막 기수는 11기예요.")에 쓴다
export const SAMPLE_LAST_GENERATION = "11"

// 활동 기간은 화면 확인용 예시 값이다
export function getSampleGeneration(generation: string): GenerationFormValues {
  return {
    generation,
    startDate: "2026-03-01",
    startTime: "00:00",
    endDate: "2026-08-31",
    endTime: "23:59",
  }
}

export async function updateGeneration(
  _generationId: string,
  _values: GenerationFormValues,
): Promise<void> {}

export async function deleteGeneration(_generationId: string): Promise<void> {}

// 삭제 토스트의 "되돌리기"에서 부른다
export async function restoreGeneration(_generationId: string): Promise<void> {}
