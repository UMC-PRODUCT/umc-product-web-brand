import { TextFieldBoxField } from "@umc-product/react"
import { type ComponentPropsWithRef } from "react"

import { cn } from "@/utils/cn"

interface BoxInputProps extends Omit<ComponentPropsWithRef<"input">, "size"> {
  size?: "lg" | "md"
  // 칸 안 앞쪽 글자 (예: 시작, 종료, 년도). 칸 이름은 aria-label로 따로 준다
  leading?: string
  invalid?: boolean
  // 읽기 전용(Disabled) 모양. 기본은 readOnly와 같고, 자동 입력 칸처럼 고칠 수 없어도 편집 모양으로 둘 때 false
  mutedLook?: boolean
  fieldClassName?: string
}

// 디자인 시스템 TextFieldBox는 칸 안 앞쪽 글자와 읽기 전용 모양이 없어 Field 상자만 가져다 쓴다.
// Figma Text Field/Input Box/Date & Time, Text Field/Box/Field
export function BoxInput({
  size = "md",
  leading,
  invalid,
  readOnly,
  mutedLook = readOnly,
  fieldClassName,
  className,
  ...inputProps
}: BoxInputProps) {
  return (
    <TextFieldBoxField
      className={cn(
        mutedLook && [
          // Figma State=Disabled 모양. 값은 읽을 수 있어야 해서 disabled 대신 readOnly로 두고 모양만 입힌다.
          // 테두리 WarmGray-150(#efedeb)은 토큰에 없어 디자인 시스템 비활성 테두리(neutral-weaker-100)를 쓴다
          "[--umc-text-field-box-field-bg:var(--umc-color-fill-neutral-weaker-50)]",
          "[--umc-text-field-box-field-border-color:var(--umc-color-border-neutral-weaker-100)]",
          "[--umc-text-field-box-field-fg:var(--umc-color-text-neutral-weak-500)]",
          // 키보드로 들어왔을 때는 테두리로 위치를 보여 준다
          "focus-within:[--umc-text-field-box-field-border-color:var(--umc-color-border-primary-strong-500)]",
        ],
        fieldClassName,
      )}
      invalid={invalid}
      size={size}
    >
      {leading && (
        <span
          aria-hidden
          className={cn(
            "shrink-0 pr-(--umc-spacing-padding-6)",
            mutedLook ? "text-placeholder" : "text-neutral-default-900",
          )}
        >
          {leading}
        </span>
      )}
      <input
        aria-invalid={invalid || undefined}
        className={cn("umc-text-field-box-field__input", className)}
        readOnly={readOnly}
        {...inputProps}
      />
    </TextFieldBoxField>
  )
}
