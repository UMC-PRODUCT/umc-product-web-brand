import { ApiError } from "@umc-product/auth-client"
import { Button, TextFieldBox } from "@umc-product/react"
import { type FormEvent, useState } from "react"

interface DevLoginFormProps {
  onSubmit: (credentials: { email: string; password: string }) => Promise<void>
}

// 로컬 direct 모드 전용 로그인 폼. 운영에서는 인증 앱의 로그인 화면을 쓴다.
// 패키지의 DevLoginForm은 스타일과 라벨이 없어 빈 화면처럼 보여 직접 만든다
export function DevLoginForm({ onSubmit }: DevLoginFormProps) {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitting(true)
    setErrorMessage(null)
    try {
      // 성공하면 패키지가 authorize로 페이지를 옮긴다
      await onSubmit({ email, password })
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError && error.message
          ? error.message
          : "로그인하지 못했어요. 이메일과 비밀번호를 확인해 주세요",
      )
      setSubmitting(false)
    }
  }

  return (
    <form
      className="flex w-full max-w-[400px] flex-col gap-(--umc-spacing-gap-24)"
      onSubmit={(event) => void handleSubmit(event)}
    >
      <div className="flex flex-col gap-(--umc-spacing-gap-8)">
        <h1 className="text-title-2-semibold">개발용 로그인</h1>
        <p className="text-body-1-regular">
          로컬(direct 모드)에서만 보이는 화면이에요. dev 서버 계정으로
          로그인해요
        </p>
      </div>
      <div className="flex flex-col gap-(--umc-spacing-gap-16)">
        <TextFieldBox
          autoComplete="email"
          label="이메일"
          name="email"
          onChange={(event) => setEmail(event.target.value)}
          required
          type="email"
          value={email}
        />
        <TextFieldBox
          autoComplete="current-password"
          errorMessage={errorMessage ?? undefined}
          invalid={errorMessage !== null}
          label="비밀번호"
          name="password"
          onChange={(event) => setPassword(event.target.value)}
          required
          type="password"
          value={password}
        />
      </div>
      <Button disabled={submitting} size="lg" type="submit">
        {submitting ? "로그인하는 중" : "로그인"}
      </Button>
    </form>
  )
}
