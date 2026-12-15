import { useDroppable } from "@dnd-kit/core"
import { useId } from "react"

import { type ChapterSchool } from "@/api/chapter.types"
import { cn } from "@/utils/cn"

import { SchoolChip } from "./SchoolChip"

export const POOL_DROP_ID = "chapter-pool"

interface SchoolPoolPanelProps {
  unassignedSchools: readonly ChapterSchool[]
  assignedSchools: readonly ChapterSchool[]
  assignedChapterKeyBySchoolId: ReadonlyMap<string, string>
  canEdit: boolean
  disabled?: boolean
}

// Figma 1705:348289 참여 학교 목록 패널 (전체가 배정 해제 드롭 영역)
export function SchoolPoolPanel({
  unassignedSchools,
  assignedSchools,
  assignedChapterKeyBySchoolId,
  canEdit,
  disabled = false,
}: SchoolPoolPanelProps) {
  const titleId = useId()
  const { isOver, setNodeRef } = useDroppable({
    id: POOL_DROP_ID,
    disabled: !canEdit || disabled,
  })

  const totalCount = unassignedSchools.length + assignedSchools.length

  return (
    <aside
      aria-labelledby={titleId}
      className={cn(
        // Figma 1705:348289: 고정 폭 280(내용 216), 흰 배경, 1px 안쪽 테두리 #eff0f0, 모서리 12, Shadow/Drop/Neutral_3
        "w-[280px] shrink-0 self-start rounded-(--umc-radius-12) border border-neutral-weaker-100 bg-white shadow-drop-neutral-3 motion-safe:transition-colors",
        // Figma 여백 28 32 32 32에서 안쪽 테두리 1px 차감
        "pt-[27px] pr-[31px] pb-[31px] pl-[31px]",
        isOver && canEdit && "border-primary-strong-500 bg-surface-brand-weak",
      )}
      ref={canEdit ? setNodeRef : undefined}
    >
      {/* Figma 헤더와 목록 묶음 간격 23 */}
      <div className="flex flex-col gap-[23px]">
        <div className="flex flex-col gap-[2px]">
          {/* Figma Title/3-Semibold (18px, 600, 1.4, 0em) — 디자인 토큰에 title-3-semibold가 없어 임의 값 사용 */}
          <h2
            className="font-semibold text-[18px] text-brand-strong-800 leading-[1.4]"
            id={titleId}
          >
            UMC 참여 학교
          </h2>
          <p className="text-body-3-regular text-neutral-weak-500">
            총 {totalCount}개 학교
          </p>
        </div>

        {totalCount === 0 ? (
          /* Figma 1665:260889 참여 학교 없음 안내 */
          <div className="flex min-h-[200px] items-center justify-center">
            <p className="text-center text-body-3-medium text-placeholder">
              참여 학교가 없습니다
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-(--umc-spacing-gap-16)">
            <section
              aria-label="배정 대기 중인 학교"
              className="flex flex-col gap-(--umc-spacing-gap-16)"
            >
              <div className="flex items-center gap-(--umc-spacing-gap-4)">
                <h3 className="text-body-1-medium text-neutral-weak-500">
                  배정 대기 중인 학교
                </h3>
                <span className="text-brand-default-600 text-title-4-medium">
                  {unassignedSchools.length}
                </span>
              </div>
              {unassignedSchools.length > 0 && (
                <ul className="flex flex-col items-start gap-(--umc-spacing-gap-8)">
                  {unassignedSchools.map((school) => (
                    <li key={school.schoolId}>
                      <SchoolChip
                        canEdit={canEdit}
                        color="brand"
                        disabled={disabled}
                        dragId={`pool:${school.schoolId}`}
                        school={school}
                        sourceChapterKey={null}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Figma 1705:347053 배정된 학교가 0개면 구분선과 이 묶음을 숨긴다 */}
            {assignedSchools.length > 0 && (
              <>
                <hr className="border-0 border-neutral-weak-200 border-t" />
                <section
                  aria-label="배정된 학교"
                  className="flex flex-col gap-(--umc-spacing-gap-16)"
                >
                  <div className="flex items-center gap-(--umc-spacing-gap-4)">
                    <h3 className="text-body-1-medium text-neutral-weak-500">
                      배정된 학교
                    </h3>
                    <span className="text-brand-default-600 text-title-4-medium">
                      {assignedSchools.length}
                    </span>
                  </div>
                  <ul className="flex flex-col items-start gap-(--umc-spacing-gap-8)">
                    {assignedSchools.map((school) => (
                      <li key={school.schoolId}>
                        <SchoolChip
                          canEdit={canEdit}
                          color="neutral"
                          disabled={disabled}
                          dragId={`pool:${school.schoolId}`}
                          school={school}
                          sourceChapterKey={
                            assignedChapterKeyBySchoolId.get(school.schoolId) ??
                            null
                          }
                        />
                      </li>
                    ))}
                  </ul>
                </section>
              </>
            )}
          </div>
        )}
      </div>
    </aside>
  )
}
