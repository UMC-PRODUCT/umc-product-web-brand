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
  // 기수와 함께 등록할 활동 파트. 서버가 strip한 이름이 비었거나 겹치면 400 RECRUITING-0600이다
  parts?: Array<{ name: string }>
}

// 활동 파트 (RecruitingActivityPartResponse). partId는 서버의 Long이라 문자열로 온다
export interface RecruitingActivityPartResponse {
  partId: string
  name: string
}

// POST /api/v2/recruiting/admin/gisus 응답 (RecruitingGisuWithPartsV2Response)
export interface RecruitingGisuWithPartsV2Response
  extends RecruitingGisuV2Response {
  parts: RecruitingActivityPartResponse[]
}

// GET /api/v2/recruiting/admin/gisus/{gisuId} 응답 (RecruitingGisuDetailV2Response).
// canEdit은 운영 중인 기수면 false, canDelete는 활동 종료 시각이 지났으면 false다.
// canEditParts는 운영 중인 기수여도 관리 권한이 있으면 true다.
// 총괄·부총괄이 다른 사람이 만든 기수를 보면 모두 false(읽기 전용)로 온다.
// parts는 등록한 순서이고, 파트가 없는 기수는 빈 배열이다
export interface RecruitingGisuDetailV2Response {
  gisuId: string
  generation: string
  startAt: string
  endAt: string
  active: boolean
  canEdit: boolean
  canEditParts: boolean
  canDelete: boolean
  parts: RecruitingActivityPartResponse[]
}

// PATCH /api/v2/recruiting/admin/gisus/{gisuId} 요청 본문 (UpdateRecruitingGisuV2Request)
// 운영 중인 기수는 parts만 보내야 한다. 기수 정보 칸이 하나라도 있거나 parts가 비면
// 409 ORGANIZATION-0101이다. parts는 이미 있는 파트의 이름만 바꾼다
export interface UpdateRecruitingGisuV2Request {
  generation?: number
  startAt?: string
  endAt?: string
  parts?: Array<{ partId: number; name: string }>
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
  // 서버가 현재 기수로 정한 기수인지
  active: boolean
}

// 화면이 쓰는 활동 파트
export interface GenerationActivityPart {
  partId: string
  name: string
}

// 새 기수 생성 값. parts는 활동 파트 이름 목록이다
export interface GenerationCreateInput extends GenerationInput {
  parts?: readonly string[]
}

// 기수 수정 값. 바뀐 쪽만 담는다
export interface GenerationUpdateInput {
  info?: GenerationInput
  parts?: readonly GenerationActivityPart[]
}

// 기수 관리 화면이 쓰는 기수 상세. 수정·삭제 가능 여부는 서버 판단을 따른다
export interface GenerationDetail extends Generation {
  canEdit: boolean
  canEditParts: boolean
  canDelete: boolean
  parts: GenerationActivityPart[]
}
