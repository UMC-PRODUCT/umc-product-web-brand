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

// GET /api/v2/recruiting/admin/gisus/{gisuId} 응답 (RecruitingGisuDetailV2Response).
// canEdit은 운영 중인 기수면 false, canDelete는 활동 종료 시각이 지났으면 false다.
// 총괄·부총괄이 다른 사람이 만든 기수를 보면 둘 다 false(읽기 전용)로 온다
export interface RecruitingGisuDetailV2Response {
  gisuId: string
  generation: string
  startAt: string
  endAt: string
  active: boolean
  canEdit: boolean
  canDelete: boolean
}

// PATCH /api/v2/recruiting/admin/gisus/{gisuId} 요청 본문 (UpdateRecruitingGisuV2Request)
export interface UpdateRecruitingGisuV2Request {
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

// 기수 관리 화면이 쓰는 기수 상세. 수정·삭제 가능 여부는 서버 판단을 따른다
export interface GenerationDetail extends Generation {
  active: boolean
  canEdit: boolean
  canDelete: boolean
}
