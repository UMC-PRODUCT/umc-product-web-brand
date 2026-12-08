import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { SchoolToolbar } from "./SchoolToolbar"

function renderToolbar(query = "") {
  const onQueryChange = vi.fn()
  const onSortChange = vi.fn()
  const utils = render(
    <SchoolToolbar
      canCreate={false}
      onQueryChange={onQueryChange}
      onSortChange={onSortChange}
      query={query}
      sort="name"
    />,
  )
  return {
    ...utils,
    onQueryChange,
    rerenderQuery: (nextQuery: string) =>
      utils.rerender(
        <SchoolToolbar
          canCreate={false}
          onQueryChange={onQueryChange}
          onSortChange={onSortChange}
          query={nextQuery}
          sort="name"
        />,
      ),
  }
}

describe("SchoolToolbar 검색 입력 동기화", () => {
  it("query prop이 바뀌지 않은 채로 두 글자를 이어 입력해도 두 글자가 모두 남는다", () => {
    const { onQueryChange } = renderToolbar("")
    const input = screen.getByPlaceholderText("학교 명으로 검색해주세요")

    fireEvent.change(input, { target: { value: "a" } })
    fireEvent.change(input, { target: { value: "ab" } })

    expect(input).toHaveValue("ab")
    expect(onQueryChange).toHaveBeenNthCalledWith(1, "a")
    expect(onQueryChange).toHaveBeenNthCalledWith(2, "ab")
  })

  it("탐색이 늦게 끝나 이전 입력의 query prop이 도착해도 최신 입력값을 되돌리지 않는다", () => {
    const { rerenderQuery } = renderToolbar("")
    const input = screen.getByPlaceholderText("학교 명으로 검색해주세요")

    fireEvent.change(input, { target: { value: "a" } })
    fireEvent.change(input, { target: { value: "ab" } })

    // 첫 번째 입력("a")에 대한 URL 탐색이 늦게 완료된 상황
    rerenderQuery("a")
    expect(input).toHaveValue("ab")

    // 최신 입력("ab")이 반영된 뒤 뒤로 가기로 "a"로 돌아오면 입력칸도 "a"가 된다
    rerenderQuery("ab")
    rerenderQuery("a")
    expect(input).toHaveValue("a")
  })

  it("외부에서 query prop이 바뀌면 입력칸도 새 값으로 바뀐다", () => {
    const { rerenderQuery } = renderToolbar("")
    const input = screen.getByPlaceholderText("학교 명으로 검색해주세요")

    rerenderQuery("중앙대학교")
    expect(input).toHaveValue("중앙대학교")

    rerenderQuery("")
    expect(input).toHaveValue("")
  })
})
