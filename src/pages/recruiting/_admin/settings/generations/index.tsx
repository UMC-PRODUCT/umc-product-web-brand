import { useQuery } from "@tanstack/react-query"
import { createFileRoute, useNavigate } from "@tanstack/react-router"
import { AddIcon } from "@umc-product/icons"
import { Button } from "@umc-product/react"

import { generationCreationEligibilityQuery } from "@/api/generation.queries"
import { type Generation } from "@/api/generation.types"
import { RecruitingPageHeader } from "@/components/recruiting/RecruitingPageHeader"
import { useGenerationList } from "@/components/recruiting/useGenerationList"
import { getSettingsAccess } from "@/pages/recruiting/-permission/permission"
import { cn } from "@/utils/cn"

import { GenerationCard } from "./-components/GenerationCard"

export const Route = createFileRoute(
  "/recruiting/_admin/settings/generations/",
)({
  component: GenerationsPage,
})

// 사이드바가 없는 화면이라 브레드크럼을 직접 넘긴다. 시안: 설정 > 기수 설정
const BREADCRUMBS = [{ label: "설정" }, { label: "기수 설정" }]

const DESCRIPTION = {
  // Figma (중앙) 설정-기수 정보 1. Default
  edit: "현재 기수의 활동 종료일 50일 전부터 UMC의 새 기수를 생성할 수 있어요.",
  // Figma 설정-기수 설정 / 1. Default (참여기수 3개)
  read: "UMC의 기수별 정보를 확인할 수 있어요.",
}

function GenerationsPage() {
  const { viewer } = Route.useRouteContext()
  const navigate = useNavigate()
  const {
    data: generations,
    isPending,
    isError,
    challengerRoleId,
  } = useGenerationList()
  // SUPER_ADMIN, HQ_LEAD만 새 기수를 만든다 (permission.ts의 generations 표)
  const canCreate = getSettingsAccess(viewer, "generations") === "edit"
  // 새 기수를 만들 수 있는 시점은 서버가 판단한다. 읽기 권한이면 버튼이 없으므로 요청하지 않는다
  const { data: eligibility, isError: isEligibilityError } = useQuery(
    generationCreationEligibilityQuery(
      canCreate ? challengerRoleId : undefined,
    ),
  )

  return (
    <main
      className={cn(
        "flex flex-col gap-(--umc-spacing-gap-32)",
        // Figma 설정-기수 설정 Contents Area: 48 64 80 64
        "px-[64px] pt-(--umc-spacing-padding-48) pb-[80px]",
      )}
    >
      <RecruitingPageHeader
        actions={
          canCreate && (
            // 디자인 시스템 Button은 <button>으로만 렌더링되어 눌렀을 때 이동한다
            // Figma Button Size=Sm, Color=Brand, Fill, 왼쪽 Icon/Add (14)
            // 서버가 만들 수 있다고 알려 주기 전(로딩·오류 포함)과 생성 시점 전에는 비활성으로 둔다 (Figma 2656:148676)
            <Button
              // 재조회가 실패하면 이전 응답이 data에 남으므로 오류도 함께 본다
              disabled={isEligibilityError || eligibility?.canCreate !== true}
              leadingIcon={<AddIcon size={14} weight="fill" />}
              onClick={() =>
                void navigate({ to: "/recruiting/settings/generations/new" })
              }
              size="sm"
            >
              새 기수
            </Button>
          )
        }
        breadcrumbs={BREADCRUMBS}
        description={canCreate ? DESCRIPTION.edit : DESCRIPTION.read}
        title="기수 설정"
      />
      <GenerationList
        generations={generations}
        isError={isError}
        isPending={isPending}
      />
    </main>
  )
}

interface GenerationListProps {
  generations: Generation[] | undefined
  isPending: boolean
  isError: boolean
}

// 시안에 없는 로딩·오류·빈 목록 상태는 설명 문구와 같은 글자로 짧게 알린다
function GenerationList({
  generations,
  isPending,
  isError,
}: GenerationListProps) {
  const message = isPending
    ? "기수 목록을 불러오고 있어요."
    : isError
      ? "기수 목록을 불러오지 못했어요. 잠시 후 다시 시도해 주세요."
      : generations?.length === 0
        ? "아직 생성된 기수가 없어요."
        : undefined
  if (message || !generations) {
    return (
      <p
        className="px-(--umc-spacing-padding-12) text-body-3-regular text-neutral-medium-600"
        role={isError ? "alert" : "status"}
      >
        {message}
      </p>
    )
  }

  return (
    // Figma 카드 2열, 가로·세로 간격 16
    <ul className="grid grid-cols-2 gap-(--umc-spacing-gap-16)">
      {generations.map((generation) => (
        <li className="grid" key={generation.id}>
          <GenerationCard generation={generation} />
        </li>
      ))}
    </ul>
  )
}
