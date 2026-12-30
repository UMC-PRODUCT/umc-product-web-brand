import {
  CheckCircleIcon,
  WarningIcon,
  WarningTriangleIcon,
} from "@umc-product/icons"
import {
  Button,
  Dialog,
  ImageThumbnailEditor,
  type ImageThumbnailEditorRejection,
  SectionHeader,
  TextArea,
  useToast,
} from "@umc-product/react"
import {
  type FormEvent,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from "react"

import {
  SchoolDuplicateError,
  SchoolRevisionConflictError,
} from "@/api/school.api"
import { type SchoolInput } from "@/api/school.types"
import { BoxInput } from "@/components/recruiting/BoxInput"
import { cn } from "@/utils/cn"

import {
  getChangedSchoolFormFields,
  getOverlappingSchoolFormFields,
  isSchoolFormDirty,
  mergeSchoolFormValues,
  SCHOOL_ERROR,
  SCHOOL_LOGO_ACCEPT,
  SCHOOL_LOGO_MAX_SIZE,
  SCHOOL_LOGO_REJECT_MESSAGE,
  SCHOOL_MEMO_MAX_LENGTH,
  type SchoolFormErrors,
  type SchoolFormField,
  type SchoolFormValues,
  toSchoolInput,
  validateSchoolForm,
} from "./schoolForm"

// 등록·수정·삭제 토스트는 라우트와 폼에서 띄운다. 문구 기준을 이 파일 상단에 모아 둔다
export const SCHOOL_CREATED_MESSAGE = "학교 등록이 완료되었어요."
export const SCHOOL_UPDATED_MESSAGE = "학교 정보 수정이 완료되었어요."
export const SCHOOL_DELETED_MESSAGE = "학교 정보가 삭제되었어요."
export const SCHOOL_DELETE_ASSIGNED_MESSAGE =
  "지부에 배정된 학교는 삭제할 수 없어요. 지부 관리에서 배정을 해제해 주세요."
export const SCHOOL_DELETE_FAILED_MESSAGE =
  "학교를 삭제하지 못했어요. 잠시 후 다시 시도해 주세요."
export const SCHOOL_DUPLICATE_MESSAGE = "이미 등록된 학교예요."
export const SCHOOL_SAVE_FAILED_MESSAGE =
  "학교 정보를 저장하지 못했어요. 잠시 후 다시 시도해 주세요."
// 조회한 뒤 학교 정보가 바뀌어 서버가 거절했을 때(409 ORGANIZATION-0112). 시안에 없는 문구라 디자이너 확인 필요
export const SCHOOL_UPDATE_CONFLICT_MESSAGE =
  "학교 정보가 변경됐어요. 최신 정보를 확인한 뒤 다시 저장해 주세요."
export const SCHOOL_DELETE_CONFLICT_MESSAGE =
  "학교 정보가 변경됐어요. 최신 정보를 확인한 뒤 다시 삭제해 주세요."

const SCHOOL_FIELD_LABEL: Record<SchoolFormField, string> = {
  schoolName: "공식 이름",
  shortName: "약칭",
  logoUrl: "학교 대표 로고",
  logoFile: "학교 대표 로고",
  instagramUrl: "Instagram",
  youtubeUrl: "Youtube",
  kakaoUrl: "Kakao",
  memo: "메모 사항",
}

// 고치고 있던 칸이 다른 곳에서도 바뀌었을 때. 입력은 남아 있어 저장하면 상대의 수정을 덮어쓴다
export function getSchoolOverlapMessage(
  fields: readonly SchoolFormField[],
): string {
  const labels = fields.map((field) => SCHOOL_FIELD_LABEL[field]).join(", ")
  return `다른 곳에서 변경된 항목이 있어요(${labels}). 저장하면 지금 입력한 내용으로 바뀌어요.`
}
// Figma Toast Bottom은 폭 400 고정이다. 디자인 시스템 토스트는 기본이 글자 폭이라 따로 넘긴다
export const SCHOOL_TOAST_WIDTH = 400

interface SchoolInfoFormProps {
  mode: "create" | "edit"
  initialValues: SchoolFormValues
  // initialValues와 함께 조회한 편집 버전. 충돌 뒤 최신 값이 폼에 들어왔는지 판단한다
  revision?: string | null
  // false면 다른 학교 상세(Figma 2032:257628) 읽기 전용 상태. 이름·링크는 텍스트, 로고는 이미지, 메모는 비활성 TextArea로 보여 준다
  canEdit: boolean
  // 수정 화면에서 중앙 운영진 등 삭제 권한이 있을 때만 학교 삭제 버튼을 보여 준다
  canDelete?: boolean
  // 편집 버전 충돌이면 최신 상세를 다시 받은 뒤 SchoolRevisionConflictError를 던진다
  onSubmit: (input: SchoolInput) => Promise<void>
  onDelete?: () => Promise<void>
  // 읽기 전용 상세 하단의 확인 버튼을 눌렀을 때 실행한다
  onConfirm?: () => void
}

// Figma 학교 등록(1665:261544)·학교 상세 수정(1705:283220)·다른 학교 상세(2032:257628) 폼 카드와 아래 버튼 줄
export function SchoolInfoForm({
  mode,
  initialValues,
  revision = null,
  canEdit,
  canDelete = false,
  onSubmit,
  onDelete,
  onConfirm,
}: SchoolInfoFormProps) {
  const toast = useToast()
  const formRef = useRef<HTMLFormElement>(null)
  const logoInputRef = useRef<HTMLInputElement>(null)
  // 이 컴포넌트가 URL.createObjectURL로 만든 미리보기 URL만 추적해 교체·삭제·초기화·언마운트 시 해제한다
  const createdObjectUrlRef = useRef<string | null>(null)

  const ids = {
    nameSection: useId(),
    schoolName: useId(),
    shortName: useId(),
    shortNameHelp: useId(),
    logoSection: useId(),
    logoHelp: useId(),
    linksSection: useId(),
    instagramUrl: useId(),
    youtubeUrl: useId(),
    kakaoUrl: useId(),
    memoSection: useId(),
    requiredError: useId(),
  }

  const [values, setValues] = useState<SchoolFormValues>(initialValues)
  // 마지막으로 받은 서버 값. 초기화와 재조회 병합의 기준이다
  const [baseValues, setBaseValues] = useState<SchoolFormValues>(initialValues)
  const [errors, setErrors] = useState<SchoolFormErrors>({})
  const [dialog, setDialog] = useState<"reset" | "delete" | null>(null)
  const [pending, setPending] = useState<"save" | "delete" | null>(null)
  // 고친 칸 중 다시 받은 서버 값도 바뀐 칸. 아래 effect가 토스트로 알리고 비운다
  const [overlappingFields, setOverlappingFields] = useState<SchoolFormField[]>(
    [],
  )
  // 저장이 충돌로 거절된 편집 버전. 최신 값이 폼에 들어오면 토스트로 알리고 비운다
  const [rejectedRevision, setRejectedRevision] = useState<string | null>(null)

  // 캐시로 폼을 먼저 연 뒤 재조회로 최신 값이 오면 고치지 않은 칸만 바꾼다.
  // 그대로 두면 손대지 않은 칸(예: 다른 운영진이 고친 메모)이 옛 값으로 저장 요청에 실린다.
  // 서버 값으로 채워진 칸은 직접 입력했을 때처럼 저장 오류를 지우고, 바뀌지 않은 칸의 오류는 둔다
  if (isSchoolFormDirty(baseValues, initialValues)) {
    const merged = mergeSchoolFormValues(baseValues, initialValues, values)
    const changedFields = getChangedSchoolFormFields(values, merged)
    const overlapping = getOverlappingSchoolFormFields(
      baseValues,
      initialValues,
      values,
    )
    setBaseValues(initialValues)
    setValues(merged)
    if (overlapping.length > 0) setOverlappingFields(overlapping)
    if (changedFields.some((field) => errors[field])) {
      setErrors((current) => {
        const next = { ...current }
        for (const field of changedFields) delete next[field]
        return next
      })
    }
  }

  // 충돌 안내는 저장이 끝나고 최신 값이 폼에 합쳐진 뒤에 한 번만 띄운다.
  // 먼저 띄우면 겹친 칸을 아직 몰라 일반 안내와 겹친 칸 안내가 잇따라 뜬다
  useEffect(() => {
    if (pending !== null) return
    const isNothingToNotify =
      rejectedRevision === null
        ? overlappingFields.length === 0
        : rejectedRevision === revision
    if (isNothingToNotify) return

    toast.show({
      message:
        overlappingFields.length > 0
          ? getSchoolOverlapMessage(overlappingFields)
          : SCHOOL_UPDATE_CONFLICT_MESSAGE,
      color: "error",
      icon: <WarningIcon weight="fill" />,
      width: SCHOOL_TOAST_WIDTH,
    })
    setOverlappingFields([])
    setRejectedRevision(null)
  }, [pending, rejectedRevision, revision, overlappingFields, toast])

  const revokeCreatedObjectUrl = () => {
    if (createdObjectUrlRef.current) {
      URL.revokeObjectURL(createdObjectUrlRef.current)
      createdObjectUrlRef.current = null
    }
  }

  useEffect(() => {
    return () => {
      if (createdObjectUrlRef.current) {
        URL.revokeObjectURL(createdObjectUrlRef.current)
        createdObjectUrlRef.current = null
      }
    }
  }, [])

  const readOnly = !canEdit
  const showDelete = mode === "edit" && canDelete && canEdit
  const showRequiredError = Object.keys(errors).length > 0

  // 토스트가 사라져도 화면 낭독기로 필수 누락 이유를 들을 수 있도록 숨긴 문구를 연결한다
  const describedBy = (field: SchoolFormField) => {
    const describers = [
      field === "shortName" ? ids.shortNameHelp : undefined,
      field === "logoUrl" ? ids.logoHelp : undefined,
      errors[field] ? ids.requiredError : undefined,
    ].filter(Boolean)
    return describers.length > 0 ? describers.join(" ") : undefined
  }

  const clearError = (field: SchoolFormField) => {
    setErrors((current) => {
      if (!current[field]) return current
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  const handleTextChange = (
    field: Exclude<SchoolFormField, "logoUrl" | "logoFile">,
    nextValue: string,
  ) => {
    setValues((current) => ({ ...current, [field]: nextValue }))
    clearError(field)
  }

  const handleLogoChange = (file: File) => {
    revokeCreatedObjectUrl()
    const nextUrl = URL.createObjectURL(file)
    createdObjectUrlRef.current = nextUrl
    setValues((current) => ({ ...current, logoUrl: nextUrl, logoFile: file }))
    clearError("logoUrl")
  }

  const handleLogoRemove = () => {
    revokeCreatedObjectUrl()
    setValues((current) => ({ ...current, logoUrl: null, logoFile: null }))
  }

  const handleLogoReject = ({ reason }: ImageThumbnailEditorRejection) => {
    toast.show({
      message: SCHOOL_LOGO_REJECT_MESSAGE[reason],
      color: "error",
      icon: <WarningIcon weight="fill" />,
      width: SCHOOL_TOAST_WIDTH,
    })
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (!canEdit || pending !== null) return

    const nextErrors = validateSchoolForm(values)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      toast.show({
        message: SCHOOL_ERROR.required,
        color: "error",
        icon: <WarningIcon weight="fill" />,
        width: SCHOOL_TOAST_WIDTH,
      })
      // 다시 그린 뒤 첫 오류 칸으로 초점을 옮겨 무엇을 입력해야 하는지 알린다
      requestAnimationFrame(() =>
        formRef.current
          ?.querySelector<HTMLElement>("[aria-invalid='true']")
          ?.focus(),
      )
      return
    }

    setPending("save")
    try {
      await onSubmit(toSchoolInput(values))
      // 저장한 값이 재조회로 돌아온 것이라 알리지 않는다
      setOverlappingFields([])
    } catch (error) {
      if (error instanceof SchoolRevisionConflictError) {
        setRejectedRevision(revision)
        return
      }
      // Figma Toast Bottom Type=Error(1665:261936): 중복 학교는 채운 CheckCircleIcon, 그 밖의 실패는 WarningIcon
      const isDuplicate = error instanceof SchoolDuplicateError
      toast.show({
        message: isDuplicate
          ? SCHOOL_DUPLICATE_MESSAGE
          : SCHOOL_SAVE_FAILED_MESSAGE,
        color: "error",
        icon: isDuplicate ? (
          <CheckCircleIcon weight="fill" />
        ) : (
          <WarningIcon weight="fill" />
        ),
        width: SCHOOL_TOAST_WIDTH,
      })
    } finally {
      setPending(null)
    }
  }

  const reset = () => {
    revokeCreatedObjectUrl()
    setValues(baseValues)
    setErrors({})
  }

  const remove = async () => {
    if (!onDelete) return
    setPending("delete")
    try {
      await onDelete()
    } finally {
      setPending(null)
    }
  }

  return (
    <>
      <form
        className="flex flex-col gap-(--umc-spacing-gap-16)"
        noValidate
        onSubmit={handleSubmit}
        ref={formRef}
      >
        <div
          className={cn(
            // Figma 카드: 흰 배경, 1px 안쪽 테두리 #eff0f0(border-neutral-weaker-100), 모서리 14, 섹션 간격 56
            "flex flex-col gap-[56px] rounded-(--umc-radius-14) border border-neutral-weaker-100 bg-white",
            // Figma 카드 여백 36 32 34 32에서 안쪽 테두리 1px을 뺐다
            "pt-[35px] pr-[31px] pb-[33px] pl-[31px]",
          )}
        >
          {/* 01 학교 이름 */}
          <section
            aria-labelledby={ids.nameSection}
            className="flex flex-col gap-(--umc-spacing-gap-16)"
          >
            <SectionHeader
              id={ids.nameSection}
              number="01"
              required={canEdit}
              size="md"
              title="학교 이름"
            />
            {readOnly ? (
              /* Figma 읽기 전용 행 높이 44, 행 사이 간격 0 */
              <dl className="flex flex-col px-(--umc-spacing-padding-32)">
                <ReadOnlyRow label="공식 이름" value={values.schoolName} />
                <ReadOnlyRow label="약칭" value={values.shortName} />
              </dl>
            ) : (
              <div className="flex flex-col gap-(--umc-spacing-gap-12) px-(--umc-spacing-padding-32)">
                <FieldRow htmlFor={ids.schoolName} label="공식 이름">
                  <BoxInput
                    aria-describedby={describedBy("schoolName")}
                    autoComplete="off"
                    fieldClassName="w-[350px]"
                    id={ids.schoolName}
                    invalid={Boolean(errors.schoolName)}
                    onChange={(event) =>
                      handleTextChange("schoolName", event.target.value)
                    }
                    placeholder="한국대학교"
                    required
                    size="md"
                    value={values.schoolName}
                  />
                </FieldRow>
                <div className="flex flex-col gap-(--umc-spacing-gap-8)">
                  <FieldRow htmlFor={ids.shortName} label="약칭">
                    <BoxInput
                      aria-describedby={describedBy("shortName")}
                      autoComplete="off"
                      fieldClassName="w-[350px]"
                      id={ids.shortName}
                      invalid={Boolean(errors.shortName)}
                      onChange={(event) =>
                        handleTextChange("shortName", event.target.value)
                      }
                      placeholder="한국대"
                      required
                      size="md"
                      value={values.shortName}
                    />
                  </FieldRow>
                  {/* Figma 약칭 예시 캡션: 왼쪽 들여쓰기 100 */}
                  <FieldCaption className="pl-[100px]" id={ids.shortNameHelp}>
                    * 예시: 한국대학교 → 한국대
                  </FieldCaption>
                </div>
              </div>
            )}
          </section>

          {/* 02 학교 대표 로고 */}
          <section
            aria-labelledby={ids.logoSection}
            className="flex flex-col gap-(--umc-spacing-gap-16)"
          >
            <SectionHeader
              id={ids.logoSection}
              number="02"
              required={canEdit}
              size="md"
              title="학교 대표 로고"
            />
            {readOnly ? (
              <div className="px-(--umc-spacing-padding-32) py-(--umc-spacing-padding-6)">
                {values.logoUrl ? (
                  <img
                    alt={`${values.schoolName} 로고`}
                    className="size-[120px] rounded-(--umc-radius-14) object-cover"
                    src={values.logoUrl}
                  />
                ) : (
                  /* 로고는 필수라 실제 데이터에는 항상 있지만 목 데이터처럼 비어 있으면 120×120 자리 표시자를 보여 준다 */
                  <div
                    aria-label="등록된 로고가 없어요"
                    className="size-[120px] rounded-(--umc-radius-14) bg-fill-neutral-medium-100"
                    role="img"
                  />
                )}
              </div>
            ) : (
              <div className="flex items-center gap-(--umc-spacing-gap-16) px-(--umc-spacing-padding-32)">
                {/* Figma 로고 업로드 영역 상하 여백 6 */}
                <div className="shrink-0 py-(--umc-spacing-padding-6)">
                  <ImageThumbnailEditor
                    accept={SCHOOL_LOGO_ACCEPT}
                    aria-describedby={describedBy("logoUrl")}
                    aria-invalid={Boolean(errors.logoUrl) || undefined}
                    className={cn(
                      errors.logoUrl &&
                        "outline-(color:--umc-color-border-error-medium-300) outline-2 outline-offset-2",
                    )}
                    // Figma 로고 업로더 안내 문구 줄바꿈("PNG, SVG 형식의" / "5MB 이하 파일")에 맞춘다
                    description={
                      <>
                        PNG, SVG 형식의
                        <br />
                        5MB 이하 파일
                      </>
                    }
                    disabled={pending !== null}
                    label="클릭 후 업로드"
                    maxSize={SCHOOL_LOGO_MAX_SIZE}
                    onReject={handleLogoReject}
                    onValueChange={handleLogoChange}
                    ref={logoInputRef}
                    required
                    src={values.logoUrl ?? undefined}
                    // 미리보기 URL 수명을 폼에서 직접 관리해 삭제·초기화 시 이전 파일이 남지 않게 한다
                    value={null}
                  />
                </div>
                <div className="flex flex-col gap-(--umc-spacing-gap-16)">
                  {/* Figma 로고 안내 캡션: 둘째 줄이 "* " 뒤 글자 시작선에 맞춰지도록 내어쓰기한다 */}
                  <FieldCaption className="flex" id={ids.logoHelp}>
                    <span className="shrink-0 whitespace-pre">{"* "}</span>
                    <span>
                      PNG, SVG 형식의 5MB 이하 파일만 올릴 수 있습니다.
                      <br />
                      투명한 배경의 이미지를 권장합니다.
                    </span>
                  </FieldCaption>
                  <div className="flex items-center gap-(--umc-spacing-gap-12)">
                    <Button
                      disabled={pending !== null}
                      onClick={() => logoInputRef.current?.click()}
                      size="xs"
                      variant="weak"
                    >
                      이미지 변경
                    </Button>
                    <Button
                      color="neutral"
                      disabled={!values.logoUrl || pending !== null}
                      onClick={handleLogoRemove}
                      size="xs"
                      variant="weak"
                    >
                      이미지 삭제
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* 03 외부 링크 (선택) */}
          <section
            aria-labelledby={ids.linksSection}
            className={cn(
              "flex flex-col",
              canEdit
                ? "gap-(--umc-spacing-gap-20)"
                : "gap-(--umc-spacing-gap-16)",
            )}
          >
            <SectionHeader
              description={
                canEdit
                  ? "* 학교 공식 SNS 링크를 입력하세요. 인스타그램, 유튜브, 카카오 링크만 입력 가능해요"
                  : undefined
              }
              id={ids.linksSection}
              number="03"
              size="md"
              title="외부 링크 (선택)"
            />
            {readOnly ? (
              /* Figma 읽기 전용 행 높이 44, 행 사이 간격 0 (외부 링크 필드 그룹 좌우 여백 34) */
              <dl className="flex flex-col px-[34px]">
                <ReadOnlyRow
                  label="Instagram"
                  lang="en"
                  value={values.instagramUrl.trim() || "-"}
                />
                <ReadOnlyRow
                  label="Youtube"
                  lang="en"
                  value={values.youtubeUrl.trim() || "-"}
                />
                <ReadOnlyRow
                  label="Kakao"
                  lang="en"
                  value={values.kakaoUrl.trim() || "-"}
                />
              </dl>
            ) : (
              /* Figma 외부 링크 필드 그룹 좌우 여백 34 */
              <div className="flex flex-col gap-(--umc-spacing-gap-12) px-[34px]">
                <FieldRow
                  htmlFor={ids.instagramUrl}
                  label="Instagram"
                  lang="en"
                >
                  <BoxInput
                    autoComplete="off"
                    fieldClassName="w-[350px]"
                    id={ids.instagramUrl}
                    inputMode="url"
                    onChange={(event) =>
                      handleTextChange("instagramUrl", event.target.value)
                    }
                    placeholder="공식 인스타그램 주소를 입력해 주세요"
                    size="md"
                    value={values.instagramUrl}
                  />
                </FieldRow>
                <FieldRow htmlFor={ids.youtubeUrl} label="Youtube" lang="en">
                  <BoxInput
                    autoComplete="off"
                    fieldClassName="w-[350px]"
                    id={ids.youtubeUrl}
                    inputMode="url"
                    onChange={(event) =>
                      handleTextChange("youtubeUrl", event.target.value)
                    }
                    placeholder="공식 유튜브 주소를 입력해 주세요"
                    size="md"
                    value={values.youtubeUrl}
                  />
                </FieldRow>
                <FieldRow htmlFor={ids.kakaoUrl} label="Kakao" lang="en">
                  <BoxInput
                    autoComplete="off"
                    fieldClassName="w-[350px]"
                    id={ids.kakaoUrl}
                    inputMode="url"
                    onChange={(event) =>
                      handleTextChange("kakaoUrl", event.target.value)
                    }
                    placeholder="공식 카카오 채널 주소를 입력해 주세요"
                    size="md"
                    value={values.kakaoUrl}
                  />
                </FieldRow>
              </div>
            )}
          </section>

          {/* 04 메모 사항 */}
          <section
            aria-labelledby={ids.memoSection}
            className="flex flex-col gap-(--umc-spacing-gap-16)"
          >
            <SectionHeader
              id={ids.memoSection}
              number="04"
              size="md"
              title="메모 사항"
            />
            <div className="px-(--umc-spacing-padding-32)">
              {/* Figma 다른 학교 상세(2032:257628) 메모는 회색 배경과 글자 수 카운터가 보이는 비활성 모양이다. 디자인 시스템 TextArea는 readOnly일 때 카운터를 숨기고 배경이 바뀌지 않아 disabled로 맞춘다 */}
              <TextArea
                aria-label="메모 사항"
                disabled={readOnly}
                maxLength={SCHOOL_MEMO_MAX_LENGTH}
                onChange={(event) =>
                  handleTextChange("memo", event.target.value)
                }
                placeholder="작성하세요"
                value={values.memo}
              />
            </div>
          </section>

          {showRequiredError && (
            <p className="sr-only" id={ids.requiredError}>
              {SCHOOL_ERROR.required}
            </p>
          )}
        </div>

        {/* Figma 하단 버튼 줄: 좌우 여백 16, 간격 12, 좌우 양끝 정렬 */}
        <div className="flex items-center justify-between gap-(--umc-spacing-gap-12) px-(--umc-spacing-padding-16)">
          {showDelete && (
            <Button
              color="red"
              disabled={pending !== null && pending !== "delete"}
              isLoading={pending === "delete"}
              onClick={() => setDialog("delete")}
              size="md"
              variant="weak"
            >
              학교 삭제
            </Button>
          )}
          <div className="ml-auto flex items-center gap-(--umc-spacing-gap-12)">
            {readOnly ? (
              // Figma 타 학교 상세(2032:257628) 하단: 초기화·저장 대신 오른쪽에 확인 버튼(Brand Fill, md) 하나
              <Button
                color="brand"
                onClick={onConfirm}
                size="md"
                type="button"
                variant="fill"
              >
                확인
              </Button>
            ) : (
              <>
                <Button
                  color="neutral"
                  disabled={pending !== null}
                  onClick={() => setDialog("reset")}
                  size="md"
                  variant="weak"
                >
                  초기화
                </Button>
                <Button
                  disabled={pending !== null && pending !== "save"}
                  isLoading={pending === "save"}
                  size="md"
                  type="submit"
                >
                  저장
                </Button>
              </>
            )}
          </div>
        </div>
      </form>

      {canEdit && (
        <Dialog
          cancelLabel="취소"
          color="error"
          confirmLabel="초기화하기"
          description="초기화된 학교 정보는 복구할 수 없어요."
          icon={<WarningTriangleIcon weight="fill" />}
          onConfirm={reset}
          onOpenChange={(open) => {
            if (!open) setDialog(null)
          }}
          open={dialog === "reset"}
          title="등록된 학교 정보를 초기화 하시겠어요?"
        />
      )}

      {showDelete && (
        <Dialog
          cancelLabel="취소"
          color="error"
          confirmLabel="삭제하기"
          description="삭제된 학교 정보는 복구할 수 없어요."
          icon={<WarningTriangleIcon weight="fill" />}
          onConfirm={remove}
          onOpenChange={(open) => {
            if (!open) setDialog(null)
          }}
          open={dialog === "delete"}
          title="등록된 학교를 삭제하시겠어요?"
        />
      )}
    </>
  )
}

interface FieldRowProps {
  htmlFor: string
  label: string
  lang?: string
  children: ReactNode
}

// Figma 항목 행: 라벨(고정 폭 72, Body/1-Medium, #7e7f7f → text-neutral-weak-500) + 간격 24 + 입력칸
function FieldRow({ htmlFor, label, lang, children }: FieldRowProps) {
  return (
    <div className="flex items-center gap-(--umc-spacing-gap-24)">
      <label
        className="w-[72px] shrink-0 text-body-1-medium text-neutral-weak-500"
        htmlFor={htmlFor}
        lang={lang}
      >
        {label}
      </label>
      {children}
    </div>
  )
}

interface ReadOnlyRowProps {
  label: string
  lang?: string
  value: string
}

// Figma 읽기 전용 행 높이 44, 행 사이 간격 0: 다른 학교 상세(2032:257628) 라벨(72px, text-neutral-weak-500) + 간격 24 + 값(Body/1-Medium, #0f1010 → text-neutral-default-900)
function ReadOnlyRow({ label, lang, value }: ReadOnlyRowProps) {
  return (
    <div className="flex min-h-[44px] items-center gap-(--umc-spacing-gap-24)">
      <dt
        className="w-[72px] shrink-0 text-body-1-medium text-neutral-weak-500"
        lang={lang}
      >
        {label}
      </dt>
      <dd className="min-w-0 break-all text-body-1-medium text-neutral-default-900">
        {value}
      </dd>
    </div>
  )
}

interface FieldCaptionProps {
  id: string
  className?: string
  children: ReactNode
}

// Figma 안내 캡션: Body/3-Medium(14px, 500, 150%), 색 #9ca3a3는 토큰에 없어 GenerationInfoForm과 같은 text-placeholder(#adadad)를 쓴다
function FieldCaption({ id, className, children }: FieldCaptionProps) {
  return (
    <p className={cn("text-body-3-medium text-placeholder", className)} id={id}>
      {children}
    </p>
  )
}
