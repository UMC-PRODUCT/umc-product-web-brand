import { WarningIcon } from "@umc-product/icons"
import {
  FormAttachmentField,
  FormChoiceList,
  FormQuestion,
  FormTextAnswer,
  Select,
  TextFieldBox,
  useToast,
} from "@umc-product/react"
import { useCallback, useState } from "react"
import { createPortal } from "react-dom"

import {
  type ApplicationAnswerDraft,
  type ApplyFormQuestion,
  type UploadedApplicationFile,
} from "@/api/application.types"
import { DateField } from "@/components/recruiting/date-field/DateField"
import { InterviewScheduleSelector } from "@/components/recruiting/interview-schedule/InterviewScheduleSelector"
import { cn } from "@/utils/cn"

import { PortfolioField } from "./PortfolioField"
import { getQuestionElementId } from "./questionFocus"

import "./readOnlyAnswer.css"

export const SHORT_TEXT_PLACEHOLDER = "작성하세요"
export const SELECT_PLACEHOLDER = "선택하세요"
export const FILE_PLACEHOLDER =
  "파일을 첨부하세요. 파일은 10MB 이하의 PDF 파일만 업로드 할 수 있어요."
// Figma 2188:298788 포트폴리오 입력 상태
export const PORTFOLIO_PLACEHOLDER =
  "링크를 입력하거나 파일을 첨부하세요. 파일은 10MB 이하의 PDF 파일만 업로드 할 수 있어요."
// Figma 미래 날짜 선택 토스트
export const FUTURE_DATE_TOAST_MESSAGE = "미래 날짜는 선택할 수 없어요."
export const FILE_REJECT_MESSAGE = "10MB 이하의 PDF 파일만 올릴 수 있어요."
// 시안에 없는 문구라 확인이 필요하다
export const FILE_UPLOAD_FAILED_MESSAGE =
  "파일을 올리지 못했어요. 다시 시도해 주세요."

const PDF_ACCEPT = ["application/pdf"]
// 문항 설명에 적힌 최대 크기와 같다. 시안의 입력 칸 안내는 200MB지만 10MB로 정했다(2026-12-20).
// storage PORTFOLIO 카테고리는 200MB까지 받는다
const FILE_MAX_SIZE = 10 * 1024 * 1024

interface ApplicationQuestionFieldProps {
  question: ApplyFormQuestion
  // 단계마다 01부터 매긴 번호
  number: string
  answer: ApplicationAnswerDraft | undefined
  onAnswerChange?: (answer: ApplicationAnswerDraft) => void
  // SCHEDULE 문항에 쓰는 서버 interviewSlots
  interviewSlots?: readonly string[]
  // 파일 업로드. 없으면 첨부 버튼을 눌러도 고른 파일을 올리지 않는다
  // 기다리는 사이 답이 바뀌어 결과를 쓰면 안 되면 null을 돌려준다
  onUploadFile?: (file: File) => Promise<UploadedApplicationFile | null>
  readOnly?: boolean
  // 필수 문항 미응답 강조
  invalid?: boolean
}

// 지원서 문항 한 개. 문항 종류에 맞는 디자인 시스템 입력을 고른다
export function ApplicationQuestionField({
  question,
  number,
  answer,
  onAnswerChange,
  interviewSlots = [],
  onUploadFile,
  readOnly = false,
  invalid = false,
}: ApplicationQuestionFieldProps) {
  return (
    <div
      className="scroll-mt-[120px] outline-none"
      // 읽기 전용이면 입력 칸의 hover·focus 변화를 끈다(readOnlyAnswer.css)
      data-read-only-answer={readOnly ? "" : undefined}
      id={getQuestionElementId(question.questionId)}
      tabIndex={-1}
    >
      <FormQuestion
        description={
          question.description ? (
            <span className="whitespace-pre-line">{question.description}</span>
          ) : undefined
        }
        number={number}
        readOnly={readOnly}
        required={question.required}
        title={question.title}
      >
        <QuestionInput
          answer={answer}
          interviewSlots={interviewSlots}
          invalid={invalid}
          onAnswerChange={onAnswerChange}
          onUploadFile={onUploadFile}
          question={question}
          readOnly={readOnly}
        />
      </FormQuestion>
    </div>
  )
}

type QuestionInputProps = Omit<ApplicationQuestionFieldProps, "number">

function QuestionInput({
  question,
  answer,
  onAnswerChange,
  interviewSlots = [],
  onUploadFile,
  readOnly = false,
  invalid = false,
}: QuestionInputProps) {
  // TODO: isOther(기타) 선택지의 직접 입력은 담을 필드가 정해지지 않아 일반 선택지로 그린다
  const options = question.options.map((option) => ({
    value: option.optionId,
    label: option.content,
  }))
  const selectedIds = answer?.optionIds ?? []
  // 디자인 시스템 FormChoiceList는 invalid가 없어 테두리만 덮는다
  const choiceClassName = cn(invalid && "border-error-strong-500")

  switch (question.type) {
    case "SHORT_TEXT":
      return (
        <TextFieldBox
          aria-label={question.title}
          clearable={false}
          invalid={invalid}
          onChange={(event) =>
            onAnswerChange?.({ ...answer, text: event.target.value })
          }
          // 읽기 전용은 답이 비어도 작성 안내를 보여 주지 않는다
          placeholder={readOnly ? undefined : SHORT_TEXT_PLACEHOLDER}
          readOnly={readOnly}
          required={question.required}
          value={answer?.text ?? ""}
        />
      )
    case "LONG_TEXT":
      return (
        <LongTextInput
          answer={answer}
          invalid={invalid}
          onAnswerChange={onAnswerChange}
          question={question}
          readOnly={readOnly}
        />
      )
    case "RADIO":
      return (
        <FormChoiceList
          className={choiceClassName}
          onValueChange={(value) =>
            onAnswerChange?.({ ...answer, optionIds: [value] })
          }
          options={options}
          type="single"
          value={selectedIds[0] ?? null}
        />
      )
    case "CHECKBOX":
      return (
        <FormChoiceList
          className={choiceClassName}
          onValueChange={(value) =>
            onAnswerChange?.({ ...answer, optionIds: value })
          }
          options={options}
          type="multiple"
          value={selectedIds}
        />
      )
    case "DROPDOWN":
      return (
        <Select
          aria-label={question.title}
          disabled={readOnly}
          invalid={invalid}
          onValueChange={(value) =>
            onAnswerChange?.({ ...answer, optionIds: value ? [value] : [] })
          }
          options={options}
          placeholder={readOnly ? "" : SELECT_PLACEHOLDER}
          value={selectedIds[0] ?? null}
        />
      )
    case "SCHEDULE":
      return (
        <InterviewScheduleSelector
          invalid={invalid}
          onValueChange={(times) => onAnswerChange?.({ ...answer, times })}
          readOnly={readOnly}
          slots={interviewSlots}
          value={answer?.times ?? []}
        />
      )
    case "DATE":
      return (
        <DateQuestionInput
          answer={answer}
          invalid={invalid}
          onAnswerChange={onAnswerChange}
          question={question}
          readOnly={readOnly}
        />
      )
    case "FILE":
    case "PORTFOLIO":
      return (
        <AttachmentInput
          answer={answer}
          invalid={invalid}
          onAnswerChange={onAnswerChange}
          onUploadFile={onUploadFile}
          question={question}
          readOnly={readOnly}
        />
      )
  }
}

// 장문 문항. 작성 중에 최대 글자 수가 있으면 입력 칸 안의 "0/500"이 글자 수를 보여 주고, 없으면 "N자"만 보여 준다.
// 디자인 시스템 TextArea는 읽기 전용이면 "0/500"을 그리지 않는다. 제출한 답도 작성 화면과 같은 모양이어야 해서
// 최대 글자 수가 있으면 같은 클래스의 카운터를 입력 칸 안에 직접 더한다. 최대 글자 수가 없으면(실제 서버 응답) "N자"로 둔다
function LongTextInput({
  question,
  answer,
  onAnswerChange,
  readOnly = false,
  invalid = false,
}: QuestionInputProps) {
  const text = answer?.text ?? ""
  const { maxLength } = question
  const showReadOnlyCounter = readOnly && maxLength !== undefined
  // 디자인 시스템이 그린 입력 칸(.umc-text-area). 카운터를 이 안에 넣는다
  const [box, setBox] = useState<Element | null>(null)
  const textareaRef = useCallback((element: HTMLTextAreaElement | null) => {
    setBox(element?.closest(".umc-text-area") ?? null)
  }, [])

  return (
    <>
      <FormTextAnswer
        caption={maxLength === undefined ? `${text.length}자` : undefined}
        invalid={invalid}
        maxLength={maxLength}
        onChange={(event) =>
          onAnswerChange?.({ ...answer, text: event.target.value })
        }
        placeholder={readOnly ? undefined : SHORT_TEXT_PLACEHOLDER}
        ref={showReadOnlyCounter ? textareaRef : undefined}
        value={text}
      />
      {showReadOnlyCounter &&
        box &&
        createPortal(
          <span className="umc-text-area__counter">
            {text.length}/{maxLength}
          </span>,
          box,
        )}
    </>
  )
}

// 날짜 문항. 토스트가 ToastProvider를 필요로 해서 날짜 문항일 때만 이 컴포넌트에서 useToast를 쓴다
function DateQuestionInput({
  question,
  answer,
  onAnswerChange,
  readOnly = false,
  invalid = false,
}: QuestionInputProps) {
  const toast = useToast()

  return (
    <DateField
      aria-label={question.title}
      // 지금은 생년월일 문항만 날짜라서 자동 완성 힌트를 bday로 둔다.
      // TODO: 다른 날짜 문항이 생기면 문항별로 받는다
      autoComplete="bday"
      invalid={invalid}
      onFutureDate={() =>
        toast.show({
          message: FUTURE_DATE_TOAST_MESSAGE,
          color: "error",
          icon: <WarningIcon weight="fill" />,
        })
      }
      onValueChange={(text) => onAnswerChange?.({ ...answer, text })}
      placeholder={readOnly ? "" : undefined}
      readOnly={readOnly}
      required={question.required}
      value={answer?.text ?? ""}
    />
  )
}

function AttachmentInput({
  question,
  answer,
  onAnswerChange,
  onUploadFile,
  readOnly = false,
  invalid = false,
}: QuestionInputProps) {
  const [isUploading, setIsUploading] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const isPortfolio = question.type === "PORTFOLIO"
  const file = answer?.files?.[0]
  const files = answer?.files ?? []

  // 제출한 답 보기: 파일을 모두 보여 주고 주소가 있으면 이름을 눌러 새 탭으로 연다.
  // 포트폴리오는 파일이 없으면 아래에서 링크(또는 글)를 보여 준다
  if (readOnly && (!isPortfolio || files.length > 0)) {
    // 포트폴리오에 파일과 링크(글)가 함께 있으면 파일 아래에 링크도 한 줄로 보여 준다
    const extraText = isPortfolio ? (answer?.text ?? "") : ""
    return (
      <div className="flex flex-col gap-(--umc-spacing-gap-8)">
        <ReadOnlyAttachments files={files} />
        {extraText.trim() !== "" && (
          <PortfolioField
            answer={{ text: extraText }}
            readOnly
            uploadError={null}
            uploadProps={{ placeholder: "" }}
          />
        )}
      </div>
    )
  }

  const handleFileSelect = async (selected: File) => {
    if (!onUploadFile) return
    setErrorMessage(null)
    setIsUploading(true)
    try {
      const uploaded = await onUploadFile(selected)
      if (uploaded === null) return
      // 링크와 파일은 함께 보내지 않는다
      onAnswerChange?.({ ...answer, text: undefined, files: [uploaded] })
    } catch {
      setErrorMessage(FILE_UPLOAD_FAILED_MESSAGE)
    } finally {
      setIsUploading(false)
    }
  }

  // 링크를 새로 쓰거나 첨부를 지우면 이전 업로드 오류는 더 맞지 않는다
  const handleAnswerChange = (next: ApplicationAnswerDraft) => {
    setErrorMessage(null)
    onAnswerChange?.(next)
  }

  const uploadProps = {
    accept: PDF_ACCEPT,
    disabled: isUploading,
    maxSize: FILE_MAX_SIZE,
    onFileSelect: (selected: File) => void handleFileSelect(selected),
    onReject: () => setErrorMessage(FILE_REJECT_MESSAGE),
  }

  if (isPortfolio) {
    return (
      <PortfolioField
        answer={answer}
        invalid={invalid}
        onAnswerChange={handleAnswerChange}
        readOnly={readOnly}
        uploadError={errorMessage}
        uploadProps={{
          ...uploadProps,
          // 읽기 전용은 답이 비어도 작성 안내를 보여 주지 않는다
          placeholder: readOnly ? "" : PORTFOLIO_PLACEHOLDER,
        }}
      />
    )
  }

  return (
    <FormAttachmentField
      {...uploadProps}
      attachment={file ? { label: file.name } : null}
      errorMessage={errorMessage}
      invalid={invalid || errorMessage !== null}
      onAttachmentRemove={() => handleAnswerChange({ ...answer, files: [] })}
      // FILE 문항은 링크를 받지 않아 입력 칸에 글자가 들어가지 않게 막는다
      onKeyDown={(event) => {
        if (event.key !== "Tab") event.preventDefault()
      }}
      onPaste={(event) => event.preventDefault()}
      placeholder={FILE_PLACEHOLDER}
      readOnly={readOnly}
      value=""
    />
  )
}

// 읽기 전용 첨부. 파일마다 한 줄이고 삭제 버튼은 없다. 파일이 없으면 안내 글자 없는 빈 칸이다
function ReadOnlyAttachments({
  files,
}: {
  files: readonly UploadedApplicationFile[]
}) {
  if (files.length === 0) {
    return <FormAttachmentField placeholder="" readOnly value="" />
  }
  return (
    <div className="flex flex-col gap-(--umc-spacing-gap-8)">
      {files.map((file) => (
        <FormAttachmentField
          attachment={{ label: file.name, href: file.url }}
          key={file.fileId}
          readOnly
        />
      ))}
    </div>
  )
}
