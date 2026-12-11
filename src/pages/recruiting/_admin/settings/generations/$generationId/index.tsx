import { useQueryClient } from "@tanstack/react-query"
import { createFileRoute, useNavigate } from "@tanstack/react-router"
import { CheckCircleIcon } from "@umc-product/icons"
import { useToast } from "@umc-product/react"

import { generationApi, getSampleGeneration } from "@/api/generation.api"
import { generationKeys, getLastGeneration } from "@/api/generation.queries"
import { GENERATION_LIST_PATH } from "@/components/recruiting/adminNavigation"
import { RecruitingPageHeader } from "@/components/recruiting/RecruitingPageHeader"
import { useGenerationList } from "@/components/recruiting/useGenerationList"
import { useGenerationNumber } from "@/components/recruiting/useGenerationNumber"
import { getSettingsAccess } from "@/pages/recruiting/-permission/permission"
import { cn } from "@/utils/cn"

import {
  GENERATION_DELETED_MESSAGE,
  GENERATION_TOAST_WIDTH,
  GenerationInfoForm,
} from "../-components/GenerationInfoForm"
import { type GenerationFormValues } from "../-components/generationForm"

export const Route = createFileRoute(
  "/recruiting/_admin/settings/generations/$generationId/",
)({
  component: GenerationPage,
})

const DESCRIPTION = {
  edit: "생성된 기수의 정보를 확인하고 수정하거나 삭제할 수 있어요.",
  // 시안은 편집 문구와 같다. 읽기 권한에는 수정·삭제 안내를 빼서 보여 준다
  read: "생성된 기수의 정보를 확인할 수 있어요.",
}

function GenerationPage() {
  const { viewer } = Route.useRouteContext()
  const { generationId } = Route.useParams()
  const generation = useGenerationNumber(generationId)
  const navigate = useNavigate()
  const toast = useToast()
  const queryClient = useQueryClient()
  const { data: generations } = useGenerationList()
  // 목록에 없는 기수(내 정보의 현재 기수 등)는 mock 예시 값으로 보여 준다. 저장할 곳이 없어 저장하면 실패 토스트가 뜬다
  const saved = generations?.find((item) => item.id === generationId)
  const initialValues = saved ?? getSampleGeneration(generation)
  const refreshList = () =>
    queryClient.invalidateQueries({ queryKey: generationKeys.all })
  // SUPER_ADMIN, HQ_LEAD는 편집, 나머지 운영진은 읽기 (permission.ts의 generations 표)
  const canEdit = getSettingsAccess(viewer, "generations") === "edit"

  // 되돌리면 기수를 다시 살리고 보던 기수 관리 화면으로 돌아온다
  const undoRemove = async () => {
    await generationApi.restore(generationId)
    await refreshList()
    await navigate({
      to: "/recruiting/settings/generations/$generationId",
      params: { generationId },
    })
  }

  const removeGeneration = async () => {
    await generationApi.remove(generationId)
    await refreshList()
    // Figma 4-1. 삭제하기 클릭시 _ Toast: Toast Bottom Type=Error, 채운 체크 아이콘, "되돌리기" 버튼
    toast.show({
      message: GENERATION_DELETED_MESSAGE,
      color: "error",
      icon: <CheckCircleIcon weight="fill" />,
      action: { label: "되돌리기", onClick: () => void undoRemove() },
      width: GENERATION_TOAST_WIDTH,
    })
    await navigate({ to: GENERATION_LIST_PATH })
  }

  const saveGeneration = async (values: GenerationFormValues) => {
    await generationApi.update(generationId, values)
    await refreshList()
  }

  return (
    <div
      className={cn(
        "flex flex-col gap-(--umc-spacing-gap-32)",
        // Figma (중앙) 설정-기수 관리 Contents Area: 48 64 80 64
        "px-[64px] pt-(--umc-spacing-padding-48) pb-[80px]",
      )}
    >
      {/* 시안의 제목은 기수 이름("11기"). 기수 번호를 모르면(기수 API 전) 메뉴 이름을 쓴다 */}
      <RecruitingPageHeader
        description={canEdit ? DESCRIPTION.edit : DESCRIPTION.read}
        title={generation ? `${generation}기` : "기수 관리"}
      />
      {/* 다른 기수로 이동하거나 목록을 처음 받아 저장 값으로 바뀔 때만 폼을 다시 시작한다 */}
      <GenerationInfoForm
        canEdit={canEdit}
        initialValues={initialValues}
        key={`${generationId}-${saved ? "saved" : "sample"}`}
        lastGeneration={generations ? getLastGeneration(generations) : ""}
        onDelete={removeGeneration}
        onSave={saveGeneration}
      />
    </div>
  )
}
