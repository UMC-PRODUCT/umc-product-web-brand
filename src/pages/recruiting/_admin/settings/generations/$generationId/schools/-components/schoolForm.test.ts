import { describe, expect, it } from "vitest"

import { type SchoolDetail } from "@/api/school.types"

import {
  EMPTY_SCHOOL_FORM,
  getChangedSchoolFormFields,
  getOverlappingSchoolFormFields,
  isSchoolFormDirty,
  mergeSchoolFormValues,
  SCHOOL_ERROR,
  type SchoolFormValues,
  toSchoolFormValues,
  toSchoolInput,
  validateSchoolForm,
} from "./schoolForm"

const VALID: SchoolFormValues = {
  schoolName: "한국공학대학교",
  shortName: "한공대",
  logoUrl: "https://example.com/logo.png",
  logoFile: null,
  instagramUrl: "https://instagram.com/umc_tuk",
  youtubeUrl: "https://youtube.com/@umc_tuk",
  kakaoUrl: "https://open.kakao.com/o/umc_tuk",
  memo: "11기 신규 참여",
}

describe("validateSchoolForm", () => {
  it("필수 항목이 모두 채워져 있으면 오류가 없다", () => {
    expect(validateSchoolForm(VALID)).toEqual({})
  })

  it("선택 항목인 외부 링크와 메모는 비어 있거나 임의 문자열이어도 오류가 없다", () => {
    expect(
      validateSchoolForm({
        ...VALID,
        instagramUrl: "",
        youtubeUrl: "",
        kakaoUrl: "",
        memo: "",
      }),
    ).toEqual({})
    expect(
      validateSchoolForm({
        ...VALID,
        instagramUrl: "@umc_tuk",
        youtubeUrl: "형식 무관",
        kakaoUrl: "오픈채팅",
        memo: "메모",
      }),
    ).toEqual({})
  })

  it("공식 이름과 약칭은 비어 있거나 공백만 있으면 필수 오류다", () => {
    expect(validateSchoolForm({ ...VALID, schoolName: "" })).toEqual({
      schoolName: SCHOOL_ERROR.required,
    })
    expect(validateSchoolForm({ ...VALID, schoolName: "   " })).toEqual({
      schoolName: SCHOOL_ERROR.required,
    })
    expect(validateSchoolForm({ ...VALID, shortName: "" })).toEqual({
      shortName: SCHOOL_ERROR.required,
    })
    expect(validateSchoolForm({ ...VALID, shortName: "\t \n" })).toEqual({
      shortName: SCHOOL_ERROR.required,
    })
  })

  it("로고가 비어 있으면 필수 오류다", () => {
    expect(validateSchoolForm({ ...VALID, logoUrl: null })).toEqual({
      logoUrl: SCHOOL_ERROR.required,
    })
    expect(validateSchoolForm({ ...VALID, logoUrl: "" })).toEqual({
      logoUrl: SCHOOL_ERROR.required,
    })
  })

  it("필수 항목이 모두 비어 있으면 세 칸에만 오류를 반환하고 선택 항목은 오류로 치지 않는다", () => {
    expect(validateSchoolForm(EMPTY_SCHOOL_FORM)).toEqual({
      schoolName: SCHOOL_ERROR.required,
      shortName: SCHOOL_ERROR.required,
      logoUrl: SCHOOL_ERROR.required,
    })
  })
})

describe("toSchoolInput", () => {
  it("모든 문자열 필드의 앞뒤 공백을 제거하고 logoUrl과 logoFile은 그대로 유지한다", () => {
    const logoFile = new File(["png"], "logo.png", { type: "image/png" })
    expect(
      toSchoolInput({
        schoolName: "  한국공학대학교  ",
        shortName: " 한공대\t",
        logoUrl: "blob:https://example.com/1234",
        logoFile,
        instagramUrl: "  https://instagram.com/umc_tuk  ",
        youtubeUrl: "\nhttps://youtube.com/@umc_tuk ",
        kakaoUrl: "  https://open.kakao.com/o/umc_tuk",
        memo: "  비고 사항  ",
      }),
    ).toEqual({
      schoolName: "한국공학대학교",
      shortName: "한공대",
      logoUrl: "blob:https://example.com/1234",
      logoFile,
      instagramUrl: "https://instagram.com/umc_tuk",
      youtubeUrl: "https://youtube.com/@umc_tuk",
      kakaoUrl: "https://open.kakao.com/o/umc_tuk",
      memo: "비고 사항",
    })
  })

  it("logoUrl이 null이면 null을 유지한다", () => {
    expect(
      toSchoolInput({ ...EMPTY_SCHOOL_FORM, schoolName: " 가천대 " }),
    ).toEqual({
      ...EMPTY_SCHOOL_FORM,
      schoolName: "가천대",
      logoUrl: null,
    })
  })
})

describe("toSchoolFormValues", () => {
  it("상세 응답에서 schoolId, 지부, 인원수 등 입력 외 필드를 제외한다", () => {
    const { logoFile: _logoFile, ...fields } = VALID
    const detail: SchoolDetail = {
      revision: "rev-1",
      schoolId: "school-1",
      chapterId: "chapter-1",
      chapterName: "Leo",
      memberCount: 24,
      canEdit: true,
      ...fields,
    }

    const result = toSchoolFormValues(detail)
    expect(result).toEqual(VALID)
    expect("schoolId" in result).toBe(false)
    expect("chapterId" in result).toBe(false)
    expect("chapterName" in result).toBe(false)
    expect("memberCount" in result).toBe(false)
    expect("canEdit" in result).toBe(false)
  })
})

describe("isSchoolFormDirty", () => {
  it("모든 필드가 같으면 false다", () => {
    expect(isSchoolFormDirty(EMPTY_SCHOOL_FORM, { ...EMPTY_SCHOOL_FORM })).toBe(
      false,
    )
    expect(isSchoolFormDirty(VALID, { ...VALID })).toBe(false)
  })

  it("어느 한 필드라도 바뀌면 true다", () => {
    const cases: SchoolFormValues[] = [
      { ...VALID, schoolName: "가천대학교" },
      { ...VALID, shortName: "가천대" },
      { ...VALID, logoUrl: null },
      { ...VALID, logoUrl: "https://example.com/other.svg" },
      {
        ...VALID,
        logoFile: new File(["svg"], "other.svg", { type: "image/svg+xml" }),
      },
      { ...VALID, instagramUrl: "" },
      { ...VALID, youtubeUrl: "https://youtube.com/@other" },
      { ...VALID, kakaoUrl: "https://open.kakao.com/o/other" },
      { ...VALID, memo: "수정된 메모" },
    ]
    for (const current of cases) {
      expect(isSchoolFormDirty(VALID, current)).toBe(true)
    }
  })

  it("앞뒤 공백 변경도 trim하지 않고 변경으로 판단한다", () => {
    expect(
      isSchoolFormDirty(VALID, {
        ...VALID,
        schoolName: `${VALID.schoolName} `,
      }),
    ).toBe(true)
  })
})

describe("mergeSchoolFormValues", () => {
  const LATEST: SchoolFormValues = {
    ...VALID,
    shortName: "한국공대",
    logoUrl: "https://example.com/new-logo.png",
    memo: "다른 운영진이 고친 메모",
  }

  it("고치지 않은 칸은 새 서버 값으로 바꾸고 고친 칸은 유지한다", () => {
    const current = { ...VALID, memo: "입력 중인 메모" }

    expect(mergeSchoolFormValues(VALID, LATEST, current)).toEqual({
      ...LATEST,
      memo: "입력 중인 메모",
    })
  })

  it("로고를 고치지 않았으면 새 서버 로고를 쓴다", () => {
    expect(mergeSchoolFormValues(VALID, LATEST, { ...VALID }).logoUrl).toBe(
      LATEST.logoUrl,
    )
  })

  it("새 로고 파일을 골랐거나 로고를 지웠으면 로고를 유지한다", () => {
    const file = new File(["png"], "logo.png", { type: "image/png" })
    const picked = { ...VALID, logoUrl: "blob:picked", logoFile: file }
    const removed = { ...VALID, logoUrl: null }

    expect(mergeSchoolFormValues(VALID, LATEST, picked)).toMatchObject({
      logoUrl: "blob:picked",
      logoFile: file,
    })
    expect(mergeSchoolFormValues(VALID, LATEST, removed).logoUrl).toBeNull()
  })
})

describe("getChangedSchoolFormFields", () => {
  it("모든 칸이 같으면 빈 배열이다", () => {
    expect(getChangedSchoolFormFields(VALID, { ...VALID })).toEqual([])
  })

  it("바뀐 칸만 폼 순서대로 돌려준다", () => {
    expect(
      getChangedSchoolFormFields(VALID, {
        ...VALID,
        memo: "새 메모",
        schoolName: "새 이름",
      }),
    ).toEqual(["schoolName", "memo"])
  })

  it("재조회로 빈 로고가 채워지면 logoUrl을 바뀐 칸으로 본다", () => {
    const before = { ...VALID, logoUrl: null }
    const merged = mergeSchoolFormValues(before, VALID, before)

    expect(getChangedSchoolFormFields(before, merged)).toEqual(["logoUrl"])
  })
})

describe("getOverlappingSchoolFormFields", () => {
  it("고친 칸 중 서버 값도 다르게 바뀐 칸만 돌려준다", () => {
    const latest = { ...VALID, memo: "서버 메모", shortName: "서버 약칭" }
    const current = {
      ...VALID,
      memo: "내 메모",
      instagramUrl: "https://instagram.com/mine",
    }

    expect(getOverlappingSchoolFormFields(VALID, latest, current)).toEqual([
      "memo",
    ])
  })

  it("같은 값으로 고쳤으면 겹친 것으로 보지 않는다", () => {
    const latest = { ...VALID, memo: "같은 메모" }

    expect(getOverlappingSchoolFormFields(VALID, latest, latest)).toEqual([])
  })

  it("로고는 서명 쿼리만 바뀌면 겹친 것으로 보지 않고 파일이 바뀌면 겹친 것으로 본다", () => {
    const base = { ...VALID, logoUrl: "https://s3.example.com/a.png?sig=1" }
    const picked = {
      ...base,
      logoUrl: "blob:picked",
      logoFile: new File(["png"], "logo.png", { type: "image/png" }),
    }
    const receive = (logoUrl: string) =>
      getOverlappingSchoolFormFields(base, { ...base, logoUrl }, picked)

    expect(receive("https://s3.example.com/a.png?sig=2")).toEqual([])
    expect(receive("https://s3.example.com/b.png?sig=2")).toEqual(["logoUrl"])
  })
})
