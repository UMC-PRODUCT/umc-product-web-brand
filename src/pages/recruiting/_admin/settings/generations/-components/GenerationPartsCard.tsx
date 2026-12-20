import { AddIcon, TrashIcon } from "@umc-product/icons"
import { Button, IconButton, SectionHeader } from "@umc-product/react"
import { useId, useLayoutEffect, useRef } from "react"

import { BoxInput } from "@/components/recruiting/BoxInput"
import { cn } from "@/utils/cn"

import {
  formatGenerationPartNumber,
  type GenerationPart,
} from "./generationParts"

type PendingFocusTarget =
  | { type: "last" }
  | { type: "key"; key: string }
  | { type: "add" }

export interface GenerationPartsCardProps {
  parts: readonly GenerationPart[]
  invalidPartKeys: ReadonlySet<string>
  requiredErrorId: string
  readOnly: boolean
  // 서버에 저장된 파트(partId가 있는 줄)를 지울 수 있는지. false여도 화면에서 새로 더한 줄은 지울 수 있다.
  // 새 기수 생성은 저장된 줄이 없다
  canDeleteSaved: boolean
  // 마지막 한 줄도 지울 수 있는지. 파트가 하나도 없던 기수에 새로 더한 줄을 도로 지울 수 있게 한다
  allowRemoveLast?: boolean
  onAdd: () => void
  onChange: (key: string, name: string) => void
  onRemove: (key: string) => void
}

// Figma 2524:140428 (새 기수 생성), 2528:143614 (기수 관리): 02 활동 파트 카드
export function GenerationPartsCard({
  parts,
  invalidPartKeys,
  requiredErrorId,
  readOnly,
  canDeleteSaved,
  allowRemoveLast = false,
  onAdd,
  onChange,
  onRemove,
}: GenerationPartsCardProps) {
  const sectionId = useId()
  const addButtonRef = useRef<HTMLButtonElement>(null)
  const inputRefs = useRef<Map<string, HTMLInputElement>>(new Map())
  const pendingFocusRef = useRef<PendingFocusTarget | null>(null)

  useLayoutEffect(() => {
    const target = pendingFocusRef.current
    if (!target) return
    pendingFocusRef.current = null
    if (target.type === "add") {
      addButtonRef.current?.focus()
      return
    }
    if (target.type === "last") {
      const last = parts[parts.length - 1]
      if (last) inputRefs.current.get(last.key)?.focus()
      return
    }
    inputRefs.current.get(target.key)?.focus()
  }, [parts])

  const handleAdd = () => {
    pendingFocusRef.current = { type: "last" }
    onAdd()
  }

  const handleRemove = (key: string, index: number) => {
    const targetPart = index > 0 ? parts[index - 1] : parts[1]
    pendingFocusRef.current = targetPart
      ? { type: "key", key: targetPart.key }
      : { type: "add" }
    onRemove(key)
  }

  return (
    <section
      aria-labelledby={sectionId}
      className={cn(
        // Figma 2524:140428 카드: 흰 배경, 모서리 14, 1px 테두리, 세로 간격 24
        "flex flex-col gap-(--umc-spacing-gap-24) rounded-(--umc-radius-14) border border-neutral-weaker-100 bg-white",
        // Figma 2524:140428 카드 여백 34 32 42 32에서 안쪽 테두리 1px을 뺐다
        "pt-[33px] pr-[31px] pb-[41px] pl-[31px]",
      )}
    >
      {/* Figma 2524:140950 헤더 줄: 가로 배치, 세로 가운데 정렬, 간격 23, 오른쪽 여백 12 */}
      <div className="flex items-center gap-[23px] pr-(--umc-spacing-padding-12)">
        <SectionHeader
          className="min-w-0 flex-1"
          description="해당 기수에서 운영할 파트를 설정해요."
          id={sectionId}
          number="02"
          size="lg"
          title="활동 파트"
        />
        {/* Figma 2524:140917 Button Size=XS, Color=White, Style=Fill, 왼쪽 Icon/Add */}
        <Button
          className="shrink-0"
          color="white"
          disabled={readOnly}
          leadingIcon={<AddIcon />}
          onClick={handleAdd}
          ref={addButtonRef}
          size="xs"
          type="button"
          variant="fill"
        >
          추가하기
        </Button>
      </div>

      {parts.length > 0 && (
        /* Figma 2524:140749, 2524:140889 파트 줄 목록: 왼쪽 여백 32, 오른쪽 여백 12, 줄 간격 12 */
        <ol className="flex flex-col gap-(--umc-spacing-gap-12) pr-(--umc-spacing-padding-12) pl-(--umc-spacing-padding-32)">
          {parts.map((part, index) => {
            const number = formatGenerationPartNumber(index)
            const invalid = invalidPartKeys.has(part.key)
            return (
              /* Figma 2524:140740 파트 한 줄: 번호와 입력칸 간격 10, 세로 가운데 정렬 */
              <li
                className="flex items-center gap-(--umc-spacing-gap-10)"
                key={part.key}
              >
                {/* Figma 2524:140883 번호: 너비 24, Label/3-Medium(16px / 140% / -3%), TealGrey-600(#606262) */}
                <span
                  aria-hidden
                  className="w-[24px] shrink-0 text-label-3-medium text-teal-grey-600"
                >
                  {number}
                </span>
                {/* Figma 2524:140911 입력칸과 삭제 버튼 간격 4, 세로 가운데 정렬 */}
                <div className="flex min-w-0 flex-1 items-center gap-(--umc-spacing-gap-4)">
                  {/* Figma 2524:140691 Text Field/Box/Field Type=Text, Size=Md(높이 44) */}
                  <BoxInput
                    aria-describedby={invalid ? requiredErrorId : undefined}
                    aria-label={`파트 ${number} 이름`}
                    aria-required={readOnly ? undefined : true}
                    autoComplete="off"
                    fieldClassName="min-w-0 flex-1"
                    invalid={invalid}
                    onChange={(event) => onChange(part.key, event.target.value)}
                    placeholder="파트명을 입력해 주세요"
                    disabled={readOnly}
                    ref={(element) => {
                      if (element) {
                        inputRefs.current.set(part.key, element)
                      } else {
                        inputRefs.current.delete(part.key)
                      }
                    }}
                    size="md"
                    value={part.name}
                  />
                  {/* Figma 2524:140699 Icon Button Color=White, Style=Weak, Size=Sm(24), Icon/Trash */}
                  <IconButton
                    aria-label={`파트 ${number} 삭제`}
                    color="white"
                    disabled={
                      readOnly ||
                      (part.partId !== undefined && !canDeleteSaved) ||
                      (parts.length === 1 && !allowRemoveLast)
                    }
                    icon={<TrashIcon />}
                    onClick={() => handleRemove(part.key, index)}
                    size="sm"
                    type="button"
                    variant="weak"
                  />
                </div>
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}
