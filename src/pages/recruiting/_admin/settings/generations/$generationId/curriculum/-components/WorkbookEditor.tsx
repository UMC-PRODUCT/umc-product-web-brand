import { AddIcon } from "@umc-product/icons"
import {
  type BreadcrumbItem,
  Button,
  SectionHeader,
  TextFieldBox,
} from "@umc-product/react"
import { useEffect, useRef, useState } from "react"

import { useAdminBreadcrumbs } from "@/components/recruiting/adminBreadcrumbs"
import { RecruitingPageHeader } from "@/components/recruiting/RecruitingPageHeader"

import { createEmptyWorkbook, removeById, updateById } from "./curriculumDraft"
import { type Curriculum } from "./curriculumTypes"
import { SortableList } from "./SortableList"
import { WorkbookEditItem } from "./WorkbookEditItem"

export const CURRICULUM_NAME_PLACEHOLDER = "커리큘럼 이름을 작성해주세요"

interface WorkbookEditorProps {
  partLabel: string
  curriculum: Curriculum
  onCancel: () => void
  onSave: (curriculum: Curriculum) => void
}

export function WorkbookEditor({
  partLabel,
  curriculum,
  onCancel,
  onSave,
}: WorkbookEditorProps) {
  const [draft, setDraft] = useState(curriculum)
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
              <button
                className="cursor-pointer"
                onClick={onCancel}
                type="button"
              >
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

  const addWorkbook = () =>
    setDraft((current) => ({
      ...current,
      workbooks: [...current.workbooks, createEmptyWorkbook()],
    }))

  return (
    <div className="flex flex-col gap-(--umc-spacing-gap-32)">
      <div className="flex flex-col">
        <RecruitingPageHeader
          breadcrumbs={breadcrumbs}
          title={
            <span className="outline-none" ref={headingRef} tabIndex={-1}>
              {title}
            </span>
          }
        />
        <div className="flex h-10 items-center justify-end gap-2">
          <Button color="white" onClick={onCancel} size="sm">
            취소
          </Button>
          <Button onClick={() => onSave(draft)} size="sm">
            저장하기
          </Button>
        </div>
      </div>
      <div className="flex flex-col gap-10 rounded-2xl border border-teal-grey-100 bg-white px-5 py-7 shadow-drop-neutral-2 lg:px-6">
        <div className="flex flex-col gap-4">
          <SectionHeader
            level={2}
            number="01"
            size="md"
            title="커리큘럼 이름"
          />
          <div className="max-w-[420px] md:pl-4">
            <TextFieldBox
              aria-label="커리큘럼 이름"
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  title: event.target.value,
                }))
              }
              placeholder={CURRICULUM_NAME_PLACEHOLDER}
              value={draft.title}
            />
          </div>
        </div>
        <div className="flex flex-col gap-4">
          <SectionHeader
            level={2}
            number="02"
            size="md"
            slot={
              <Button
                color="white"
                leadingIcon={<AddIcon />}
                onClick={addWorkbook}
                size="sm"
              >
                추가하기
              </Button>
            }
            title="워크북"
          />
          <SortableList
            className="flex flex-col gap-3"
            items={draft.workbooks}
            onReorder={(workbooks) =>
              setDraft((current) => ({ ...current, workbooks }))
            }
            renderItem={(workbook, index, handle) => (
              <WorkbookEditItem
                handle={handle}
                onChange={(next) =>
                  setDraft((current) => ({
                    ...current,
                    workbooks: updateById(
                      current.workbooks,
                      next.id,
                      () => next,
                    ),
                  }))
                }
                onDelete={() =>
                  setDraft((current) => ({
                    ...current,
                    workbooks: removeById(current.workbooks, workbook.id),
                  }))
                }
                order={index + 1}
                workbook={workbook}
              />
            )}
          />
        </div>
      </div>
    </div>
  )
}
