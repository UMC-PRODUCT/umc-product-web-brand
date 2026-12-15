import { useQuery, useQueryClient } from "@tanstack/react-query"
import { useMemo } from "react"

import { chapterApi } from "@/api/chapter.api"
import {
  type ChapterAssignments,
  type ChapterSaveInput,
} from "@/api/chapter.types"
import { selectGenerationDetailRoleId } from "@/api/generation.queries"
import { myInfoQuery } from "@/api/member.queries"

import { schoolKeys } from "../../schools/-api/schools.queries"
import { chapterKeys, chaptersQuery } from "./chapters.queries"

// 지부 배정 API는 학교 관리와 같은 기준으로 직책 ID를 고른다 (슈퍼 관리자 null, 지부장은 지부 직책).
// 내 정보를 받기 전에는 요청하지 않는다
export interface ChapterAssignmentsResult {
  data: ChapterAssignments | undefined
  isPending: boolean
  isError: boolean
}

export function useChapterAssignments(
  generationId: string,
): ChapterAssignmentsResult {
  const { data: me, isError: isMyInfoError } = useQuery(myInfoQuery())
  const challengerRoleId = me
    ? selectGenerationDetailRoleId(me, generationId)
    : undefined
  const query = useQuery(chaptersQuery(generationId, challengerRoleId))
  const isError = isMyInfoError || query.isError
  return {
    data: query.data,
    isPending: !isError && query.isPending,
    isError,
  }
}

export interface ChapterAssignmentActions {
  // 저장하고 저장된 배정을 돌려준다. 지부 캐시를 결과로 바꾸고, 학교 목록·상세의 지부명이 갱신되도록 학교 캐시를 무효화한다
  save: (input: ChapterSaveInput) => Promise<ChapterAssignments>
  // 편집 버전 충돌 뒤 최신 배정을 다시 받는다
  reload: () => Promise<ChapterAssignments>
}

export function useChapterAssignmentActions(
  generationId: string,
): ChapterAssignmentActions {
  const queryClient = useQueryClient()

  return useMemo(() => {
    const resolveRoleId = async () =>
      selectGenerationDetailRoleId(
        await queryClient.ensureQueryData(myInfoQuery()),
        generationId,
      )

    // 저장·재조회 결과를 캐시에 넣기 전에 진행 중인 조회를 취소한다.
    // 그보다 먼저 시작한 조회가 늦게 끝나면 캐시를 옛 편집 버전으로 되돌리기 때문이다
    const replaceAssignments = async (next: ChapterAssignments) => {
      const queryKey = chapterKeys.list(generationId)
      await queryClient.cancelQueries({ queryKey })
      queryClient.setQueryData(queryKey, next)
    }

    return {
      save: async (input) => {
        const saved = await chapterApi.save(
          generationId,
          await resolveRoleId(),
          input,
        )
        await replaceAssignments(saved)
        await queryClient.invalidateQueries({ queryKey: schoolKeys.all })
        return saved
      },
      reload: async () => {
        const latest = await chapterApi.list(
          generationId,
          await resolveRoleId(),
        )
        await replaceAssignments(latest)
        // 학교 참여가 바뀌어 충돌했을 수 있어 학교 캐시도 다시 받게 한다
        await queryClient.invalidateQueries({ queryKey: schoolKeys.all })
        return latest
      },
    }
  }, [queryClient, generationId])
}
