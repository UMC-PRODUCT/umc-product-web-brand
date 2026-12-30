import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { api } from "./client"
import {
  SchoolDeleteConflictError,
  SchoolDuplicateError,
  SchoolNotFoundError,
  SchoolRevisionConflictError,
  schoolApi,
} from "./school.api"
import {
  type RecruitingSchoolV2Response,
  type SchoolInput,
  type UpdateSchoolV2Response,
} from "./school.types"

vi.mock("./client", () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}))

const GISU_ID = "11"
const ROLE_ID = "157"

const schoolResponse = (
  overrides: Partial<RecruitingSchoolV2Response> = {},
): RecruitingSchoolV2Response => ({
  chapterId: "3",
  chapterName: "캥거루",
  schoolName: "가천대학교",
  shortName: "가천대",
  schoolId: "301",
  remark: "11기 신규 참여",
  logoImageUrl: "https://cdn.example.com/logo.png",
  links: [
    { title: "Instagram", type: "INSTAGRAM", url: "https://instagram.com/umc" },
    { title: "Kakao", type: "KAKAO", url: "https://open.kakao.com/o/umc" },
  ],
  isActive: true,
  createdAt: "2026-12-01T00:00:00Z",
  updatedAt: "2026-12-01T00:00:00Z",
  memberCount: "96",
  canEdit: true,
  ...overrides,
})

const updateResponse = (
  overrides: Partial<UpdateSchoolV2Response> = {},
): UpdateSchoolV2Response => {
  const { memberCount: _, canEdit: __, ...response } = schoolResponse()
  return { ...response, ...overrides }
}

const logoFile = new File(["<svg/>"], "logo.svg", { type: "image/svg+xml" })

const schoolInput = (overrides: Partial<SchoolInput> = {}): SchoolInput => ({
  schoolName: " 가천대학교 ",
  shortName: " 가천대 ",
  logoUrl: "blob:http://localhost/1",
  logoFile,
  instagramUrl: " https://instagram.com/umc ",
  youtubeUrl: "  ",
  kakaoUrl: "",
  memo: " 메모 ",
  ...overrides,
})

const serverError = (status: number, code: string, message: string) =>
  Object.assign(new Error(message), {
    isAxiosError: true,
    response: { status, data: { success: false, code, message } },
  })

const uploadInfo = {
  fileId: "file-1",
  uploadUrl: "https://s3.example.com/upload?signature=abc",
  uploadMethod: "PUT",
  headers: { "Content-Type": "image/svg+xml" },
  expiresAt: "2026-12-14T10:00:00",
}

describe("schoolApi (서버 요청)", () => {
  const fetchMock = vi.fn<typeof fetch>()

  beforeEach(() => {
    vi.stubEnv("VITE_API_MOCK", "false")
    vi.stubGlobal("fetch", fetchMock)
    fetchMock.mockResolvedValue(new Response(null, { status: 200 }))
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
    vi.clearAllMocks()
  })

  it("목록은 size 100으로 모든 페이지를 받아 한 배열로 변환한다 (숫자는 문자열로 온다)", async () => {
    vi.mocked(api.get)
      .mockResolvedValueOnce({
        data: {
          result: {
            schools: [schoolResponse()],
            page: "0",
            size: "100",
            totalElements: "2",
            totalPages: "2",
          },
        },
      })
      .mockResolvedValueOnce({
        data: {
          result: {
            schools: [
              schoolResponse({
                schoolId: "900",
                schoolName: "새대학교",
                chapterId: null,
                chapterName: null,
                shortName: null,
                remark: null,
                logoImageUrl: null,
                memberCount: "0",
                canEdit: false,
              }),
            ],
            page: "1",
            size: "100",
            totalElements: "2",
            totalPages: "2",
          },
        },
      })

    const list = await schoolApi.list(GISU_ID, ROLE_ID)

    expect(api.get).toHaveBeenNthCalledWith(
      1,
      "/recruiting/admin/gisus/11/schools",
      { params: { challengerRoleId: ROLE_ID, page: 0, size: 100 } },
    )
    expect(api.get).toHaveBeenNthCalledWith(
      2,
      "/recruiting/admin/gisus/11/schools",
      { params: { challengerRoleId: ROLE_ID, page: 1, size: 100 } },
    )
    expect(list).toEqual([
      {
        schoolId: "301",
        schoolName: "가천대학교",
        chapterId: "3",
        chapterName: "캥거루",
        memberCount: 96,
        logoUrl: "https://cdn.example.com/logo.png",
        canEdit: true,
      },
      {
        schoolId: "900",
        schoolName: "새대학교",
        chapterId: null,
        chapterName: null,
        memberCount: 0,
        logoUrl: null,
        canEdit: false,
      },
    ])
  })

  it("슈퍼 관리자(직책 null)는 challengerRoleId 없이 요청하고 빈 목록은 한 번만 부른다", async () => {
    vi.mocked(api.get).mockResolvedValue({
      data: {
        result: {
          schools: [],
          page: "0",
          size: "100",
          totalElements: "0",
          totalPages: "0",
        },
      },
    })

    expect(await schoolApi.list(GISU_ID, null)).toEqual([])
    expect(api.get).toHaveBeenCalledTimes(1)
    expect(api.get).toHaveBeenCalledWith("/recruiting/admin/gisus/11/schools", {
      params: { page: 0, size: 100 },
    })
  })

  it("상세는 링크를 종류별 입력칸으로, remark를 메모로 바꾸고 null은 빈 문자열로 채운다", async () => {
    vi.mocked(api.get).mockResolvedValue({
      data: { result: schoolResponse({ shortName: null, remark: null }) },
    })

    const detail = await schoolApi.detail(GISU_ID, ROLE_ID, "301")

    expect(api.get).toHaveBeenCalledWith(
      "/recruiting/admin/gisus/11/schools/301",
      { params: { challengerRoleId: ROLE_ID } },
    )
    expect(detail).toMatchObject({
      schoolId: "301",
      shortName: "",
      memo: "",
      instagramUrl: "https://instagram.com/umc",
      youtubeUrl: "",
      kakaoUrl: "https://open.kakao.com/o/umc",
      memberCount: 96,
    })
  })

  it("상세는 revision을 담고 응답에 없으면 null로 둔다", async () => {
    vi.mocked(api.get)
      .mockResolvedValueOnce({
        data: { result: schoolResponse({ revision: "rev-1" }) },
      })
      .mockResolvedValueOnce({ data: { result: schoolResponse() } })

    expect(await schoolApi.detail(GISU_ID, ROLE_ID, "301")).toMatchObject({
      revision: "rev-1",
    })
    expect(await schoolApi.detail(GISU_ID, ROLE_ID, "301")).toMatchObject({
      revision: null,
    })
  })

  it("상세 404(ORGANIZATION-0018)는 SchoolNotFoundError로 바꾼다", async () => {
    vi.mocked(api.get).mockRejectedValue(
      serverError(404, "ORGANIZATION-0018", "학교를 찾을 수 없어요."),
    )

    await expect(schoolApi.detail(GISU_ID, ROLE_ID, "1")).rejects.toThrow(
      SchoolNotFoundError,
    )
  })

  it("등록은 로고 업로드 준비 → 파일 전송 → 완료 확인 → 학교 등록 순서로 요청한다", async () => {
    const calls: string[] = []
    vi.mocked(api.post).mockImplementation(async (url) => {
      calls.push(`POST ${url}`)
      return url.endsWith("/school-logo-uploads")
        ? { data: { result: uploadInfo } }
        : { data: { result: {} } }
    })
    vi.mocked(api.put).mockImplementation(async (url) => {
      calls.push(`PUT ${url}`)
      return { data: { result: { fileId: "file-1" } } }
    })
    fetchMock.mockImplementation(async (url) => {
      calls.push(`UPLOAD ${String(url)}`)
      return new Response(null, { status: 200 })
    })

    await schoolApi.create(GISU_ID, ROLE_ID, schoolInput())

    expect(calls).toEqual([
      "POST /recruiting/admin/gisus/11/school-logo-uploads",
      `UPLOAD ${uploadInfo.uploadUrl}`,
      "PUT /recruiting/admin/gisus/11/school-logo-uploads/file-1/confirmation",
      "POST /recruiting/admin/gisus/11/schools",
    ])
    expect(api.post).toHaveBeenNthCalledWith(
      1,
      "/recruiting/admin/gisus/11/school-logo-uploads",
      { fileName: "logo.svg", contentType: "image/svg+xml", fileSize: 6 },
      { params: { challengerRoleId: ROLE_ID } },
    )
    // 저장소 주소에는 서버가 준 메서드와 헤더만 보내고 Authorization을 붙이지 않는다
    expect(fetchMock).toHaveBeenCalledWith(
      uploadInfo.uploadUrl,
      expect.objectContaining({
        method: "PUT",
        headers: uploadInfo.headers,
        body: logoFile,
      }),
    )
    expect(api.put).toHaveBeenCalledWith(
      "/recruiting/admin/gisus/11/school-logo-uploads/file-1/confirmation",
      undefined,
      { params: { challengerRoleId: ROLE_ID } },
    )
    expect(api.post).toHaveBeenNthCalledWith(
      2,
      "/recruiting/admin/gisus/11/schools",
      {
        schoolName: "가천대학교",
        shortName: "가천대",
        remark: "메모",
        logoFileId: "file-1",
        links: [
          {
            title: "Instagram",
            type: "INSTAGRAM",
            url: "https://instagram.com/umc",
          },
        ],
      },
      { params: { challengerRoleId: ROLE_ID } },
    )
  })

  it("파일 전송이 실패하면 완료 확인과 등록을 요청하지 않는다", async () => {
    vi.mocked(api.post).mockResolvedValue({ data: { result: uploadInfo } })
    fetchMock.mockResolvedValue(new Response(null, { status: 403 }))

    await expect(
      schoolApi.create(GISU_ID, ROLE_ID, schoolInput()),
    ).rejects.toThrow()
    expect(api.put).not.toHaveBeenCalled()
    expect(api.post).toHaveBeenCalledTimes(1)
  })

  it("등록 409(ORGANIZATION-0102)는 서버 문장을 담은 SchoolDuplicateError로 바꾼다", async () => {
    vi.mocked(api.post)
      .mockResolvedValueOnce({ data: { result: uploadInfo } })
      .mockRejectedValueOnce(
        serverError(
          409,
          "ORGANIZATION-0102",
          "같은 이름의 학교가 있어요. 기존 학교를 선택해주세요.",
        ),
      )
    vi.mocked(api.put).mockResolvedValue({ data: { result: {} } })

    const result = schoolApi.create(GISU_ID, ROLE_ID, schoolInput())
    await expect(result).rejects.toThrow(SchoolDuplicateError)
    await expect(result).rejects.toThrow(
      "같은 이름의 학교가 있어요. 기존 학교를 선택해주세요.",
    )
  })

  it("로고를 바꾸지 않은 수정은 업로드 없이 logoFileId를 빼고 빈 링크는 빈 배열로 보낸다", async () => {
    vi.mocked(api.patch).mockResolvedValue({
      data: { result: updateResponse() },
    })

    await schoolApi.update(
      GISU_ID,
      ROLE_ID,
      "301",
      schoolInput({
        logoFile: null,
        logoUrl: "https://cdn.example.com/logo.png",
        instagramUrl: "",
        shortName: "",
        memo: "",
      }),
      null,
    )

    expect(api.post).not.toHaveBeenCalled()
    expect(fetchMock).not.toHaveBeenCalled()
    expect(api.patch).toHaveBeenCalledWith(
      "/recruiting/admin/gisus/11/schools/301",
      {
        schoolName: "가천대학교",
        shortName: "",
        remark: "",
        removeLogo: false,
        links: [],
      },
      { params: { challengerRoleId: ROLE_ID } },
    )
  })

  it("로고를 바꾼 수정은 준비·완료 요청에 같은 schoolId를 붙이고 새 logoFileId를 보낸다", async () => {
    vi.mocked(api.post).mockResolvedValue({ data: { result: uploadInfo } })
    vi.mocked(api.put).mockResolvedValue({ data: { result: {} } })
    vi.mocked(api.patch).mockResolvedValue({
      data: { result: updateResponse() },
    })

    await schoolApi.update(GISU_ID, null, "301", schoolInput(), null)

    expect(api.post).toHaveBeenCalledWith(
      "/recruiting/admin/gisus/11/school-logo-uploads",
      expect.anything(),
      { params: { schoolId: "301" } },
    )
    expect(api.put).toHaveBeenCalledWith(
      "/recruiting/admin/gisus/11/school-logo-uploads/file-1/confirmation",
      undefined,
      { params: { schoolId: "301" } },
    )
    expect(api.patch).toHaveBeenCalledWith(
      "/recruiting/admin/gisus/11/schools/301",
      expect.objectContaining({ logoFileId: "file-1", removeLogo: false }),
      {},
    )
  })

  it("수정은 본문에 revision을 싣고 응답의 새 revision을 돌려준다", async () => {
    vi.mocked(api.patch).mockResolvedValue({
      data: { result: updateResponse({ revision: "rev-2" }) },
    })

    const updated = await schoolApi.update(
      GISU_ID,
      ROLE_ID,
      "301",
      schoolInput({ logoFile: null }),
      "rev-1",
    )

    expect(api.patch).toHaveBeenCalledWith(
      "/recruiting/admin/gisus/11/schools/301",
      expect.objectContaining({ revision: "rev-1" }),
      { params: { challengerRoleId: ROLE_ID } },
    )
    expect(updated).toEqual({
      schoolId: "301",
      schoolName: "가천대학교",
      chapterId: "3",
      chapterName: "캥거루",
      logoUrl: "https://cdn.example.com/logo.png",
      shortName: "가천대",
      instagramUrl: "https://instagram.com/umc",
      youtubeUrl: "",
      kakaoUrl: "https://open.kakao.com/o/umc",
      memo: "11기 신규 참여",
      revision: "rev-2",
    })
  })

  it("revision이 null이면 수정 본문과 삭제 쿼리에 revision 키가 없다", async () => {
    vi.mocked(api.patch).mockResolvedValue({
      data: { result: updateResponse() },
    })
    vi.mocked(api.delete).mockResolvedValue({ status: 204 })

    await schoolApi.update(
      GISU_ID,
      null,
      "301",
      schoolInput({ logoFile: null }),
      null,
    )
    await schoolApi.remove(GISU_ID, null, "301", null)

    expect(vi.mocked(api.patch).mock.calls[0]?.[1]).not.toHaveProperty(
      "revision",
    )
    expect(api.delete).toHaveBeenCalledWith(
      "/recruiting/admin/gisus/11/schools/301",
      {},
    )
  })

  it("삭제는 revision을 쿼리에 싣고 직책이 없으면 revision만 보낸다", async () => {
    vi.mocked(api.delete).mockResolvedValue({ status: 204 })

    await schoolApi.remove(GISU_ID, ROLE_ID, "301", "rev-1")
    await schoolApi.remove(GISU_ID, null, "301", "rev-1")

    expect(api.delete).toHaveBeenNthCalledWith(
      1,
      "/recruiting/admin/gisus/11/schools/301",
      { params: { challengerRoleId: ROLE_ID, revision: "rev-1" } },
    )
    expect(api.delete).toHaveBeenNthCalledWith(
      2,
      "/recruiting/admin/gisus/11/schools/301",
      { params: { revision: "rev-1" } },
    )
  })

  it("수정·삭제의 409(ORGANIZATION-0112)는 서버 문장을 담은 SchoolRevisionConflictError로 바꾼다", async () => {
    const error = serverError(409, "ORGANIZATION-0112", "서버 문장")
    vi.mocked(api.patch).mockRejectedValue(error)
    vi.mocked(api.delete).mockRejectedValue(error)

    const results = [
      schoolApi.update(
        GISU_ID,
        ROLE_ID,
        "301",
        schoolInput({ logoFile: null }),
        "rev-1",
      ),
      schoolApi.remove(GISU_ID, ROLE_ID, "301", "rev-1"),
    ]

    for (const result of results) {
      await expect(result).rejects.toThrow(SchoolRevisionConflictError)
      await expect(result).rejects.toThrow("서버 문장")
    }
  })

  it("삭제는 직책 쿼리와 함께 DELETE를 보낸다", async () => {
    vi.mocked(api.delete).mockResolvedValue({ status: 204 })

    await schoolApi.remove(GISU_ID, ROLE_ID, "301", null)

    expect(api.delete).toHaveBeenCalledWith(
      "/recruiting/admin/gisus/11/schools/301",
      { params: { challengerRoleId: ROLE_ID } },
    )
  })

  it("삭제 409(ORGANIZATION-0102)는 서버 문장을 담은 SchoolDeleteConflictError로 바꾼다", async () => {
    vi.mocked(api.delete).mockRejectedValue(
      serverError(
        409,
        "ORGANIZATION-0102",
        "연결된 모집 시즌이 있어 학교의 기수 참여를 해제할 수 없어요.",
      ),
    )

    const result = schoolApi.remove(GISU_ID, ROLE_ID, "301", "rev-1")
    await expect(result).rejects.toThrow(SchoolDeleteConflictError)
    await expect(result).rejects.toThrow(
      "연결된 모집 시즌이 있어 학교의 기수 참여를 해제할 수 없어요.",
    )
  })
})

// mock 목록은 모듈 안에 있으므로 테스트마다 새로 불러온다
async function loadMockApi() {
  vi.resetModules()
  return import("./school.api")
}

describe("schoolApi (VITE_API_MOCK)", () => {
  let mockApi: Awaited<ReturnType<typeof loadMockApi>>

  beforeEach(async () => {
    vi.stubEnv("VITE_API_MOCK", "true")
    mockApi = await loadMockApi()
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.clearAllMocks()
  })

  it("createObjectURL이 없는 환경에서는 폼의 미리보기 URL을 로고로 저장하고 지부 미배정·인원 0명으로 목록에 나타난다", async () => {
    const { schoolApi: mockSchoolApi } = mockApi

    await mockSchoolApi.create(
      GISU_ID,
      null,
      schoolInput({ schoolName: "고려대학교" }),
    )

    const created = (await mockSchoolApi.list(GISU_ID, null)).find(
      (school) => school.schoolName === "고려대학교",
    )
    expect(created).toMatchObject({
      chapterId: null,
      chapterName: null,
      memberCount: 0,
      logoUrl: "blob:http://localhost/1",
      canEdit: true,
    })
    expect(api.post).not.toHaveBeenCalled()
  })

  it("같은 이름의 학교는 대소문자·앞뒤 공백과 상관없이 SchoolDuplicateError로 거절한다", async () => {
    await expect(
      mockApi.schoolApi.create(
        GISU_ID,
        null,
        schoolInput({ schoolName: "  중앙대학교  " }),
      ),
    ).rejects.toThrow(mockApi.SchoolDuplicateError)
  })

  it("수정하면 지부와 인원을 유지한 채 입력값을 저장한다", async () => {
    const { schoolApi: mockSchoolApi } = mockApi
    const before = await mockSchoolApi.detail(GISU_ID, null, "101")

    await mockSchoolApi.update(
      GISU_ID,
      null,
      "101",
      schoolInput({ schoolName: "숙명여자대학교", memo: "메모 갱신" }),
      null,
    )

    expect(await mockSchoolApi.detail(GISU_ID, null, "101")).toMatchObject({
      schoolName: "숙명여자대학교",
      memo: "메모 갱신",
      chapterId: before.chapterId,
      memberCount: before.memberCount,
    })
  })

  it("다른 학교와 같은 이름으로 수정하면 대소문자·앞뒤 공백과 상관없이 SchoolDuplicateError로 거절하고 값을 바꾸지 않는다", async () => {
    const { schoolApi: mockSchoolApi } = mockApi
    const before = await mockSchoolApi.detail(GISU_ID, null, "101")

    await expect(
      mockSchoolApi.update(
        GISU_ID,
        null,
        "101",
        schoolInput({ schoolName: "  중앙대학교  ", memo: "바뀌면 안 됨" }),
        null,
      ),
    ).rejects.toThrow(mockApi.SchoolDuplicateError)

    expect(await mockSchoolApi.detail(GISU_ID, null, "101")).toEqual(before)
    const names = (await mockSchoolApi.list(GISU_ID, null)).map(
      (school) => school.schoolName,
    )
    expect(names.filter((name) => name === "중앙대학교")).toHaveLength(1)
  })

  it("자기 이름은 앞뒤 공백이 달라도 그대로 저장할 수 있다", async () => {
    const { schoolApi: mockSchoolApi } = mockApi

    await mockSchoolApi.update(
      GISU_ID,
      null,
      "101",
      schoolInput({ schoolName: " 숙명여자대학교 ", memo: "메모 갱신" }),
      null,
    )

    expect(await mockSchoolApi.detail(GISU_ID, null, "101")).toMatchObject({
      schoolName: "숙명여자대학교",
      memo: "메모 갱신",
    })
  })

  it("지부에 배정된 학교는 SchoolDeleteConflictError로, 미배정 학교는 삭제한다", async () => {
    const { schoolApi: mockSchoolApi } = mockApi

    await expect(
      mockSchoolApi.remove(GISU_ID, null, "101", null),
    ).rejects.toThrow(mockApi.SchoolDeleteConflictError)

    await mockSchoolApi.create(
      GISU_ID,
      null,
      schoolInput({ schoolName: "고려대학교" }),
    )
    const created = (await mockSchoolApi.list(GISU_ID, null)).find(
      (school) => school.schoolName === "고려대학교",
    )
    await mockSchoolApi.remove(GISU_ID, null, created?.schoolId ?? "", null)
    await expect(
      mockSchoolApi.detail(GISU_ID, null, created?.schoolId ?? ""),
    ).rejects.toThrow(mockApi.SchoolNotFoundError)
  })

  it("수정하면 revision이 바뀌고, 옛 revision의 수정은 거절하며 값이 그대로다", async () => {
    const { schoolApi: mockSchoolApi } = mockApi
    const before = await mockSchoolApi.detail(GISU_ID, null, "101")
    const input = schoolInput({ schoolName: "숙명여자대학교" })

    const updated = await mockSchoolApi.update(
      GISU_ID,
      null,
      "101",
      input,
      before.revision,
    )
    const after = await mockSchoolApi.detail(GISU_ID, null, "101")
    expect(updated.revision).not.toBe(before.revision)
    expect(after.revision).toBe(updated.revision)

    await expect(
      mockSchoolApi.update(
        GISU_ID,
        null,
        "101",
        { ...input, memo: "바뀌면 안 됨" },
        before.revision,
      ),
    ).rejects.toThrow(mockApi.SchoolRevisionConflictError)
    expect(await mockSchoolApi.detail(GISU_ID, null, "101")).toEqual(after)
  })

  it("옛 revision의 삭제는 거절해 남겨 두고, 지부에 배정된 학교는 revision보다 배정 충돌이 먼저다", async () => {
    const { schoolApi: mockSchoolApi } = mockApi

    await expect(
      mockSchoolApi.remove(GISU_ID, null, "101", "old"),
    ).rejects.toThrow(mockApi.SchoolDeleteConflictError)

    await mockSchoolApi.create(
      GISU_ID,
      null,
      schoolInput({ schoolName: "고려대학교" }),
    )
    const created = (await mockSchoolApi.list(GISU_ID, null)).find(
      (school) => school.schoolName === "고려대학교",
    )
    const schoolId = created?.schoolId ?? ""
    const before = await mockSchoolApi.detail(GISU_ID, null, schoolId)

    await expect(
      mockSchoolApi.remove(GISU_ID, null, schoolId, "old"),
    ).rejects.toThrow(mockApi.SchoolRevisionConflictError)
    expect(await mockSchoolApi.detail(GISU_ID, null, schoolId)).toEqual(before)

    await mockSchoolApi.remove(GISU_ID, null, schoolId, before.revision)
    await expect(mockSchoolApi.detail(GISU_ID, null, schoolId)).rejects.toThrow(
      mockApi.SchoolNotFoundError,
    )
  })

  describe("로고 객체 URL", () => {
    const createObjectURL = vi.fn<(file: Blob) => string>()
    const revokeObjectURL = vi.fn<(url: string) => void>()
    const original = {
      create: Object.getOwnPropertyDescriptor(URL, "createObjectURL"),
      revoke: Object.getOwnPropertyDescriptor(URL, "revokeObjectURL"),
    }

    function restore(
      key: "createObjectURL" | "revokeObjectURL",
      descriptor: PropertyDescriptor | undefined,
    ) {
      if (descriptor) Object.defineProperty(URL, key, descriptor)
      else Reflect.deleteProperty(URL, key)
    }

    beforeEach(() => {
      let count = 0
      createObjectURL.mockImplementation(() => {
        count += 1
        return `blob:mock/${count}`
      })
      Object.defineProperty(URL, "createObjectURL", {
        configurable: true,
        writable: true,
        value: createObjectURL,
      })
      Object.defineProperty(URL, "revokeObjectURL", {
        configurable: true,
        writable: true,
        value: revokeObjectURL,
      })
    })

    afterEach(() => {
      restore("createObjectURL", original.create)
      restore("revokeObjectURL", original.revoke)
      createObjectURL.mockReset()
      revokeObjectURL.mockReset()
    })

    const findByName = async (schoolName: string) =>
      (await mockApi.schoolApi.list(GISU_ID, null)).find(
        (school) => school.schoolName === schoolName,
      )

    it("새 로고 파일로 자기 URL을 만들어 저장하고 폼의 미리보기 URL은 쓰지 않는다", async () => {
      await mockApi.schoolApi.create(
        GISU_ID,
        null,
        schoolInput({ schoolName: "고려대학교" }),
      )

      expect(createObjectURL).toHaveBeenCalledWith(logoFile)
      expect((await findByName("고려대학교"))?.logoUrl).toBe("blob:mock/1")
    })

    it("이름이 겹쳐 거절한 등록은 URL을 만들지 않는다", async () => {
      await expect(
        mockApi.schoolApi.create(
          GISU_ID,
          null,
          schoolInput({ schoolName: "중앙대학교" }),
        ),
      ).rejects.toThrow(mockApi.SchoolDuplicateError)
      expect(createObjectURL).not.toHaveBeenCalled()
    })

    it("로고를 바꾸지 않은 수정은 기존 URL을 유지하고, 새 파일로 바꾸면 이전 mock URL을 해제한다", async () => {
      await mockApi.schoolApi.create(
        GISU_ID,
        null,
        schoolInput({ schoolName: "고려대학교" }),
      )
      const created = await findByName("고려대학교")
      const schoolId = created?.schoolId ?? ""

      await mockApi.schoolApi.update(
        GISU_ID,
        null,
        schoolId,
        schoolInput({
          schoolName: "고려대학교",
          logoFile: null,
          logoUrl: "blob:mock/1",
        }),
        null,
      )
      expect(createObjectURL).toHaveBeenCalledTimes(1)
      expect(revokeObjectURL).not.toHaveBeenCalled()
      expect((await findByName("고려대학교"))?.logoUrl).toBe("blob:mock/1")

      await mockApi.schoolApi.update(
        GISU_ID,
        null,
        schoolId,
        schoolInput({ schoolName: "고려대학교" }),
        null,
      )
      expect(revokeObjectURL).toHaveBeenCalledWith("blob:mock/1")
      expect((await findByName("고려대학교"))?.logoUrl).toBe("blob:mock/2")
    })

    it("학교를 지우면 mock이 만든 로고 URL을 해제한다", async () => {
      await mockApi.schoolApi.create(
        GISU_ID,
        null,
        schoolInput({ schoolName: "고려대학교" }),
      )
      const created = await findByName("고려대학교")

      await mockApi.schoolApi.remove(
        GISU_ID,
        null,
        created?.schoolId ?? "",
        null,
      )

      expect(revokeObjectURL).toHaveBeenCalledWith("blob:mock/1")
    })
  })
})
