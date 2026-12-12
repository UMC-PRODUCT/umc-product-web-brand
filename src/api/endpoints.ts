// 서버 API 경로 표. 모든 경로는 baseURL /api/v2 뒤에 붙는다 (client.ts)
// 화면과 API 함수는 경로 문자열을 직접 쓰지 않고 이 표에서 꺼낸다
// 경로를 추가할 때는 dev 서버 Swagger에서 v2 경로를 확인하고 도메인별로 묶는다
const gisuPath = "/recruiting/admin/gisus"
const quotasPath = (gisuId: string) =>
  `/recruiting/admin/gisus/${gisuId}/quotas`
const curriculumsPath = (gisuId: string) =>
  `/recruiting/admin/gisus/${gisuId}/curriculums`

export const ENDPOINTS = {
  member: {
    // 내 종합 정보 (MemberSummaryV2Response). 역할·소속 판단에 쓴다
    me: "/member/me",
  },
  gisu: {
    list: gisuPath,
    create: gisuPath,
    detail: (gisuId: string) => `${gisuPath}/${gisuId}`,
    update: (gisuId: string) => `${gisuPath}/${gisuId}`,
    remove: (gisuId: string) => `${gisuPath}/${gisuId}`,
  },
  quota: {
    list: quotasPath,
    save: quotasPath,
    previews: (gisuId: string) =>
      `/recruiting/admin/gisus/${gisuId}/quota-previews`,
  },
  curriculum: {
    list: curriculumsPath,
    detail: (gisuId: string, curriculumId: string) =>
      `${curriculumsPath(gisuId)}/${curriculumId}`,
  },
} as const
