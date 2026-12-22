import { FormSheet } from "@umc-product/react"
import { type ReactNode } from "react"

import "./application-form.css"

interface ApplicationFormSheetProps {
  header: ReactNode
  children: ReactNode
}

// 지원하기와 내 지원서 상세가 함께 쓰는 문항 시트
export function ApplicationFormSheet({
  header,
  children,
}: ApplicationFormSheetProps) {
  return (
    <FormSheet className="application-form-sheet" header={header}>
      {/* Figma 2188:295688 Form/Question Editor 높이 157 = 문항 87 + 위 여백 32 + 아래 여백 38.
          시트 본문(테두리 1, 위 8, 아래 32)과 합쳐 문항 사이 간격 70, 첫 문항 위 32, 마지막 문항 아래 70이 되게 맞춘다 */}
      <div className="flex flex-col gap-[70px] pt-[23px] pb-[37px]">
        {children}
      </div>
    </FormSheet>
  )
}
