// 기수 API 요청·응답 타입과 화면 폼 타입. 런타임 코드를 두지 않는다 (member.types.ts와 같은 이유)

// GET·POST /api/v2/recruiting/admin/gisus 응답 항목 (RecruitingGisuV2Response).
// 서버의 Long은 문자열로, startAt·endAt은 Java Instant(ISO 시각 문자열)로 온다
export interface RecruitingGisuV2Response {
  gisuId: string
  generation: string
  startAt: string
  endAt: string
  active: boolean
}

// POST /api/v2/recruiting/admin/gisus 요청 본문 (CreateRecruitingGisuV2Request)
export interface CreateRecruitingGisuV2Request {
  generation: number
  startAt: string
  endAt: string
}

// 화면에서 기수를 만들거나 고칠 때 쓰는 값. 날짜는 2026-03-01, 시간은 09:00 형식이다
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
