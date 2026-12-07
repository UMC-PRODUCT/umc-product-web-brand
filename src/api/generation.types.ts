// 기수 응답 타입. 런타임 코드를 두지 않는다 (member.types.ts와 같은 이유)
// 기수 API가 아직 없어 화면 폼과 같은 모양으로 둔다. API가 나오면 서버 DTO에 맞춰 바꾼다

// 기수를 만들거나 고칠 때 보내는 값. 날짜는 2026-03-01, 시간은 09:00 형식이다
export interface GenerationInput {
  // 기수 번호 ("11")
  generation: string
  startDate: string
  startTime: string
  endDate: string
  endTime: string
}

export interface Generation extends GenerationInput {
  id: string
}
