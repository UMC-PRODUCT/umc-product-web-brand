import { FormHeader } from "@umc-product/react"
import { type ReactNode } from "react"

import "./application-form.css"

interface ApplicationFormHeaderProps {
  title: string
  schoolLogoUrl?: string
  // 있으면 제목 앞의 학교 이름을 떼고 둘째 줄에 쓴다
  schoolName?: string
  // 파트 단계에서만 붙는 파트 이름 (예: PM)
  partLabel?: string
  // 시트 오른쪽 위에 붙는 정보 (예: 제출 시각과 결과)
  caption?: ReactNode
}

// 공고 제목은 학교 이름으로 시작한다(예: "한양대학교 ERICA UMC 11기 정규 모집").
// 시안은 제목에 "UMC 11기 정규 모집"만 두고 학교는 둘째 줄에 두므로, 학교 이름 뒤에 공백이 이어질 때만 앞에서 뗀다
export function stripSchoolName(title: string, schoolName?: string): string {
  if (!schoolName) return title
  const prefix = `${schoolName} `
  if (!title.startsWith(prefix)) return title
  const rest = title.slice(prefix.length).trimStart()
  return rest === "" ? title : rest
}

// 지원서 시트 위쪽 탭. 디자인 시스템 FormHeader가 시안(Form/Header)과 같다.
// Figma 2188:295685: 학교 로고 + 공고 제목, 둘째 줄 "학교", 파트 단계는 "학교 · 파트"
export function ApplicationFormHeader({
  title,
  schoolLogoUrl,
  schoolName,
  partLabel,
  caption,
}: ApplicationFormHeaderProps) {
  const subtitle = [schoolName, partLabel].filter(Boolean).join(" · ")

  return (
    <FormHeader
      caption={caption}
      className="application-form-header"
      subtitle={subtitle || undefined}
      thumbnail={schoolLogoUrl ? <img alt="" src={schoolLogoUrl} /> : undefined}
      title={stripSchoolName(title, schoolName)}
    />
  )
}
