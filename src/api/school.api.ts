import { api } from "./client"
import { ENDPOINTS } from "./endpoints"
import {
  getErrorStatus,
  getServerErrorCode,
  getServerErrorMessage,
} from "./errors"
import { type ApiResponse } from "./response"
import {
  createMockSchool,
  getMockSchool,
  listMockSchools,
  MockSchoolError,
  removeMockSchool,
  updateMockSchool,
} from "./school.mock"
import {
  type RecruitingSchoolPageV2Response,
  type RecruitingSchoolV2Response,
  type RegisterSchoolV2Request,
  type SchoolDetail,
  type SchoolInput,
  type SchoolLinkType,
  type SchoolLinkV2,
  type SchoolLogoUploadV2Response,
  type SchoolSummary,
  type SchoolUpdateResult,
  type UpdateSchoolV2Request,
  type UpdateSchoolV2Response,
} from "./school.types"

export class SchoolNotFoundError extends Error {}
// 등록하려는 학교와 같은 이름의 학교가 이미 있다
export class SchoolDuplicateError extends Error {}
// 지부에 배정됐거나 모집 시즌이 연결된 학교라 기수 참여를 해제할 수 없다. message는 서버 문장
export class SchoolDeleteConflictError extends Error {}
// 조회한 뒤에 학교 정보가 바뀌어 수정·삭제가 거절됐다. 다시 조회해야 한다
export class SchoolRevisionConflictError extends Error {}

// 서버 오류 코드 (OrganizationErrorCode)
const SCHOOL_NOT_FOUND_CODE = "ORGANIZATION-0018"
const SCHOOL_PARTICIPATION_CONFLICT_CODE = "ORGANIZATION-0102"
const SCHOOL_REVISION_CONFLICT_CODE = "ORGANIZATION-0112"

const SCHOOL_NOT_FOUND_MESSAGE = "학교를 찾을 수 없어요."
const SCHOOL_DUPLICATE_MESSAGE = "이미 등록된 학교예요."
const SCHOOL_DELETE_CONFLICT_MESSAGE = "지부에 배정된 학교는 삭제할 수 없어요."
const SCHOOL_LOGO_REQUIRED_MESSAGE = "학교 로고를 올려 주세요."
const SCHOOL_REVISION_CONFLICT_MESSAGE =
  "학교 정보가 변경됐어요. 다시 조회한 뒤 저장해주세요."

// 서버 목록 size 최대값. 화면이 검색·정렬·페이지를 직접 하므로 모든 페이지를 받는다
const LIST_PAGE_SIZE = 100

// S3 업로드는 파일 크기(최대 5MB)와 회선에 따라 오래 걸릴 수 있어 API 기본값(15초)보다 넉넉히 둔다
const LOGO_UPLOAD_TIMEOUT_MS = 60_000

// 화면 입력칸과 서버 링크 종류. title은 서버 NotBlank라 고정 이름을 보낸다
const LINK_FIELDS = [
  { field: "instagramUrl", type: "INSTAGRAM", title: "Instagram" },
  { field: "youtubeUrl", type: "YOUTUBE", title: "YouTube" },
  { field: "kakaoUrl", type: "KAKAO", title: "Kakao" },
] as const satisfies readonly {
  field: keyof SchoolInput & keyof SchoolDetail
  type: SchoolLinkType
  title: string
}[]

const isMock = () => import.meta.env.VITE_API_MOCK === "true"

function roleQuery(challengerRoleId: string | null) {
  return challengerRoleId === null ? {} : { challengerRoleId }
}

function roleParams(challengerRoleId: string | null) {
  return challengerRoleId === null
    ? {}
    : { params: roleQuery(challengerRoleId) }
}

// 목록·상세·수정 응답에 모두 있는 값
function toSchoolBase(response: UpdateSchoolV2Response) {
  return {
    schoolId: String(response.schoolId),
    schoolName: response.schoolName,
    chapterId: response.chapterId === null ? null : String(response.chapterId),
    chapterName: response.chapterName,
    logoUrl: response.logoImageUrl || null,
  }
}

// 수정 응답에 없는 값
function toSchoolMembership(response: RecruitingSchoolV2Response) {
  return {
    memberCount: Number(response.memberCount) || 0,
    canEdit: response.canEdit,
  }
}

function toSchoolSummary(response: RecruitingSchoolV2Response): SchoolSummary {
  return { ...toSchoolBase(response), ...toSchoolMembership(response) }
}

function findLinkUrl(
  links: readonly SchoolLinkV2[] | null,
  type: SchoolLinkType,
): string {
  return links?.find((link) => link.type === type)?.url ?? ""
}

function toSchoolUpdateResult(
  response: UpdateSchoolV2Response,
): SchoolUpdateResult {
  return {
    ...toSchoolBase(response),
    shortName: response.shortName ?? "",
    instagramUrl: findLinkUrl(response.links, "INSTAGRAM"),
    youtubeUrl: findLinkUrl(response.links, "YOUTUBE"),
    kakaoUrl: findLinkUrl(response.links, "KAKAO"),
    memo: response.remark ?? "",
    revision: response.revision || null,
  }
}

function toSchoolDetail(response: RecruitingSchoolV2Response): SchoolDetail {
  return {
    ...toSchoolUpdateResult(response),
    ...toSchoolMembership(response),
  }
}

// revision이 없으면 키째 뺀다. 서버는 빈 문자열을 거절한다
function revisionField(revision: string | null) {
  return revision ? { revision } : {}
}

// 빈 링크는 서버가 거절(NotBlank)하므로 배열에서 뺀다. 수정에서 빈 배열은 링크를 모두 지운다
function toSchoolLinks(input: SchoolInput): SchoolLinkV2[] {
  return LINK_FIELDS.flatMap(({ field, type, title }) => {
    const url = input[field].trim()
    return url === "" ? [] : [{ title, type, url }]
  })
}

function toRegisterRequest(
  input: SchoolInput,
  logoFileId: string,
): RegisterSchoolV2Request {
  return {
    schoolName: input.schoolName.trim(),
    shortName: input.shortName.trim(),
    remark: input.memo.trim(),
    logoFileId,
    links: toSchoolLinks(input),
  }
}

function toUpdateRequest(
  input: SchoolInput,
  logoFileId: string | null,
  revision: string | null,
): UpdateSchoolV2Request {
  return {
    schoolName: input.schoolName.trim(),
    shortName: input.shortName.trim(),
    remark: input.memo.trim(),
    // 로고를 바꾸지 않았으면 보내지 않아 기존 로고를 유지한다
    ...(logoFileId === null ? {} : { logoFileId }),
    removeLogo: logoFileId === null && input.logoUrl === null,
    links: toSchoolLinks(input),
    ...revisionField(revision),
  }
}

function isServerError(error: unknown, code: string, status: number): boolean {
  return getServerErrorCode(error) === code || getErrorStatus(error) === status
}

// mock이 흉내 낸 서버 거절을 실제 요청과 같은 오류 클래스로 바꾼다
function toSchoolError(error: unknown): unknown {
  if (!(error instanceof MockSchoolError)) return error
  if (error.failure === "notFound")
    return new SchoolNotFoundError(error.message)
  if (error.failure === "duplicate")
    return new SchoolDuplicateError(error.message)
  if (error.failure === "revisionConflict")
    return new SchoolRevisionConflictError(error.message)
  return new SchoolDeleteConflictError(error.message)
}

async function runMock<T>(action: () => T): Promise<T> {
  try {
    return action()
  } catch (error) {
    throw toSchoolError(error)
  }
}

async function listAllSchools(
  gisuId: string,
  challengerRoleId: string | null,
): Promise<SchoolSummary[]> {
  const fetchPage = async (page: number) => {
    const { data } = await api.get<ApiResponse<RecruitingSchoolPageV2Response>>(
      ENDPOINTS.school.list(gisuId),
      {
        params: { ...roleQuery(challengerRoleId), page, size: LIST_PAGE_SIZE },
      },
    )
    return data.result
  }

  const first = await fetchPage(0)
  const totalPages = Number(first.totalPages) || 0
  const rest = await Promise.all(
    Array.from({ length: Math.max(totalPages - 1, 0) }, (_, index) =>
      fetchPage(index + 1),
    ),
  )
  return [first, ...rest].flatMap((page) => page.schools.map(toSchoolSummary))
}

// 로고 업로드: 준비 → 받은 주소로 파일 전송 → 완료 확인. 기존 학교 편집이면 두 요청에 같은 schoolId를 붙인다
async function uploadSchoolLogo(
  gisuId: string,
  challengerRoleId: string | null,
  file: File,
  schoolId?: string,
): Promise<string> {
  const params = {
    ...roleQuery(challengerRoleId),
    ...(schoolId === undefined ? {} : { schoolId }),
  }
  const { data } = await api.post<ApiResponse<SchoolLogoUploadV2Response>>(
    ENDPOINTS.school.logoUploads(gisuId),
    { fileName: file.name, contentType: file.type, fileSize: file.size },
    { params },
  )
  const { fileId, uploadUrl, uploadMethod, headers } = data.result

  // 저장소(S3) 주소로 보내는 요청이라 api 인스턴스를 쓰지 않는다. Authorization 헤더가 붙으면 안 된다
  const response = await fetch(uploadUrl, {
    method: uploadMethod,
    headers: headers ?? {},
    body: file,
    signal: AbortSignal.timeout(LOGO_UPLOAD_TIMEOUT_MS),
  })
  if (!response.ok) {
    throw new Error(`학교 로고 업로드에 실패했어요. (${response.status})`)
  }

  await api.put(ENDPOINTS.school.logoConfirmation(gisuId, fileId), undefined, {
    params,
  })
  return fileId
}

export const schoolApi = {
  // 모든 페이지를 받아 한 배열로 돌려준다
  list: async (
    gisuId: string,
    challengerRoleId: string | null,
  ): Promise<SchoolSummary[]> => {
    if (isMock()) return runMock(listMockSchools)
    return listAllSchools(gisuId, challengerRoleId)
  },

  detail: async (
    gisuId: string,
    challengerRoleId: string | null,
    schoolId: string,
  ): Promise<SchoolDetail> => {
    if (isMock()) return runMock(() => getMockSchool(schoolId))
    try {
      const { data } = await api.get<ApiResponse<RecruitingSchoolV2Response>>(
        ENDPOINTS.school.detail(gisuId, schoolId),
        roleParams(challengerRoleId),
      )
      return toSchoolDetail(data.result)
    } catch (error) {
      if (isServerError(error, SCHOOL_NOT_FOUND_CODE, 404)) {
        throw new SchoolNotFoundError(
          getServerErrorMessage(error) ?? SCHOOL_NOT_FOUND_MESSAGE,
        )
      }
      throw error
    }
  },

  // 새 학교는 로고가 필수라 로고를 먼저 올린 뒤 등록한다
  create: async (
    gisuId: string,
    challengerRoleId: string | null,
    input: SchoolInput,
  ): Promise<void> => {
    if (isMock()) return runMock(() => createMockSchool(input))
    if (input.logoFile === null) throw new Error(SCHOOL_LOGO_REQUIRED_MESSAGE)
    const logoFileId = await uploadSchoolLogo(
      gisuId,
      challengerRoleId,
      input.logoFile,
    )
    try {
      await api.post(
        ENDPOINTS.school.create(gisuId),
        toRegisterRequest(input, logoFileId),
        roleParams(challengerRoleId),
      )
    } catch (error) {
      if (getServerErrorCode(error) === SCHOOL_PARTICIPATION_CONFLICT_CODE) {
        throw new SchoolDuplicateError(
          getServerErrorMessage(error) ?? SCHOOL_DUPLICATE_MESSAGE,
        )
      }
      throw error
    }
  },

  update: async (
    gisuId: string,
    challengerRoleId: string | null,
    schoolId: string,
    input: SchoolInput,
    revision: string | null,
  ): Promise<SchoolUpdateResult> => {
    if (isMock())
      return runMock(() => updateMockSchool(schoolId, input, revision))
    const logoFileId =
      input.logoFile === null
        ? null
        : await uploadSchoolLogo(
            gisuId,
            challengerRoleId,
            input.logoFile,
            schoolId,
          )
    try {
      const { data } = await api.patch<ApiResponse<UpdateSchoolV2Response>>(
        ENDPOINTS.school.update(gisuId, schoolId),
        toUpdateRequest(input, logoFileId, revision),
        roleParams(challengerRoleId),
      )
      return toSchoolUpdateResult(data.result)
    } catch (error) {
      if (getServerErrorCode(error) === SCHOOL_REVISION_CONFLICT_CODE) {
        throw new SchoolRevisionConflictError(
          getServerErrorMessage(error) ?? SCHOOL_REVISION_CONFLICT_MESSAGE,
        )
      }
      if (getServerErrorCode(error) === SCHOOL_NOT_FOUND_CODE) {
        throw new SchoolNotFoundError(
          getServerErrorMessage(error) ?? SCHOOL_NOT_FOUND_MESSAGE,
        )
      }
      throw error
    }
  },

  // 학교 자체가 아니라 이 기수의 학교 참여를 해제한다
  remove: async (
    gisuId: string,
    challengerRoleId: string | null,
    schoolId: string,
    revision: string | null,
  ): Promise<void> => {
    if (isMock()) return runMock(() => removeMockSchool(schoolId, revision))
    const params = {
      ...roleQuery(challengerRoleId),
      ...revisionField(revision),
    }
    try {
      await api.delete(
        ENDPOINTS.school.remove(gisuId, schoolId),
        Object.keys(params).length === 0 ? {} : { params },
      )
    } catch (error) {
      // 0112도 409라 아래의 상태 코드 검사보다 먼저 본다
      if (getServerErrorCode(error) === SCHOOL_REVISION_CONFLICT_CODE) {
        throw new SchoolRevisionConflictError(
          getServerErrorMessage(error) ?? SCHOOL_REVISION_CONFLICT_MESSAGE,
        )
      }
      if (isServerError(error, SCHOOL_PARTICIPATION_CONFLICT_CODE, 409)) {
        throw new SchoolDeleteConflictError(
          getServerErrorMessage(error) ?? SCHOOL_DELETE_CONFLICT_MESSAGE,
        )
      }
      throw error
    }
  },
}
