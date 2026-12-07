import { Link } from "@tanstack/react-router"

import { type Generation } from "@/api/generation.types"
import { cn } from "@/utils/cn"

import { getActivityYear } from "./generationForm"

interface GenerationCardProps {
  generation: Generation
}

// Figma Recruiting / Generation Card (Default, Hover). 누르면 그 기수의 기수 관리로 간다
export function GenerationCard({ generation }: GenerationCardProps) {
  return (
    <Link
      className={cn(
        "flex flex-col gap-(--umc-spacing-gap-4) rounded-(--umc-radius-12)",
        // Figma 안쪽 여백 16에서 안쪽 테두리 1px을 뺐다
        "border border-neutral-weaker-100 bg-white p-[15px] shadow-drop-neutral-3",
        // Hover: Semantic/Fill/Brand/Weaker-50 #f4fbfa, Semantic/Border/Brand/Weaker-100 #ddf4f1
        "hover:border-primary-weaker-100 hover:bg-fill-primary-weaker-50",
        "outline-teal-500 outline-offset-2 focus-visible:outline-2 motion-safe:transition-colors",
      )}
      params={{ generationId: generation.id }}
      to="/recruiting/settings/generations/$generationId"
    >
      <span className="text-body-3-semibold text-brand-default-600">
        {getActivityYear(generation.startDate)}
      </span>
      {/* Figma Title/3-Semibold: 같은 텍스트 스타일 토큰이 없어 임의 값을 쓴다 */}
      <span className="font-semibold text-[18px] text-neutral-strong-800 leading-[1.4]">
        UMC {generation.generation}기
      </span>
      {/* Figma Body/4-Medium: 같은 텍스트 스타일 토큰이 없어 임의 값을 쓴다 */}
      <span className="font-medium text-[13px] text-neutral-weak-500 leading-[1.5]">
        {generation.startDate} ~ {generation.endDate}
      </span>
    </Link>
  )
}
