import {
  type BreadcrumbItem,
  Button,
  SectionHeader,
  TextFieldBox,
} from "@umc-product/react"
import { useEffect, useRef } from "react"

import { useAdminBreadcrumbs } from "@/components/recruiting/adminBreadcrumbs"
import { RecruitingPageHeader } from "@/components/recruiting/RecruitingPageHeader"
import { SortableList } from "@/components/recruiting/SortableList"

import { AddItemButton } from "./AddItemButton"
import { CurriculumTimestamp } from "./CurriculumTimestamp"
import { createEmptyWorkbook, removeById, updateById } from "./curriculumDraft"
import { type Curriculum } from "./curriculumTypes"
import { WorkbookEditItem } from "./WorkbookEditItem"

export const CURRICULUM_NAME_PLACEHOLDER = "커리큘럼 이름을 작성해주세요"

interface WorkbookEditorProps {
  partLabel: string
  curriculum: Curriculum
  updatedAt: string | null
  showErrors: boolean
  onChange: (curriculum: Curriculum) => void
  onTitleBlur: () => void
  onDelete: () => void
  onBack: () => void
}

export function WorkbookEditor({
  partLabel,
  curriculum,
  updatedAt,
  showErrors,
  onChange,
  onTitleBlur,
  onDelete,
  onBack,
}: WorkbookEditorProps) {
  const headingRef = useRef<HTMLSpanElement>(null)
  const layoutBreadcrumbs = useAdminBreadcrumbs() ?? []
  const curriculumBreadcrumb = layoutBreadcrumbs.at(-1)
  const title = `${partLabel} 워크북 편집`
  const breadcrumbs: BreadcrumbItem[] = [
    ...layoutBreadcrumbs.slice(0, -1),
    ...(curriculumBreadcrumb
      ? [
          {
            label: (
              <button className="cursor-pointer" onClick={onBack} type="button">
                {curriculumBreadcrumb.label}
              </button>
            ),
          },
        ]
      : []),
    { label: title },
  ]

  useEffect(() => {
    headingRef.current?.focus()
  }, [])

  const isTitleInvalid = showErrors && curriculum.title.trim() === ""

  return (
    <div className="flex flex-col gap-(--umc-spacing-gap-32)">
      <RecruitingPageHeader
        breadcrumbs={breadcrumbs}
        title={
          <span className="outline-none" ref={headingRef} tabIndex={-1}>
            {title}
          </span>
        }
      />
      <div className="flex flex-col gap-2">
        {updatedAt && (
          <div className="flex justify-end pr-2">
            <CurriculumTimestamp label="최근 수정" value={updatedAt} />
          </div>
        )}
        <div className="flex flex-col gap-10 rounded-2xl border border-teal-grey-100 bg-white px-5 py-7 shadow-drop-neutral-2 lg:px-6">
          <div className="flex flex-col gap-4">
            <SectionHeader
              level={2}
              number="01"
              size="md"
              title="커리큘럼 이름"
            />
            <div className="md:pl-4">
              <TextFieldBox
                aria-label="커리큘럼 이름"
                invalid={isTitleInvalid}
                onBlur={onTitleBlur}
                onChange={(event) =>
                  onChange({ ...curriculum, title: event.target.value })
                }
                placeholder={CURRICULUM_NAME_PLACEHOLDER}
                value={curriculum.title}
              />
            </div>
          </div>
          <div className="flex flex-col gap-4">
            <SectionHeader level={2} number="02" size="md" title="워크북" />
            <SortableList
              className="flex flex-col gap-3 md:pl-4"
              items={curriculum.workbooks}
              onReorder={(workbooks) => onChange({ ...curriculum, workbooks })}
              renderItem={(workbook, index, handle) => (
                <WorkbookEditItem
                  handle={handle}
                  onChange={(next) =>
                    onChange({
                      ...curriculum,
                      workbooks: updateById(
                        curriculum.workbooks,
                        next.id,
                        () => next,
                      ),
                    })
                  }
                  onDelete={() =>
                    onChange({
                      ...curriculum,
                      workbooks: removeById(curriculum.workbooks, workbook.id),
                    })
                  }
                  order={index}
                  showErrors={showErrors}
                  workbook={workbook}
                />
              )}
            />
            <AddItemButton
              label="워크북 추가하기"
              onClick={() =>
                onChange({
                  ...curriculum,
                  workbooks: [...curriculum.workbooks, createEmptyWorkbook()],
                })
              }
            />
          </div>
        </div>
      </div>
      <div className="flex items-center justify-between">
        <Button color="red" onClick={onDelete} size="sm" variant="weak">
          삭제하기
        </Button>
        <Button color="neutral" onClick={onBack} size="sm" variant="weak">
          이전
        </Button>
      </div>
    </div>
  )
}
