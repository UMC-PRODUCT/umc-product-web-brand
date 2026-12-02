import { useNavigate } from "@tanstack/react-router"
import { Button, ErrorPageContainer } from "@umc-product/react"
import { type ReactNode } from "react"

interface AuthBusyPageProps {
  label: string
}

// 인증 앱으로 이동하거나 토큰을 받는 동안 보여 준다. 시안이 없어 문구만 둔다
export function AuthBusyPage({ label }: AuthBusyPageProps) {
  return (
    <main className="flex min-h-dvh items-center justify-center px-6">
      <p className="text-body-1-regular" role="status">
        {label}
      </p>
    </main>
  )
}

interface AuthErrorPageProps {
  title: ReactNode
  body?: ReactNode
  // 없으면 다시 시도 버튼을 숨긴다 (등록되지 않은 주소처럼 다시 해도 같은 경우)
  onRetry?: () => void
}

export function AuthErrorPage({ title, body, onRetry }: AuthErrorPageProps) {
  const navigate = useNavigate()

  return (
    <main className="flex min-h-dvh items-center justify-center px-6">
      <ErrorPageContainer
        actions={
          <>
            <Button
              onClick={() => navigate({ to: "/" })}
              size="lg"
              variant={onRetry ? "weak" : undefined}
            >
              홈으로 이동
            </Button>
            {onRetry && (
              <Button onClick={onRetry} size="lg">
                다시 시도
              </Button>
            )}
          </>
        }
        body={body}
        title={title}
      />
    </main>
  )
}
