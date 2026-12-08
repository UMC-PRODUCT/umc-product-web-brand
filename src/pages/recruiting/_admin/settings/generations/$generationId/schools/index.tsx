import { useQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"

import { type SchoolSummary } from "@/api/school.types"
import { RecruitingPageHeader } from "@/components/recruiting/RecruitingPageHeader"
import { useGenerationNumber } from "@/components/recruiting/useGenerationNumber"
import { cn } from "@/utils/cn"

import { schoolsQuery } from "./-api/schools.queries"
import { SchoolListSection } from "./-components/SchoolListSection"
import { parseSchoolSearch, type SchoolSearch } from "./-components/schoolList"

export const Route = createFileRoute(
  "/recruiting/_admin/settings/generations/$generationId/schools/",
)({
  validateSearch: parseSchoolSearch,
  component: SchoolsPage,
})

function SchoolsPage() {
  const { viewer } = Route.useRouteContext()
  const { generationId } = Route.useParams()
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  const generation = useGenerationNumber(generationId)
  const {
    data: schools = [],
    isPending,
    isError,
  } = useQuery(schoolsQuery(generationId))

  const changeSearch = (next: SchoolSearch) =>
    navigate({ search: next, replace: true, resetScroll: false })

  const handleCreateSchool = () => {
    void navigate({
      to: "/recruiting/settings/generations/$generationId/schools/new",
      params: { generationId },
    })
  }

  const handleEditSchool = (school: SchoolSummary) => {
    void navigate({
      to: "/recruiting/settings/generations/$generationId/schools/$schoolId",
      params: { generationId, schoolId: school.schoolId },
    })
  }

  return (
    <div
      className={cn(
        "flex flex-col gap-(--umc-spacing-gap-32)",
        // Figma 설정 - 학교 관리 Contents Area: 48 60 80 32
        "pt-(--umc-spacing-padding-48) pr-[60px] pb-[80px] pl-(--umc-spacing-padding-32)",
      )}
    >
      <RecruitingPageHeader
        description={`UMC ${generation ? `${generation}기 ` : ""}소속의 학교 정보를 관리해요.`}
        title="학교 관리"
      />
      <SchoolListSection
        isError={isError}
        isPending={isPending}
        onCreateSchool={handleCreateSchool}
        onEditSchool={handleEditSchool}
        onSearchChange={changeSearch}
        schools={schools}
        search={search}
        viewer={viewer}
      />
    </div>
  )
}
