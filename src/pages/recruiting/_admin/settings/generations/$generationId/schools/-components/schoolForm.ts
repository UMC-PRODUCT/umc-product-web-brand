// 학교 등록·수정 폼의 값, 변환, 저장 전 검사

import { type SchoolDetail, type SchoolInput } from "@/api/school.types"

export type SchoolFormValues = SchoolInput

export type SchoolFormField = keyof SchoolFormValues

export type SchoolFormErrors = Partial<Record<SchoolFormField, string>>

export const EMPTY_SCHOOL_FORM: SchoolFormValues = {
  schoolName: "",
  shortName: "",
  logoUrl: null,
  logoFile: null,
  instagramUrl: "",
  youtubeUrl: "",
  kakaoUrl: "",
  memo: "",
}

// Figma 1665:261933 토스트 케이스. 필수 항목 누락은 칸 아래가 아니라 토스트로 알린다
export const SCHOOL_ERROR = {
  required: "필수 항목을 입력해 주세요.",
} as const

// 디자인 시스템 ImageThumbnailEditor에 넘기는 로고 파일 제한 (PNG·SVG, 5MB 이하)
export const SCHOOL_LOGO_ACCEPT = ["image/png", "image/svg+xml"] as const

export const SCHOOL_LOGO_MAX_SIZE = 5 * 1024 * 1024

// Figma에 파일 거부 문구가 없어 토스트 규칙(무엇이 안 되는지와 기준)에 맞춰 적었다. 디자이너 확인 필요
export const SCHOOL_LOGO_REJECT_MESSAGE: Record<"type" | "size", string> = {
  type: "PNG, SVG 파일만 올릴 수 있어요.",
  size: "5MB 이하 파일만 올릴 수 있어요.",
}

// 기획 결정으로 메모는 최대 200자까지 입력할 수 있다
export const SCHOOL_MEMO_MAX_LENGTH = 200

// 상세 응답에서 폼 입력 필드만 추려 수정 화면 초깃값으로 쓴다. 새로 고른 로고 파일은 없다
export function toSchoolFormValues(detail: SchoolDetail): SchoolFormValues {
  return {
    schoolName: detail.schoolName,
    shortName: detail.shortName,
    logoUrl: detail.logoUrl,
    logoFile: null,
    instagramUrl: detail.instagramUrl,
    youtubeUrl: detail.youtubeUrl,
    kakaoUrl: detail.kakaoUrl,
    memo: detail.memo,
  }
}

// 외부 링크는 별도 형식·도메인 검사 없이 입력한 값을 앞뒤 공백만 정리해 저장한다.
// 로고 파일은 그대로 넘겨 API 함수가 업로드한다
export function toSchoolInput(values: SchoolFormValues): SchoolInput {
  return {
    schoolName: values.schoolName.trim(),
    shortName: values.shortName.trim(),
    logoUrl: values.logoUrl,
    logoFile: values.logoFile,
    instagramUrl: values.instagramUrl.trim(),
    youtubeUrl: values.youtubeUrl.trim(),
    kakaoUrl: values.kakaoUrl.trim(),
    memo: values.memo.trim(),
  }
}

export function validateSchoolForm(values: SchoolFormValues): SchoolFormErrors {
  const errors: SchoolFormErrors = {}
  if (values.schoolName.trim() === "") {
    errors.schoolName = SCHOOL_ERROR.required
  }
  if (values.shortName.trim() === "") {
    errors.shortName = SCHOOL_ERROR.required
  }
  if (!values.logoUrl?.trim()) {
    errors.logoUrl = SCHOOL_ERROR.required
  }
  return errors
}

// 초기화 버튼으로 되돌릴 변경이 있는지 판별한다. 공백 입력도 변경으로 보아 trim하지 않고 비교한다
export function isSchoolFormDirty(
  initial: SchoolFormValues,
  current: SchoolFormValues,
): boolean {
  return (Object.keys(EMPTY_SCHOOL_FORM) as SchoolFormField[]).some(
    (key) => initial[key] !== current[key],
  )
}

const TEXT_FIELDS = [
  "schoolName",
  "shortName",
  "instagramUrl",
  "youtubeUrl",
  "kakaoUrl",
  "memo",
] as const satisfies readonly SchoolFormField[]

// 폼을 연 뒤 서버 값을 다시 받았을 때 편집 중인 값과 합친다.
// 사용자가 고치지 않은 칸(이전 서버 값 그대로)만 새 서버 값으로 바꾸고, 고친 칸은 그대로 둔다.
// 로고는 새 파일을 골랐거나 지웠으면 고친 것으로 보고 logoUrl·logoFile을 함께 유지한다
export function mergeSchoolFormValues(
  previousBase: SchoolFormValues,
  nextBase: SchoolFormValues,
  current: SchoolFormValues,
): SchoolFormValues {
  const merged: SchoolFormValues = { ...current }
  for (const field of TEXT_FIELDS) {
    if (current[field] === previousBase[field]) merged[field] = nextBase[field]
  }
  const logoUntouched =
    current.logoFile === null && current.logoUrl === previousBase.logoUrl
  if (logoUntouched) {
    merged.logoUrl = nextBase.logoUrl
    merged.logoFile = nextBase.logoFile
  }
  return merged
}

// 서버의 로고 URL은 조회할 때마다 서명 쿼리가 바뀌므로 파일 경로만 비교한다
function isSameLogoUrl(a: string | null, b: string | null): boolean {
  return a?.split("?")[0] === b?.split("?")[0]
}

// 사용자가 고친 칸 중 서버 값도 다르게 바뀐 칸을 돌려준다. 그대로 저장하면 다른 사람의 수정을 덮어쓰므로 화면이 알린다
export function getOverlappingSchoolFormFields(
  previousBase: SchoolFormValues,
  nextBase: SchoolFormValues,
  current: SchoolFormValues,
): SchoolFormField[] {
  const overlapping: SchoolFormField[] = TEXT_FIELDS.filter(
    (field) =>
      current[field] !== previousBase[field] &&
      nextBase[field] !== previousBase[field] &&
      current[field] !== nextBase[field],
  )
  const logoEdited =
    current.logoFile !== null || current.logoUrl !== previousBase.logoUrl
  if (
    logoEdited &&
    !isSameLogoUrl(nextBase.logoUrl, previousBase.logoUrl) &&
    !isSameLogoUrl(nextBase.logoUrl, current.logoUrl)
  ) {
    overlapping.push("logoUrl")
  }
  return overlapping
}

// 병합 전후 값을 비교해 바뀐 칸을 돌려준다. 재조회 값이 채운 칸의 저장 오류를 지울 때 쓴다
export function getChangedSchoolFormFields(
  before: SchoolFormValues,
  after: SchoolFormValues,
): SchoolFormField[] {
  return (Object.keys(EMPTY_SCHOOL_FORM) as SchoolFormField[]).filter(
    (key) => before[key] !== after[key],
  )
}
