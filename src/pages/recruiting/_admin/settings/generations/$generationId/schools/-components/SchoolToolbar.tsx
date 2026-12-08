import { AddIcon } from "@umc-product/icons"
import { Button, SearchField, Select } from "@umc-product/react"
import { useState } from "react"

import { cn } from "@/utils/cn"

import { SCHOOL_SORT_OPTIONS, type SchoolSort } from "./schoolList"

interface SchoolToolbarProps {
  query: string
  sort: SchoolSort
  canCreate: boolean
  onQueryChange: (query: string) => void
  onSortChange: (sort: SchoolSort) => void
  onCreate?: () => void
}

// Figma 설정 - 학교 관리 검색줄: 가로 간격 32, 높이 44, 검색 칸 474, 오른쪽 [학교 등록, 정렬] 간격 8
export function SchoolToolbar({
  query,
  sort,
  canCreate,
  onQueryChange,
  onSortChange,
  onCreate,
}: SchoolToolbarProps) {
  const [inputValue, setInputValue] = useState(query)
  const [prevQuery, setPrevQuery] = useState(query)
  const [pendingQueries, setPendingQueries] = useState<string[]>([])

  if (query !== prevQuery) {
    setPrevQuery(query)
    const matchedIndex = pendingQueries.indexOf(query)
    if (matchedIndex !== -1) {
      // 지연된 URL 탐색이 끝나며 들어온 이전 입력값이면 현재 입력칸을 덮어쓰지 않는다
      setPendingQueries(pendingQueries.slice(matchedIndex + 1))
    } else {
      // 뒤로 가기·링크 진입처럼 외부에서 URL이 바뀐 경우에만 입력칸을 동기화한다
      setPendingQueries([])
      setInputValue(query)
    }
  }

  const handleQueryChange = (next: string) => {
    setInputValue(next)
    setPendingQueries((current) => [...current, next])
    onQueryChange(next)
  }

  return (
    <div className="flex min-h-[44px] items-center justify-between gap-(--umc-spacing-gap-32)">
      <SearchField
        aria-label="학교 명 검색"
        className="w-full max-w-[474px]"
        onChange={(event) => handleQueryChange(event.target.value)}
        placeholder="학교 명으로 검색해주세요"
        value={inputValue}
      />
      <div className="flex shrink-0 items-center gap-(--umc-spacing-gap-8)">
        {canCreate && (
          <Button
            color="brand"
            leadingIcon={<AddIcon />}
            onClick={onCreate}
            size="sm"
            variant="fill"
          >
            학교 등록
          </Button>
        )}
        <Select
          aria-label="정렬 기준"
          className={cn(
            "w-auto min-w-[124px] shrink-0",
            // Figma 정렬 트리거: Chip(Size=Md, Neutral, Weak, 124x38, 둥글기 12, 흰 배경, 테두리 #e2e3e3)
            "[&_.umc-select__trigger]:[--umc-select-border-color:var(--umc-color-border-neutral-weak-200)]",
            "[&_.umc-select__trigger]:[--umc-select-fg:var(--umc-color-text-neutral-medium-600)]",
            "[&_.umc-select__trigger]:[--umc-select-height:38px]",
            "[&_.umc-select__trigger]:[--umc-select-icon-color:var(--umc-color-icon-neutral-strong-600)]",
            "[&_.umc-select__trigger]:gap-(--umc-spacing-gap-6) [&_.umc-select__trigger]:rounded-(--umc-radius-12) [&_.umc-select__trigger]:pr-[10px] [&_.umc-select__trigger]:pl-[14px] [&_.umc-select__trigger]:shadow-none",
            "[&_.umc-select__icon]:p-0",
          )}
          itemSize="sm"
          onValueChange={(next) => {
            if (next) onSortChange(next)
          }}
          options={SCHOOL_SORT_OPTIONS}
          size="md"
          value={sort}
        />
      </div>
    </div>
  )
}
