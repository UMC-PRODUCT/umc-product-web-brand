import {
  FormAttachmentField,
  type FormAttachmentFieldProps,
} from "@umc-product/react"
import {
  type KeyboardEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react"

import { type ApplicationAnswerDraft } from "@/api/application.types"

import { normalizePortfolioLink } from "./portfolioLink"

// 시안(Figma 2188:298788)에 없는 문구라 디자이너 확인이 필요하다
export const PORTFOLIO_INVALID_MESSAGE =
  "링크 주소를 입력하거나 PDF 파일을 첨부해 주세요."

// 업로드 쪽 props는 FILE 문항과 같은 것을 부르는 쪽에서 넘긴다
type UploadFieldProps = Pick<
  FormAttachmentFieldProps,
  | "accept"
  | "maxSize"
  | "disabled"
  | "onFileSelect"
  | "onReject"
  | "placeholder"
>

interface PortfolioFieldProps {
  answer: ApplicationAnswerDraft | undefined
  onAnswerChange?: (answer: ApplicationAnswerDraft) => void
  uploadProps: UploadFieldProps
  // 파일 업로드 실패·거절 안내
  uploadError: string | null
  readOnly?: boolean
  // 필수 문항 미응답 강조
  invalid?: boolean
}

const INPUT_SELECTOR = 'input:not([type="file"])'

// 포트폴리오 문항. Figma 2188:298788의 주석 규칙을 따른다.
// - 글자만 있으면 첨부로 보지 않는다. 링크이거나 올린 파일이면 클립 아이콘과 함께 첨부한 모습(삭제 버튼)으로 바뀐다
// - 링크는 입력하는 동안은 입력 칸으로 두고, 필드 밖으로 포커스가 나가거나 Enter를 누르면 첨부한 모습으로 바꾼다
// - 링크가 아닌 글을 남기고 필드를 나가면 안내 문구를 보여 준다
export function PortfolioField({
  answer,
  onAnswerChange,
  uploadProps,
  uploadError,
  readOnly = false,
  invalid = false,
}: PortfolioFieldProps) {
  const text = answer?.text ?? ""
  const file = answer?.files?.[0]
  const link = normalizePortfolioLink(text)
  // 첨부한 모습으로 바꾼 글. 글이 바뀌면 다시 입력 상태가 되도록 글 자체를 기억한다.
  // 단계를 오가 다시 그려질 때도 링크로 읽히는 글은 첨부한 모습으로 시작한다
  const [committedText, setCommittedText] = useState<string | null>(
    link === null ? null : text,
  )
  const [hasFocus, setHasFocus] = useState(false)
  const [leftWithPlainText, setLeftWithPlainText] = useState(false)

  const wrapperRef = useRef<HTMLDivElement>(null)
  // 필드 안에서 포인터를 누르고 있는 동안. 이때 생기는 포커스 이동은 필드를 나간 것으로 보지 않는다.
  // 첨부한 모습으로 바꾸면 mousedown과 mouseup 사이에 버튼이 새 요소로 바뀌어 클릭을 잃기 때문이다.
  // Safari는 버튼을 눌러도 포커스가 가지 않아(relatedTarget이 null) 입력 칸의 blur만으로는 안쪽 클릭을 가릴 수 없다
  const pointerInsideRef = useRef(false)
  // 필드를 건드린 뒤에만 바깥 클릭을 "나간 것"으로 본다
  const engagedRef = useRef(false)
  // 입력 칸이 바뀐 뒤 포커스를 둘 곳
  const pendingFocusRef = useRef<"wrapper" | "input" | null>(null)

  const latestRef = useRef({
    text,
    link,
    hasFile: file !== undefined,
    readOnly,
  })
  latestRef.current = { text, link, hasFile: file !== undefined, readOnly }

  const isLinkAttached =
    file === undefined && link !== null && (readOnly || committedText === text)

  // 필드를 나갔을 때: 링크면 첨부한 모습으로 바꾸고, 링크가 아닌 글이면 안내를 띄운다
  const leave = useCallback(() => {
    engagedRef.current = false
    setHasFocus(false)
    const current = latestRef.current
    if (current.readOnly || current.hasFile || current.text.trim() === "") {
      return
    }
    if (current.link !== null) setCommittedText(current.text)
    else setLeftWithPlainText(true)
  }, [])

  // 포인터가 필드 바깥에서 눌리면 나간 것이다. 포커스가 없는 채로 남은 Safari 같은 경우도 여기서 잡는다
  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (!engagedRef.current) return
      if (
        event.target instanceof Node &&
        wrapperRef.current?.contains(event.target)
      ) {
        return
      }
      leave()
    }
    document.addEventListener("pointerdown", handlePointerDown, true)
    return () =>
      document.removeEventListener("pointerdown", handlePointerDown, true)
  }, [leave])

  // 입력 칸이 사라지거나 다시 생긴 뒤 포커스가 body로 떨어지지 않게 옮긴다
  useEffect(() => {
    const target = pendingFocusRef.current
    if (target === null) return
    pendingFocusRef.current = null
    if (target === "wrapper") {
      wrapperRef.current?.focus()
    } else {
      wrapperRef.current
        ?.querySelector<HTMLInputElement>(INPUT_SELECTOR)
        ?.focus()
    }
  })

  const handlePointerDownCapture = () => {
    pointerInsideRef.current = true
    engagedRef.current = true
    const release = () => {
      pointerInsideRef.current = false
      window.removeEventListener("pointerup", release, true)
      window.removeEventListener("pointercancel", release, true)
    }
    window.addEventListener("pointerup", release, true)
    window.addEventListener("pointercancel", release, true)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter" || readOnly) return
    // 한글 조합 중의 Enter는 글자를 확정하는 키라서 건드리지 않는다. Safari는 keyCode 229로 알려 준다
    if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) {
      return
    }
    event.preventDefault()
    if (event.repeat || text.trim() === "") return
    if (link === null) {
      setLeftWithPlainText(true)
      return
    }
    pendingFocusRef.current = "wrapper"
    setCommittedText(text)
  }

  const handleRemove = () => {
    pendingFocusRef.current = "input"
    setCommittedText(null)
    setLeftWithPlainText(false)
    if (file) onAnswerChange?.({ ...answer, files: [] })
    else onAnswerChange?.({ ...answer, text: "" })
  }

  const isPlainText = file === undefined && link === null && text.trim() !== ""
  // 필수 미응답 강조(invalid)로 글이 이미 있는 채로 들어왔을 때도 입력 중이 아니면 안내한다
  const showFormatError =
    !readOnly && isPlainText && (leftWithPlainText || (invalid && !hasFocus))

  let attachment: { label: string; href?: string } | null = null
  if (file) attachment = { label: file.name }
  else if (isLinkAttached && link) {
    attachment = { label: text.trim(), href: link }
  }

  return (
    // 필드 전체의 포커스와 포인터를 여기서 본다. 안쪽 요소가 새 요소로 바뀌어도 이벤트를 잃지 않는다
    // biome-ignore lint/a11y/noStaticElementInteractions: 포커스·포인터 추적용 래퍼라 역할이 없다
    <div
      className="outline-none"
      onBlur={(event) => {
        const next = event.relatedTarget
        if (next instanceof Node && event.currentTarget.contains(next)) return
        if (pointerInsideRef.current) return
        leave()
      }}
      onFocus={() => {
        engagedRef.current = true
        setHasFocus(true)
        setLeftWithPlainText(false)
      }}
      onPointerDownCapture={handlePointerDownCapture}
      ref={wrapperRef}
      tabIndex={-1}
    >
      <FormAttachmentField
        {...uploadProps}
        attachment={attachment}
        errorMessage={
          uploadError ?? (showFormatError ? PORTFOLIO_INVALID_MESSAGE : null)
        }
        invalid={invalid || uploadError !== null || showFormatError}
        onAttachmentRemove={handleRemove}
        onChange={(event) => {
          setCommittedText(null)
          setLeftWithPlainText(false)
          onAnswerChange?.({ ...answer, text: event.target.value })
        }}
        onKeyDown={handleKeyDown}
        readOnly={readOnly}
        value={text}
      />
    </div>
  )
}
