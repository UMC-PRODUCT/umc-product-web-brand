import { TextFieldBoxField } from "@umc-product/react"
import { type ComponentPropsWithRef } from "react"

import { cn } from "@/utils/cn"

// 고칠 수 없는 칸은 disabled로 둔다. readOnly는 눌렀을 때 포커스와 테두리가 생겨 받지 않는다
interface BoxInputProps
  extends Omit<ComponentPropsWithRef<"input">, "size" | "readOnly"> {
  size?: "lg" | "md"
  // 칸 안 앞쪽 글자 (예: 시작, 종료, 년도). 칸 이름은 aria-label로 따로 준다
  leading?: string
  invalid?: boolean
  // 비활성 모양. 기본은 disabled와 같고, 자동 입력 칸처럼 고칠 수 없어도 편집 모양으로 둘 때 false
  mutedLook?: boolean
  fieldClassName?: string
}

// 디자인 시스템 TextFieldBox는 칸 안 앞쪽 글자가 없어 Field 상자만 가져다 쓴다.
// Figma Text Field/Input Box/Date & Time, Text Field/Box/Field
export function BoxInput({
  size = "md",
  leading,
  invalid,
  disabled,
  mutedLook = disabled,
  fieldClassName,
  className,
  ...inputProps
}: BoxInputProps) {
  return (
    <TextFieldBoxField
      className={cn(
        mutedLook && [
          // Figma State=Disabled. 배경과 테두리는 디자인 시스템 비활성 모양을 그대로 쓰고,
          // 값은 읽을 수 있어야 해서 글자만 시안 색으로 둔다
          "[--umc-text-field-box-field-fg:var(--umc-color-text-neutral-weak-500)]",
          "[--umc-text-field-box-field-placeholder-color:var(--umc-color-text-placeholder)]",
        ],
        // 편집 모양으로 둔 칸도 마우스를 올리거나 눌렀을 때 테두리가 바뀌지 않게 한다
        disabled && "pointer-events-none",
        fieldClassName,
      )}
      disabled={mutedLook}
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
        disabled={disabled}
        {...inputProps}
      />
    </TextFieldBoxField>
  )
}
