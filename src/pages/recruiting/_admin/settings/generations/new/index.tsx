import { useQueryClient } from "@tanstack/react-query"
import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router"
import { CheckCircleIcon } from "@umc-product/icons"
import { useToast } from "@umc-product/react"

import { generationApi } from "@/api/generation.api"
import { generationKeys, getLastGeneration } from "@/api/generation.queries"
import { type GenerationCreateInput } from "@/api/generation.types"
import { GENERATION_LIST_PATH } from "@/components/recruiting/adminNavigation"
import { RecruitingPageHeader } from "@/components/recruiting/RecruitingPageHeader"
import { useGenerationList } from "@/components/recruiting/useGenerationList"
import { getSettingsAccess } from "@/pages/recruiting/-permission/permission"
import { cn } from "@/utils/cn"

import {
  GENERATION_CREATED_MESSAGE,
  GENERATION_TOAST_WIDTH,
  GenerationInfoForm,
} from "../-components/GenerationInfoForm"
import { type GenerationFormValues } from "../-components/generationForm"

export const Route = createFileRoute(
  "/recruiting/_admin/settings/generations/new/",
)({
  // 목록에서 버튼을 숨겨도 URL로 들어올 수 있다. 만들 권한이 없으면 기수 목록으로 보낸다
  beforeLoad: ({ context }) => {
    if (getSettingsAccess(context.viewer, "generations") !== "edit") {
      throw redirect({ to: GENERATION_LIST_PATH, replace: true })
    }
  },
  component: NewGenerationPage,
})

// 사이드바가 없는 화면이라 브레드크럼을 직접 넘긴다. 시안: 설정 > 기수 설정 > 새 기수 생성
const BREADCRUMBS = [
  { label: "설정" },
  { label: "기수 설정", href: GENERATION_LIST_PATH },
  { label: "새 기수 생성" },
]

const EMPTY_VALUES: GenerationFormValues = {
  generation: "",
  startDate: "",
  startTime: "",
  endDate: "",
  endTime: "",
  recruitingStartDate: "",
  recruitingStartTime: "",
  recruitingEndDate: "",
  recruitingEndTime: "",
}

function NewGenerationPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const queryClient = useQueryClient()
  const { data: generations, challengerRoleId } = useGenerationList()

  const createGeneration = async (input: GenerationCreateInput) => {
    await generationApi.create(challengerRoleId ?? null, input)
    await queryClient.invalidateQueries({ queryKey: generationKeys.all })
    // Figma 5. Toast- 새 기수 생성완료: 기수 목록 위에 Type=Primary, 채운 체크 아이콘
    toast.show({
      message: GENERATION_CREATED_MESSAGE,
      icon: <CheckCircleIcon weight="fill" />,
      width: GENERATION_TOAST_WIDTH,
    })
    await navigate({ to: GENERATION_LIST_PATH })
  }

  return (
    <main
      className={cn(
        "flex flex-col gap-(--umc-spacing-gap-32)",
        // Figma 설정-기수 설정 / 2. 새 기수 버튼 클릭시 Contents Area: 48 64 80 64
        "px-[64px] pt-(--umc-spacing-padding-48) pb-[80px]",
      )}
    >
      <RecruitingPageHeader
        breadcrumbs={BREADCRUMBS}
        description="새로운 UMC 기수의 정보를 입력해요."
        title="새 기수 생성"
      />
      <GenerationInfoForm
        initialValues={EMPTY_VALUES}
        lastGeneration={generations ? getLastGeneration(generations) : ""}
        mode="create"
        onCancel={() => void navigate({ to: GENERATION_LIST_PATH })}
        onCreate={createGeneration}
      />
    </main>
  )
}
