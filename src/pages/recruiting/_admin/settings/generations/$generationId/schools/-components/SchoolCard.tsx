import { EditIcon } from "@umc-product/icons"
import { IconButton } from "@umc-product/react"

import { type SchoolSummary } from "@/api/school.types"
import { cn } from "@/utils/cn"

interface SchoolCardProps {
  school: SchoolSummary
  canEdit: boolean
  onEdit?: (school: SchoolSummary) => void
}

// Figma Recruiting /School Card (default / Hover)
export function SchoolCard({ school, canEdit, onEdit }: SchoolCardProps) {
  return (
    <article
      className={cn(
        "flex min-h-[112px] items-center gap-(--umc-spacing-gap-16) rounded-(--umc-radius-12) border border-neutral-weaker-100 bg-fill-neutral-default shadow-drop-neutral-3",
        // Figma 안쪽 테두리 1px: 패딩 16에서 테두리 두께 1px을 빼서 외곽 기준 여백을 맞춘다
        "p-[15px]",
        // Figma Hover: Semantic/Fill/Brand/Weaker-50(#f4fbfa), Semantic/Border/Brand/Weaker-100(#ddf4f1)
        "hover:border-primary-weaker-100 hover:bg-fill-primary-weaker-50 motion-safe:transition-colors",
      )}
    >
      {school.logoUrl ? (
        <img
          alt=""
          className="size-[60px] shrink-0 rounded-(--umc-radius-full) border border-neutral-weaker-100 object-cover"
          src={school.logoUrl}
        />
      ) : (
        <div
          aria-hidden="true"
          className="size-[60px] shrink-0 rounded-(--umc-radius-full) border border-neutral-weaker-100 bg-fill-neutral-medium-100"
        />
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-(--umc-spacing-gap-8)">
        <span className="text-body-3-semibold text-brand-default-600">
          {school.chapterName ?? "지부 미배정"}
        </span>
        <div className="flex flex-col gap-(--umc-spacing-gap-4)">
          <div className="flex items-center gap-(--umc-spacing-2)">
            {/* Figma Title/3-Semibold (18px, 600, 140%): 코드 토큰에 title-3-semibold가 없어 임의 값 사용 */}
            <h2 className="truncate font-semibold text-[18px] text-neutral-strong-800 leading-[1.4]">
              {school.schoolName}
            </h2>
            {canEdit && (
              <IconButton
                aria-label={`${school.schoolName} 수정`}
                className="[--umc-icon-button-bg:transparent]"
                color="white"
                icon={<EditIcon />}
                onClick={() => onEdit?.(school)}
                size="sm"
                variant="weak"
              />
            )}
          </div>
          {/* Figma Body/4-Medium (13px, 500, 150%): 코드 토큰에 body-4-medium이 없어 임의 값 사용 */}
          <p className="flex items-center gap-(--umc-spacing-2) font-medium text-[13px] text-neutral-weak-500 leading-[1.5]">
            <span>총</span>
            <span>{school.memberCount}</span>
            <span>명</span>
          </p>
        </div>
      </div>
    </article>
  )
}
