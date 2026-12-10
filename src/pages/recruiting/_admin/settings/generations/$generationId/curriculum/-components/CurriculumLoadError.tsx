import { Button } from "@umc-product/react"

import { getServerErrorMessage } from "@/api/errors"

export const CURRICULUM_LOAD_FAILED_MESSAGE = "커리큘럼을 불러오지 못했어요."

interface CurriculumLoadErrorProps {
  error: unknown
  isRetrying: boolean
  onRetry: () => void
}

export function CurriculumLoadError({
  error,
  isRetrying,
  onRetry,
}: CurriculumLoadErrorProps) {
  return (
    <div className="flex min-h-[402px] flex-col items-center justify-center gap-4 text-center">
      <p className="text-body-3-medium text-teal-grey-400" role="alert">
        {getServerErrorMessage(error) ?? CURRICULUM_LOAD_FAILED_MESSAGE}
      </p>
      <Button color="white" isLoading={isRetrying} onClick={onRetry} size="xs">
        다시 시도
      </Button>
    </div>
  )
}
