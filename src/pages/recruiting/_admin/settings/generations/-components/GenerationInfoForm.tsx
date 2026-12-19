import {
  CheckCircleIcon,
  CheckIcon,
  WarningIcon,
  WarningTriangleIcon,
} from "@umc-product/icons"
import { Button, Dialog, SectionHeader, useToast } from "@umc-product/react"
import {
  type ChangeEvent,
  type FormEvent,
  type ReactNode,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react"

import {
  getErrorStatus,
  getServerErrorCode,
  getServerErrorMessage,
} from "@/api/errors"
import {
  type GenerationActivityPart,
  type GenerationCreateInput,
  type GenerationUpdateInput,
} from "@/api/generation.types"
import { BoxInput } from "@/components/recruiting/BoxInput"
import { cn } from "@/utils/cn"

import { GenerationPartsCard } from "./GenerationPartsCard"
import {
  clearFieldError,
  DATE_MASK,
  formatGenerationInput,
  formatMaskedInput,
  GENERATION_ERROR,
  type GenerationFormErrors,
  type GenerationFormField,
  type GenerationFormValues,
  getActivityYear,
  getCaptionError,
  hasErrors,
  hasRequiredError,
  isSameForm,
  RECRUITING_FIELDS,
  TIME_MASK,
  validateGenerationForm,
} from "./generationForm"
import {
  appendGenerationPart,
  createInitialGenerationParts,
  findPartIdsByName,
  fromServerGenerationParts,
  type GenerationPart,
  getEmptyGenerationPartKeys,
  getGenerationPartChanges,
  INITIAL_CREATE_PART_COUNT,
  isSameGenerationParts,
  linkGenerationPartIds,
  normalizeGenerationPartNames,
  removeGenerationPart,
  renameGenerationPart,
} from "./generationParts"

export const GENERATION_SAVED_MESSAGE = "변경된 기수 정보가 저장되었어요."
export const GENERATION_DELETED_MESSAGE = "기수가 삭제되었어요."
// Figma Toast Bottom은 폭 400 고정이다. 디자인 시스템 토스트는 기본이 글자 폭이라 따로 넘긴다
export const GENERATION_TOAST_WIDTH = 400
export const GENERATION_SAVE_FAILED_MESSAGE =
  "기수 정보를 저장하지 못했어요. 잠시 후 다시 시도해 주세요."
export const GENERATION_DELETE_FAILED_MESSAGE =
  "기수를 삭제하지 못했어요. 잠시 후 다시 시도해 주세요."
// Figma (중앙) 설정-기수 관리 / 5. Toast- 새 기수 생성완료
export const GENERATION_CREATED_MESSAGE = "새 기수가 생성되었어요."
// Figma (중앙) 설정-기수 관리 / 5-1. Toast - 기수 생성 불가
export const GENERATION_CREATE_FAILED_MESSAGE =
  "새로운 기수를 생성할 수 없어요."

interface GenerationInfoFormBaseProps {
  initialValues: GenerationFormValues
}

// 기수 관리: 기수 삭제, 초기화, 저장
interface GenerationEditFormProps extends GenerationInfoFormBaseProps {
  mode?: "edit"
  // 서버에 등록된 활동 파트
  initialParts?: readonly GenerationActivityPart[]
  // 기수 정보를 고칠 수 있는지. 파트도 못 고치면 초기화·저장 버튼을 두지 않는다
  // (Figma HQ_ADMIN 읽기 전용 시안)
  canEdit: boolean
  // 공식 리크루팅 시작 날짜·시간을 고칠 수 있는지. 리크루팅이 시작된 뒤에는 false다. 생략하면 canEdit을 따른다
  canEditRecruitingStart?: boolean
  // 활동 파트를 더하고 이름을 고칠 수 있는지. 운영 중인 기수는 정보를 못 고쳐도 true다. 생략하면 canEdit을 따른다
  canEditParts?: boolean
  // 저장된 활동 파트를 지울 수 있는지. 공식 리크루팅이 시작되면 false다. 새로 더한 줄은 상관없이 지울 수 있다.
  // 생략하면 지울 수 없다
  canDeleteParts?: boolean
  // 기수 삭제 버튼. 서버가 수정과 삭제 가능 여부를 따로 준다. 생략하면 canEdit을 따른다
  canDelete?: boolean
  onSave: (input: GenerationUpdateInput) => Promise<void>
  onDelete: () => Promise<void>
}

// 새 기수 생성: 취소, 기수 생성. 생성에 성공한 뒤의 이동과 토스트는 화면이 맡는다
interface GenerationCreateFormProps extends GenerationInfoFormBaseProps {
  mode: "create"
  // 기수 입력칸 아래 안내에 쓰는 마지막 기수 번호. 모르면 빈 문자열이고 안내를 숨긴다.
  // 내게 보이는 기수 목록으로 계산하므로, 전체 기수를 보는 생성 화면에서만 받는다
  lastGeneration: string
  onCreate: (input: GenerationCreateInput) => Promise<void>
  onCancel: () => void
}

type GenerationInfoFormProps =
  | GenerationEditFormProps
  | GenerationCreateFormProps

// initialParts를 받지 않는 화면에서 effect 의존성이 렌더마다 바뀌지 않도록 하나만 둔다
const NO_PARTS: readonly GenerationActivityPart[] = []

const MASKS = {
  startDate: DATE_MASK,
  startTime: TIME_MASK,
  endDate: DATE_MASK,
  endTime: TIME_MASK,
  recruitingStartDate: DATE_MASK,
  recruitingStartTime: TIME_MASK,
  recruitingEndDate: DATE_MASK,
  recruitingEndTime: TIME_MASK,
} as const

// 활동 기간과 공식 리크루팅 기간이 같은 입력 묶음(PeriodInputs)을 쓰도록 칸 이름을 맞춘다
type PeriodField = "startDate" | "startTime" | "endDate" | "endTime"
type MaskedField = keyof typeof MASKS

const RECRUITING_FIELD_OF: Record<PeriodField, GenerationFormField> = {
  startDate: "recruitingStartDate",
  startTime: "recruitingStartTime",
  endDate: "recruitingEndDate",
  endTime: "recruitingEndTime",
}

const RECRUITING_START_FIELDS: readonly GenerationFormField[] = [
  "recruitingStartDate",
  "recruitingStartTime",
]

// 생성 실패 토스트에 서버 문구를 그대로 보여 줄 오류. 무엇을 고칠지 서버 문구가 알려 준다.
// 그 밖에는 시안 문구를 쓴다
const SERVER_MESSAGE_CREATE_ERRORS: ReadonlySet<string> = new Set([
  // 활동 파트 이름이 비었거나 겹침
  "RECRUITING-0600",
  // 공식 리크루팅 기간 규칙 위반
  "ORGANIZATION-0107",
  // 번호가 가장 큰 기수의 활동 종료 50일 전보다 이른 생성
  "ORGANIZATION-0110",
])

// Figma (중앙) 설정-기수 관리, 설정-기수 설정 / 2. 새 기수 버튼 클릭시: 01 기수 정보 카드와 아래 버튼 줄
export function GenerationInfoForm(props: GenerationInfoFormProps) {
  const { initialValues } = props
  const isCreate = props.mode === "create"
  const lastGeneration = props.mode === "create" ? props.lastGeneration : ""
  const canEditInfo = isCreate || props.canEdit
  const canEditParts = isCreate || (props.canEditParts ?? props.canEdit)
  const canDeleteSavedParts = isCreate || (props.canDeleteParts ?? false)
  const serverParts =
    props.mode === "create" ? NO_PARTS : (props.initialParts ?? NO_PARTS)
  // 리크루팅이 시작된 뒤에는 시작 날짜·시간만 잠그고 종료는 고칠 수 있다
  const canEditRecruitingStart =
    isCreate || (props.canEditRecruitingStart ?? props.canEdit)
  const canDelete = !isCreate && (props.canDelete ?? props.canEdit)
  const toast = useToast()
  const formRef = useRef<HTMLFormElement>(null)
  const ids = {
    generation: useId(),
    generationHelp: useId(),
    requiredError: useId(),
    dateError: useId(),
    timeError: useId(),
    periodError: useId(),
    recruitingPeriodHelp: useId(),
    year: useId(),
    yearHelp: useId(),
  }
  const [savedValues, setSavedValues] = useState(initialValues)
  const [values, setValues] = useState(initialValues)
  const [initialPartRows] = useState<GenerationPart[]>(() =>
    props.mode === "create"
      ? createInitialGenerationParts(INITIAL_CREATE_PART_COUNT)
      : fromServerGenerationParts(props.initialParts ?? []),
  )
  const [savedParts, setSavedParts] = useState<GenerationPart[]>(
    isCreate ? [] : initialPartRows,
  )
  const [parts, setParts] = useState<GenerationPart[]>(initialPartRows)
  // 이 폼에서 저장 요청으로 지운 파트의 partId. 상세가 아직 오래된 값일 때 새 파트가 지운 파트에 연결되지 않게 거른다
  const deletedPartIdsRef = useRef<Set<string>>(new Set())
  // 저장을 누를 때 검사한 오류. 고치기 시작한 칸의 오류는 바로 지우고, 다시 저장할 때 검사한다
  const [errors, setErrors] = useState<GenerationFormErrors>({})
  const [invalidPartKeys, setInvalidPartKeys] = useState<ReadonlySet<string>>(
    () => new Set(),
  )
  const [dialog, setDialog] = useState<"save" | "delete" | "create" | null>(
    null,
  )
  const [pending, setPending] = useState<"save" | "delete" | "create" | null>(
    null,
  )
  // 형식을 맞춰 값을 바꾸면 브라우저가 커서를 맨 끝으로 보낸다. 렌더 직후 고치던 자리로 되돌린다
  const caretRef = useRef<{ input: HTMLInputElement; caret: number } | null>(
    null,
  )
  useLayoutEffect(() => {
    const pendingCaret = caretRef.current
    if (!pendingCaret) return
    caretRef.current = null
    pendingCaret.input.setSelectionRange(pendingCaret.caret, pendingCaret.caret)
  })

  // 새 파트를 저장하면 PATCH 응답에 partId가 없어, 상세를 다시 받아 이름으로 찾아 붙일 때까지 partId 없는 줄이 남는다.
  // 그동안 저장하면 같은 파트를 또 더하게 되므로 파트 카드를 읽기 전용으로 두고 저장을 막는다
  const awaitingPartIds = savedParts.some((part) => part.partId === undefined)
  useEffect(() => {
    if (!savedParts.some((part) => part.partId === undefined)) return
    const links = findPartIdsByName(
      savedParts,
      serverParts,
      deletedPartIdsRef.current,
    )
    if (!links) return
    setSavedParts((current) => linkGenerationPartIds(current, links))
    setParts((current) => linkGenerationPartIds(current, links))
  }, [savedParts, serverParts])

  const infoReadOnly = !canEditInfo
  // 공식 리크루팅 기간이 없는 기수는 비운 채로 저장할 수 있다. 하나라도 채우면 네 칸 모두 필요하다
  const allowEmptyRecruiting =
    !isCreate && RECRUITING_FIELDS.every((field) => savedValues[field] === "")
  const canSave = !isCreate && (canEditInfo || canEditParts)
  const infoDirty = canEditInfo && !isSameForm(values, savedValues)
  const partsDirty = canEditParts && !isSameGenerationParts(parts, savedParts)
  const isDirty = infoDirty || partsDirty
  const showRequiredError = hasRequiredError(errors) || invalidPartKeys.size > 0
  // 활동 기간 칸들은 아래 문구 줄을 함께 쓴다. 날짜·시간 오류가 함께 있으면 문구마다 한 줄씩 둔다
  const dateError =
    getCaptionError(errors.startDate) ?? getCaptionError(errors.endDate)
  const timeError =
    getCaptionError(errors.startTime) ?? getCaptionError(errors.endTime)
  // 공식 리크루팅 기간은 안내 문구 자리를 오류 문구로 바꾼다
  const recruitingError =
    errors.recruitingPeriod ??
    getCaptionError(errors.recruitingStartDate) ??
    getCaptionError(errors.recruitingEndDate) ??
    getCaptionError(errors.recruitingStartTime) ??
    getCaptionError(errors.recruitingEndTime)
  const periodCaptions = [
    { id: ids.dateError, message: dateError },
    { id: ids.timeError, message: timeError },
    { id: ids.periodError, message: errors.period },
  ].filter((caption) => caption.message)

  // 칸마다 자기 오류 문구를 설명으로 잇는다. 빈칸 문구는 토스트가 사라져도 들을 수 있게 숨긴 문구로 잇는다.
  // 공식 리크루팅 기간 칸의 오류는 안내 문구 자리(recruitingPeriodHelp)에 보여 준다
  const describedBy = (field: GenerationFormField) => {
    const error = errors[field]
    const isRecruitingField = (RECRUITING_FIELDS as readonly string[]).includes(
      field,
    )
    const isActivityField = field !== "generation" && !isRecruitingField
    const errorId =
      error === GENERATION_ERROR.required
        ? ids.requiredError
        : error && isRecruitingField
          ? ids.recruitingPeriodHelp
          : error && field.endsWith("Date")
            ? ids.dateError
            : error && field.endsWith("Time")
              ? ids.timeError
              : undefined
    const describers = [
      field === "generation" ? ids.generationHelp : undefined,
      errorId,
      isActivityField && errors.period ? ids.periodError : undefined,
      isRecruitingField && errors.recruitingPeriod
        ? ids.recruitingPeriodHelp
        : undefined,
    ].filter(Boolean)
    return describers.length > 0
      ? [...new Set(describers)].join(" ")
      : undefined
  }

  // 날짜·시간 칸에 친 값을 형식에 맞추고 커서 자리를 기억한다
  const maskPeriodInput = (
    event: ChangeEvent<HTMLInputElement>,
    field: MaskedField,
    currentValue: string,
  ): string => {
    const input = event.target
    // 지울 때는 구분자 뒤로 넘기지 않아야 백스페이스가 앞 묶음으로 이어진다
    const { inputType } = event.nativeEvent as InputEvent
    const { value, caret } = formatMaskedInput(
      input.value,
      input.selectionStart ?? input.value.length,
      MASKS[field],
      { deleting: inputType?.startsWith("delete") ?? false },
    )
    if (value === currentValue) {
      // 값이 그대로면(다 찬 칸 끝에서 친 숫자 등) 렌더가 없어 다음 프레임에 되돌린다
      requestAnimationFrame(() => input.setSelectionRange(caret, caret))
    } else {
      caretRef.current = { input, caret }
    }
    return value
  }

  const inputProps = (field: GenerationFormField): InputProps => ({
    "aria-describedby": describedBy(field),
    value: values[field],
    disabled:
      infoReadOnly ||
      (!canEditRecruitingStart && RECRUITING_START_FIELDS.includes(field)),
    invalid: Boolean(errors[field]),
    inputMode: "numeric",
    autoComplete: "off",
    onChange: (event) => {
      const next =
        field === "generation"
          ? formatGenerationInput(event.target.value)
          : maskPeriodInput(event, field, values[field])
      setValues((current) => ({ ...current, [field]: next }))
      setErrors((current) => clearFieldError(current, field))
    },
  })

  const recruitingInputProps = (field: PeriodField): InputProps =>
    inputProps(RECRUITING_FIELD_OF[field])

  const handleAddPart = () => {
    setParts((current) => appendGenerationPart(current))
  }

  const handleChangePart = (key: string, name: string) => {
    setParts((current) => renameGenerationPart(current, key, name))
    setInvalidPartKeys((current) => {
      if (!current.has(key)) return current
      const next = new Set(current)
      next.delete(key)
      return next
    })
  }

  const handleRemovePart = (key: string) => {
    setParts((current) => removeGenerationPart(current, key))
    setInvalidPartKeys((current) => {
      if (!current.has(key)) return current
      const next = new Set(current)
      next.delete(key)
      return next
    })
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (awaitingPartIds) return
    const nextErrors = canEditInfo
      ? validateGenerationForm(values, { allowEmptyRecruiting })
      : {}
    const emptyPartKeys = canEditParts ? getEmptyGenerationPartKeys(parts) : []
    setErrors(nextErrors)
    setInvalidPartKeys(new Set(emptyPartKeys))
    if (hasErrors(nextErrors) || emptyPartKeys.length > 0) {
      if (hasRequiredError(nextErrors) || emptyPartKeys.length > 0) {
        // Figma 필수 항목 미입력 Toast: Toast Bottom Type=Error, Icon/warning Weight=Fill, 닫기 버튼
        toast.show({
          message: GENERATION_ERROR.required,
          color: "error",
          icon: <WarningIcon weight="fill" />,
          width: GENERATION_TOAST_WIDTH,
        })
      }
      // 다시 그린 뒤 첫 오류 칸으로 옮겨 무엇을 고칠지 알린다
      // 잠긴 시작 칸은 고칠 수 없고 focus()도 무시되므로 사용할 수 있는 칸만 찾는다
      requestAnimationFrame(() =>
        formRef.current
          ?.querySelector<HTMLInputElement>(
            "[aria-invalid='true']:not(:disabled)",
          )
          ?.focus(),
      )
      return
    }
    setDialog(isCreate ? "create" : "save")
  }

  const save = async () => {
    if (props.mode === "create") return
    const payload: GenerationUpdateInput = {}
    if (infoDirty) {
      // 리크루팅이 시작된 뒤에는 서버 값과 초만 달라도 거절되므로 시작 시각을 아예 뺀다
      const { recruitingStartDate, recruitingStartTime, ...withoutStart } =
        values
      payload.info = canEditRecruitingStart ? values : withoutStart
    }
    const partChanges = canEditParts
      ? getGenerationPartChanges(parts, savedParts)
      : undefined
    if (partChanges) payload.parts = partChanges
    if (!payload.info && !payload.parts) return
    setPending("save")
    try {
      await props.onSave(payload)
      for (const partId of partChanges?.deletedIds ?? [])
        deletedPartIdsRef.current.add(partId)
      const normalizedParts = normalizeGenerationPartNames(parts)
      setSavedValues(values)
      setSavedParts(normalizedParts)
      // 요청하는 동안 더 고친 파트는 덮어쓰지 않는다
      setParts((current) => (current === parts ? normalizedParts : current))
      setErrors({})
      setInvalidPartKeys(new Set())
      // Figma 3-1. 저장하기 버튼 클릭시_Toast: Type=Primary, 채운 체크 아이콘
      toast.show({
        message: GENERATION_SAVED_MESSAGE,
        icon: <CheckCircleIcon weight="fill" />,
        width: GENERATION_TOAST_WIDTH,
      })
    } catch (error) {
      toast.show({
        message: getActionErrorMessage(error, GENERATION_SAVE_FAILED_MESSAGE),
        color: "error",
        icon: <WarningIcon weight="fill" />,
        width: GENERATION_TOAST_WIDTH,
      })
    } finally {
      setPending(null)
    }
  }

  const remove = async () => {
    if (props.mode === "create") return
    setPending("delete")
    try {
      await props.onDelete()
    } finally {
      setPending(null)
    }
  }

  const create = async () => {
    if (props.mode !== "create") return
    setPending("create")
    try {
      await props.onCreate({
        ...values,
        parts: parts.map((part) => part.name.trim()),
      })
    } catch (error) {
      const code = getServerErrorCode(error)
      const serverMessage =
        code && SERVER_MESSAGE_CREATE_ERRORS.has(code)
          ? getServerErrorMessage(error)
          : undefined
      // Figma 5-1. Toast - 기수 생성 불가: Type=Error, 채운 경고 아이콘
      toast.show({
        message: serverMessage ?? GENERATION_CREATE_FAILED_MESSAGE,
        color: "error",
        icon: <WarningIcon weight="fill" />,
        width: GENERATION_TOAST_WIDTH,
      })
    } finally {
      setPending(null)
    }
  }

  const reset = () => {
    setValues(savedValues)
    setParts(savedParts)
    setErrors({})
    setInvalidPartKeys(new Set())
  }

  return (
    <>
      <form
        className="flex flex-col gap-(--umc-spacing-gap-16)"
        noValidate
        onSubmit={handleSubmit}
        ref={formRef}
      >
        <section
          aria-labelledby={`${ids.generation}-section`}
          className={cn(
            "flex flex-col rounded-(--umc-radius-14) border border-neutral-weaker-100 bg-white",
            // Figma 카드 세로 간격: 설명이 있으면 24(2524:140396), 없으면 23(2656:149231)
            isCreate ? "gap-(--umc-spacing-gap-24)" : "gap-[23px]",
            // Figma 카드 여백 34 32 42 32에서 안쪽 테두리 1px을 뺐다
            "pt-[33px] pr-[31px] pb-[41px] pl-[31px]",
          )}
        >
          <SectionHeader
            // 관리 시안은 일부에만 설명이 있어 생성 화면에만 둔다 (디자이너 확인 필요)
            description={
              isCreate ? "새로 생성할 기수의 기본 정보를 입력해요." : undefined
            }
            id={`${ids.generation}-section`}
            number="01"
            size="lg"
            title="기수 정보"
          />
          <div className="flex flex-col gap-(--umc-spacing-gap-40) px-(--umc-spacing-padding-32)">
            <div className="flex flex-col gap-(--umc-spacing-gap-8)">
              <FieldLabel htmlFor={ids.generation}>기수</FieldLabel>
              <div className="flex w-[326px] flex-col gap-(--umc-spacing-gap-4)">
                <BoxInput
                  id={ids.generation}
                  placeholder="기수를 입력해 주세요"
                  size="lg"
                  {...inputProps("generation")}
                />
                <FieldCaption
                  error={getCaptionError(errors.generation)}
                  id={ids.generationHelp}
                >
                  {lastGeneration &&
                    `현재 마지막 기수는 ${lastGeneration}기예요.`}
                </FieldCaption>
              </div>
            </div>

            {/* Figma 새 기수 생성·기수 관리 시안: 칸과 안내 사이 8 */}
            <fieldset aria-describedby={ids.recruitingPeriodHelp}>
              <PeriodLegend>공식 리크루팅 기간</PeriodLegend>
              <div className="flex flex-col gap-(--umc-spacing-gap-8)">
                <PeriodInputs
                  getInputProps={recruitingInputProps}
                  // 시안은 오류일 때 시작과 종료 네 칸을 모두 오류로 표시한다
                  invalidPeriod={Boolean(errors.recruitingPeriod)}
                  labelPrefix="리크루팅 "
                />
                <FieldCaption
                  error={recruitingError}
                  id={ids.recruitingPeriodHelp}
                >
                  공식 리크루팅 기간 최대 25일까지 설정할 수 있어요.
                </FieldCaption>
              </div>
            </fieldset>

            <fieldset>
              <PeriodLegend>활동 기간</PeriodLegend>
              <div className="flex flex-col gap-(--umc-spacing-gap-4)">
                <PeriodInputs
                  getInputProps={inputProps}
                  // Figma 기간 오류 시안은 시작과 종료 네 칸을 모두 오류로 표시한다
                  invalidPeriod={Boolean(errors.period)}
                />
                {periodCaptions.map((caption) => (
                  <FieldCaption
                    error={caption.message}
                    id={caption.id}
                    key={caption.id}
                  />
                ))}
              </div>
            </fieldset>

            <div className="flex flex-col gap-(--umc-spacing-gap-8)">
              <FieldLabel htmlFor={ids.year}>활동 년도</FieldLabel>
              <BoxInput
                aria-describedby={ids.yearHelp}
                disabled
                fieldClassName="w-[172px]"
                id={ids.year}
                leading="년도"
                // 시작일에서 자동으로 채워 직접 고치지 않는다. 편집 시안에서는 다른 칸과 같은 모양이다
                mutedLook={infoReadOnly}
                placeholder="YYYY"
                value={getActivityYear(values.startDate)}
              />
              <p
                className="flex items-center gap-[2px] pl-(--umc-spacing-padding-4) text-body-3-medium text-placeholder"
                id={ids.yearHelp}
              >
                {/* Figma Icon/warning Weight=Thin 24, 안쪽 여백 2 */}
                <WarningIcon
                  aria-hidden
                  className="p-[2px]"
                  size={24}
                  weight="thin"
                />
                활동 시작일의 연도를 기준으로 자동 입력돼요.
              </p>
            </div>
          </div>
        </section>

        <GenerationPartsCard
          allowRemoveLast={!isCreate && savedParts.length === 0}
          canDeleteSaved={canDeleteSavedParts}
          invalidPartKeys={invalidPartKeys}
          onAdd={handleAddPart}
          onChange={handleChangePart}
          onRemove={handleRemovePart}
          parts={parts}
          readOnly={!canEditParts || awaitingPartIds}
          requiredErrorId={ids.requiredError}
        />

        {showRequiredError && (
          <p className="sr-only" id={ids.requiredError}>
            {GENERATION_ERROR.required}
          </p>
        )}

        {isCreate && (
          // Figma 2. 새 기수 버튼 클릭시: 버튼 줄 오른쪽 정렬, 간격 12, 좌우 16
          <div className="flex items-center justify-end gap-(--umc-spacing-gap-12) px-(--umc-spacing-padding-16)">
            <Button
              color="neutral"
              disabled={pending !== null}
              onClick={props.onCancel}
              size="md"
              variant="weak"
            >
              취소
            </Button>
            <Button isLoading={pending === "create"} size="md" type="submit">
              기수 생성
            </Button>
          </div>
        )}
        {!isCreate && (canSave || canDelete) && (
          <div className="flex items-center justify-between gap-(--umc-spacing-gap-12) px-(--umc-spacing-padding-16)">
            {canDelete && (
              <Button
                color="red"
                isLoading={pending === "delete"}
                onClick={() => setDialog("delete")}
                size="md"
                variant="weak"
              >
                기수 삭제
              </Button>
            )}
            {canSave && (
              // 삭제 버튼이 없어도 오른쪽에 둔다
              <div className="ml-auto flex items-center gap-(--umc-spacing-gap-12)">
                <Button
                  color="neutral"
                  disabled={!isDirty || pending !== null}
                  onClick={reset}
                  size="md"
                  variant="weak"
                >
                  초기화
                </Button>
                <Button
                  disabled={!isDirty || awaitingPartIds}
                  isLoading={pending === "save"}
                  size="md"
                  type="submit"
                >
                  저장
                </Button>
              </div>
            )}
          </div>
        )}
      </form>

      {isCreate && (
        // Figma 4. 기수 생성시 모달: 브랜드 색 체크 아이콘
        <Dialog
          cancelLabel="취소"
          confirmLabel="생성하기"
          description="입력한 정보에 오류나 누락된 내용이 없는지 다시 한번 확인해 주세요. 확인이 완료되었다면 기수를 생성해 주세요."
          icon={<CheckIcon />}
          onConfirm={create}
          onOpenChange={(open) => {
            if (!open) setDialog(null)
          }}
          open={dialog === "create"}
          title="새 기수를 생성하시겠어요?"
        />
      )}
      {canSave && (
        <Dialog
          cancelLabel="취소"
          confirmLabel="저장하기"
          description="오류나 누락된 내용이 없는지 다시 한번 확인해 주세요."
          onConfirm={save}
          onOpenChange={(open) => {
            if (!open) setDialog(null)
          }}
          open={dialog === "save"}
          title="변경한 기수 정보를 저장하시겠어요?"
        />
      )}
      {canDelete && (
        <Dialog
          cancelLabel="취소"
          color="error"
          confirmLabel="삭제하기"
          description="삭제한 기수 정보는 복구할 수 없어요. 삭제하기 전에 다시 한번 확인해 주세요."
          icon={<WarningTriangleIcon weight="fill" />}
          onConfirm={remove}
          onOpenChange={(open) => {
            if (!open) setDialog(null)
          }}
          open={dialog === "delete"}
          title="기수를 삭제하시겠어요?"
        />
      )}
    </>
  )
}

// 4xx는 서버 문구(예: "운영 중인 기수의 정보는 수정할 수 없어요.")를 그대로 보여 주고,
// 5xx·네트워크 오류는 다시 시도를 권하는 기본 문구를 쓴다 (docs/auth-and-api.md 오류 처리)
export function getActionErrorMessage(
  error: unknown,
  fallback: string,
): string {
  const status = getErrorStatus(error)
  if (status !== undefined && status >= 400 && status < 500)
    return getServerErrorMessage(error) ?? fallback
  return fallback
}

interface InputProps {
  "aria-describedby"?: string
  value: string
  disabled: boolean
  invalid: boolean
  inputMode: "numeric"
  autoComplete: string
  onChange: (event: ChangeEvent<HTMLInputElement>) => void
}

interface PeriodLegendProps {
  children: string
}

function PeriodLegend({ children }: PeriodLegendProps) {
  return (
    // legend는 fieldset의 flex 간격을 받지 않아 아래 여백으로 8을 둔다
    <legend className="pb-(--umc-spacing-padding-8) text-body-1-semibold text-neutral-medium-600">
      {children}
    </legend>
  )
}

interface PeriodInputsProps {
  getInputProps: (field: PeriodField) => InputProps
  // 같은 화면의 두 기간을 구분하려고 칸 이름 앞에 붙인다 (예: "리크루팅 시작 날짜")
  labelPrefix?: string
  invalidPeriod?: boolean
}

// 시작 일시 ~ 종료 일시
function PeriodInputs({
  getInputProps,
  labelPrefix = "",
  invalidPeriod,
}: PeriodInputsProps) {
  return (
    <div className="flex items-center gap-(--umc-spacing-gap-8)">
      <DateTimeInputs
        dateLabel={`${labelPrefix}시작 날짜`}
        dateProps={getInputProps("startDate")}
        invalidPeriod={invalidPeriod}
        leading="시작"
        timeLabel={`${labelPrefix}시작 시간`}
        timeProps={getInputProps("startTime")}
      />
      <span aria-hidden className="text-body-2-medium text-teal-grey-400">
        ~
      </span>
      <DateTimeInputs
        dateLabel={`${labelPrefix}종료 날짜`}
        dateProps={getInputProps("endDate")}
        invalidPeriod={invalidPeriod}
        leading="종료"
        timeLabel={`${labelPrefix}종료 시간`}
        timeProps={getInputProps("endTime")}
      />
    </div>
  )
}

interface DateTimeInputsProps {
  leading: string
  dateLabel: string
  timeLabel: string
  dateProps: InputProps
  timeProps: InputProps
  // 종료가 시작보다 앞일 때 날짜와 시간 칸을 함께 오류로 표시한다
  invalidPeriod?: boolean
}

// Figma Date & Time: 날짜 칸(왼쪽 모서리만 둥글게)과 시간 칸(오른쪽만, 왼쪽 테두리 없음)이 붙어 있다
function DateTimeInputs({
  leading,
  dateLabel,
  timeLabel,
  dateProps,
  timeProps,
  invalidPeriod = false,
}: DateTimeInputsProps) {
  return (
    <div className="flex">
      <BoxInput
        {...dateProps}
        aria-label={dateLabel}
        // Figma 날짜 칸 167px. placeholder "YYYY-MM-DD"(약 100px)가 잘리지 않도록 1px 여유를 둔다
        // 오른쪽 테두리가 시간 칸에 덮이므로 포커스·오류일 때 위로 올린다. 포커스가 오류보다 위다
        fieldClassName="w-[168px] rounded-r-none focus-within:z-20! data-invalid:z-10"
        invalid={dateProps.invalid || invalidPeriod}
        leading={leading}
        placeholder="YYYY-MM-DD"
      />
      <BoxInput
        {...timeProps}
        aria-label={timeLabel}
        // 왼쪽 테두리를 날짜 칸과 겹쳐 한 줄로 보이게 하고, 포커스·오류 테두리는 위로 올린다.
        // Figma 74px은 테두리를 안쪽에 그린 값이라 CSS 테두리 2px만큼 넓혀야 "00:00"이 잘리지 않는다
        fieldClassName="-ml-px w-[76px] rounded-l-none focus-within:z-20! data-invalid:z-10"
        invalid={timeProps.invalid || invalidPeriod}
        placeholder="00:00"
      />
    </div>
  )
}

interface FieldLabelProps {
  htmlFor: string
  children: string
}

// Figma 항목 제목: Body/1-Semibold, Semantic/Text/Neutral/Medium-600
function FieldLabel({ htmlFor, children }: FieldLabelProps) {
  return (
    <label
      className="text-body-1-semibold text-neutral-medium-600"
      htmlFor={htmlFor}
    >
      {children}
    </label>
  )
}

interface FieldCaptionProps {
  id: string
  error?: string
  children?: ReactNode
}

// Figma Help Text Size=13px. 오류가 있으면 안내 대신 오류 문구를 보여 준다
function FieldCaption({ id, error, children }: FieldCaptionProps) {
  return (
    <p
      className={cn(
        "px-(--umc-spacing-padding-4) text-caption-2-regular",
        error ? "text-error" : "text-neutral-weak-500",
      )}
      id={id}
    >
      {error ?? children}
    </p>
  )
}
