// 서버 API 경로 표. 모든 경로는 baseURL /api/v2 뒤에 붙는다 (client.ts)
// 화면과 API 함수는 경로 문자열을 직접 쓰지 않고 이 표에서 꺼낸다
// 경로를 추가할 때는 dev 서버 Swagger에서 v2 경로를 확인하고 도메인별로 묶는다
const gisuPath = "/recruiting/admin/gisus"
const quotasPath = (gisuId: string) =>
  `/recruiting/admin/gisus/${gisuId}/quotas`
const partCurriculumsPath = (gisuId: string, partId: string) =>
  `/recruiting/admin/gisus/${gisuId}/activity-parts/${partId}/curriculums`
const schoolsPath = (gisuId: string) =>
  `/recruiting/admin/gisus/${gisuId}/schools`
const chapterAssignmentsPath = (gisuId: string) =>
  `/recruiting/admin/gisus/${gisuId}/chapter-assignments`
const schoolLogoUploadsPath = (gisuId: string) =>
  `/recruiting/admin/gisus/${gisuId}/school-logo-uploads`

export const ENDPOINTS = {
  member: {
    // 내 종합 정보 (MemberSummaryV2Response). 역할·소속 판단에 쓴다
    me: "/member/me",
  },
  gisu: {
    list: gisuPath,
    create: gisuPath,
    // 새 기수를 만들 수 있는 시점인지 (GET, challengerRoleId 쿼리)
    creationEligibility: `${gisuPath}/creation-eligibility`,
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
  notice: {
    // 비로그인 전체 학교 공고 목록 (?status=OPEN|CLOSED&page=, 페이지는 1부터)
    public: "/recruiting/notices/public",
    open: "/recruiting/notices/open",
    closed: "/recruiting/notices/closed",
    detail: (noticeId: string) => `/recruiting/notices/${noticeId}`,
  },
  application: {
    // 지원서 양식 조회 (RecruitingApplicationFormV2Response)
    form: (noticeId: string) =>
      `/recruiting/notices/${noticeId}/application-form`,
    // 지원서 제출 (POST, 201)
    submit: "/recruiting/applications",
    // 지원 가능 여부 확인 (?noticeId=)
    eligibility: "/recruiting/applications/eligibility",
  },
  myApplication: {
    list: "/recruiting/applications",
    detail: (applicationId: string) =>
      `/recruiting/applications/${applicationId}`,
    answers: (applicationId: string) =>
      `/recruiting/applications/${applicationId}/answers`,
  },
  curriculum: {
    part: partCurriculumsPath,
    publish: (gisuId: string, partId: string) =>
      `${partCurriculumsPath(gisuId, partId)}/publish`,
  },
  school: {
    list: schoolsPath,
    create: schoolsPath,
    detail: (gisuId: string, schoolId: string) =>
      `${schoolsPath(gisuId)}/${schoolId}`,
    update: (gisuId: string, schoolId: string) =>
      `${schoolsPath(gisuId)}/${schoolId}`,
    remove: (gisuId: string, schoolId: string) =>
      `${schoolsPath(gisuId)}/${schoolId}`,
    // 로고 업로드 준비. 기존 학교 편집이면 schoolId 쿼리를 붙인다
    logoUploads: schoolLogoUploadsPath,
    // 로고 업로드 완료 확인. 준비할 때와 같은 schoolId 쿼리를 붙인다
    logoConfirmation: (gisuId: string, fileId: string) =>
      `${schoolLogoUploadsPath(gisuId)}/${fileId}/confirmation`,
  },
  chapter: {
    // 지부별 학교 배정 조회(GET)와 일괄 저장(PUT)
    assignments: chapterAssignmentsPath,
  },
} as const
