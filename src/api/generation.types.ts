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
  // 공식 리크루팅 기간. 생성할 때는 둘 다 필수다.
  // 시작이 종료보다 앞이고, 종료가 활동 시작보다 앞이며, 한국 날짜로 시작일·종료일을 포함해 25일 이내여야 한다.
  // 어기면 400 ORGANIZATION-0107이다
  recruitingStartAt: string
  recruitingEndAt: string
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
// 설정이 닫히는 때는 공식 리크루팅 종료 시각(없으면 활동 종료 시각)이고, 닫히면 아래 can*이 모두 false다.
// canEdit은 운영 중인 기수가 공식 리크루팅 기간이 없으면 false다.
// canEditRecruitingStart는 canEdit이면서 공식 리크루팅이 시작되기 전(또는 기간이 없을 때)만 true다.
// canEditParts는 설정이 닫히기 전이면 운영 중인 기수여도 true다.
// canDeleteParts는 canEditParts이면서 공식 리크루팅 시작 전일 때만 true다.
// canDelete는 공식 리크루팅 시작 전(기간이 없으면 활동 종료 전)에만 true다.
// 총괄·부총괄이 다른 사람이 만든 기수를 보면 모두 false(읽기 전용)로 온다.
// 공식 리크루팅 기간이 없는 기수는 두 시각이 null이다.
// parts는 등록한 순서이고, 파트가 없는 기수는 빈 배열이다
export interface RecruitingGisuDetailV2Response {
  gisuId: string
  generation: string
  startAt: string
  endAt: string
  active: boolean
  recruitingStartAt: string | null
  recruitingEndAt: string | null
  canEdit: boolean
  canEditRecruitingStart: boolean
  canEditParts: boolean
  canDeleteParts: boolean
  canDelete: boolean
  parts: RecruitingActivityPartResponse[]
}

// PATCH /api/v2/recruiting/admin/gisus/{gisuId} 요청 본문 (UpdateRecruitingGisuV2Request)
// 상세의 canEdit이 false인 기수에 기수 정보 칸(generation·startAt·endAt·recruiting*)을 보내면
// 409 ORGANIZATION-0101이다. 보내지 않은 칸은 그대로 둔다.
// 공식 리크루팅이 시작된 뒤에는 recruitingStartAt이 서버 값과 초만 달라도 409 ORGANIZATION-0108이다.
// 화면은 분까지만 다루므로 아예 보내지 않는다.
// parts는 partId가 있으면 이름을 바꾸고, partId가 없으면 맨 뒤에 새 파트로 더한다.
// 지울 파트는 deletePartIds에 담는다. 같은 파트를 둘 다에 담으면 400 RECRUITING-0603이다.
// 최종 이름이 비었거나 겹치면 400 RECRUITING-0600이고, 하나라도 거절되면 아무것도 바꾸지 않는다
export interface UpdateRecruitingGisuV2Request {
  generation?: number
  startAt?: string
  endAt?: string
  recruitingStartAt?: string
  recruitingEndAt?: string
  parts?: Array<{ partId?: number; name: string }>
  deletePartIds?: number[]
}

// GET /api/v2/recruiting/admin/gisus/creation-eligibility 응답.
// creatableAt은 새 기수를 만들 수 있게 되는 시각이다. 이미 지났어도 온다.
// 기수가 하나도 없거나 만들 권한이 없으면 null이다
export interface GenerationCreationEligibility {
  canCreate: boolean
  creatableAt: string | null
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

// 공식 리크루팅 기간. 기간이 없으면 네 칸 모두 빈 문자열이다
export interface RecruitingPeriodInput {
  recruitingStartDate: string
  recruitingStartTime: string
  recruitingEndDate: string
  recruitingEndTime: string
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

// 새 기수 생성 값. 공식 리크루팅 기간은 필수다. parts는 활동 파트 이름 목록이다
export interface GenerationCreateInput
  extends GenerationInput,
    RecruitingPeriodInput {
  parts?: readonly string[]
}

// 활동 파트의 바뀐 점. renamed는 이름을 바꾼 저장된 파트, added는 새로 더할 이름(맨 뒤에 붙는다),
// deletedIds는 지울 저장된 파트의 ID다
export interface GenerationPartChanges {
  renamed: readonly GenerationActivityPart[]
  added: readonly string[]
  deletedIds: readonly string[]
}

// 기수 수정 값. 바뀐 쪽만 담는다.
// info의 공식 리크루팅 칸은 날짜와 시간이 모두 있는 쪽만 보낸다 (시작을 못 고치면 비워 둔다)
export interface GenerationUpdateInput {
  info?: GenerationInput & Partial<RecruitingPeriodInput>
  parts?: GenerationPartChanges
}

// 기수 관리 화면이 쓰는 기수 상세. 수정·삭제 가능 여부는 서버 판단을 따른다
export interface GenerationDetail extends Generation, RecruitingPeriodInput {
  canEdit: boolean
  // 공식 리크루팅 시작 날짜·시간을 고칠 수 있는지
  canEditRecruitingStart: boolean
  canEditParts: boolean
  // 이미 저장된 활동 파트를 지울 수 있는지. 새로 더한 파트는 이것과 상관없이 지울 수 있다
  canDeleteParts: boolean
  canDelete: boolean
  parts: GenerationActivityPart[]
}
