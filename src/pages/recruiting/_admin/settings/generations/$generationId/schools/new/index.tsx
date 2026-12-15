import { useQueryClient } from "@tanstack/react-query"
import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router"
import { CheckCircleIcon } from "@umc-product/icons"
import { useToast } from "@umc-product/react"

import { type SchoolInput } from "@/api/school.types"
import { useAdminBreadcrumbs } from "@/components/recruiting/adminBreadcrumbs"
import { RecruitingPageHeader } from "@/components/recruiting/RecruitingPageHeader"
import { getSettingsAccess } from "@/pages/recruiting/-permission/permission"
import { cn } from "@/utils/cn"

import { chapterKeys } from "../../chapters/-api/chapters.queries"
import { schoolKeys } from "../-api/schools.queries"
import { useSchoolActions } from "../-api/useSchools"
import {
  SCHOOL_CREATED_MESSAGE,
  SCHOOL_TOAST_WIDTH,
  SchoolInfoForm,
} from "../-components/SchoolInfoForm"
import { EMPTY_SCHOOL_FORM } from "../-components/schoolForm"

export const Route = createFileRoute(
  "/recruiting/_admin/settings/generations/$generationId/schools/new/",
)({
  // 목록에서 버튼을 숨겨도 URL로 들어올 수 있다. 등록 권한이 없으면 학교 목록으로 보낸다
  beforeLoad: ({ context, params }) => {
    if (getSettingsAccess(context.viewer, "schools") !== "edit") {
      throw redirect({
        to: "/recruiting/settings/generations/$generationId/schools",
        params,
        replace: true,
      })
    }
  },
  component: NewSchoolPage,
})

function NewSchoolPage() {
  const { generationId } = Route.useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const queryClient = useQueryClient()
  const layoutBreadcrumbs = useAdminBreadcrumbs() ?? []
  const { create } = useSchoolActions(generationId)

  const createSchool = async (input: SchoolInput) => {
    await create(input)
    // 지부 관리 화면은 지부 배정 응답의 학교 목록을 쓰므로 그 캐시도 무효화한다
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: schoolKeys.all }),
      queryClient.invalidateQueries({
        queryKey: chapterKeys.list(generationId),
      }),
    ])
    // Figma 학교 등록 완료 토스트: 목록 위에 Type=Primary, 채운 체크 아이콘
    toast.show({
      message: SCHOOL_CREATED_MESSAGE,
      icon: <CheckCircleIcon weight="fill" />,
      width: SCHOOL_TOAST_WIDTH,
    })
    await navigate({
      to: "/recruiting/settings/generations/$generationId/schools",
      params: { generationId },
    })
  }

  return (
    <div
      className={cn(
        "flex flex-col gap-(--umc-spacing-gap-32)",
        // Figma 설정 - 학교 등록 Contents Area: 40 60 80 32
        "pt-(--umc-spacing-padding-40) pr-[60px] pb-[80px] pl-(--umc-spacing-padding-32)",
      )}
    >
      <RecruitingPageHeader
        breadcrumbs={[...layoutBreadcrumbs, { label: "학교 등록" }]}
        title="학교 등록"
      />
      <SchoolInfoForm
        canEdit
        initialValues={EMPTY_SCHOOL_FORM}
        mode="create"
        onSubmit={createSchool}
      />
    </div>
  )
}
