import { FormHeader } from "@umc-product/react"

interface ApplicationFormHeaderProps {
  title: string
  schoolLogoUrl?: string
  // 공고 데이터에 학교 이름이 없어 지금은 넘기지 않는다
  schoolName?: string
  // 파트 단계에서만 붙는 파트 이름 (예: PM)
  partLabel?: string
}

// 지원서 시트 위쪽 탭. 디자인 시스템 FormHeader가 시안(Form/Header)과 같다.
// Figma 2188:295685: 학교 로고 + 공고 제목, 둘째 줄 "학교", 파트 단계는 "학교 · 파트"
export function ApplicationFormHeader({
  title,
  schoolLogoUrl,
  schoolName,
  partLabel,
}: ApplicationFormHeaderProps) {
  const subtitle = [schoolName, partLabel].filter(Boolean).join(" · ")

  return (
    <FormHeader
      subtitle={subtitle || undefined}
      thumbnail={schoolLogoUrl ? <img alt="" src={schoolLogoUrl} /> : undefined}
      title={title}
    />
  )
}
