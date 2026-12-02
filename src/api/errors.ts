// 이 파일은 axios와 SSO 패키지를 import하지 않는다. App.tsx의 쿼리 재시도 조건이
// 이 파일을 쓰므로, import하면 랜딩 첫 화면 번들에 axios(약 14KB gzip)가 들어간다.
// 그래서 axios 오류(isAxiosError: true)와 패키지 ApiError(status 숫자)를 모양으로 구분한다

interface ServerErrorBody {
  code?: unknown
  message?: unknown
}

// 401·403은 다시 보내도 결과가 같다. 401은 API 클라이언트가 토큰 갱신까지 마친 뒤에 나온다
const NON_RETRYABLE_STATUSES = new Set([401, 403])

// HTTP 상태 코드. 응답을 받지 못한 오류(네트워크, 타임아웃)는 undefined
export function getErrorStatus(error: unknown): number | undefined {
  if (isAxiosLikeError(error)) return numberOrUndefined(error.response?.status)
  // 토큰 갱신에 실패하면 패키지의 ApiError(401)가 그대로 올라온다
  if (isPackageApiError(error)) return error.status
  return undefined
}

// 서버 응답 본문의 code (예: COMMON-403, RECRUITING-0323)
export function getServerErrorCode(error: unknown): string | undefined {
  if (isAxiosLikeError(error)) return nonEmpty(getErrorBody(error)?.code)
  if (isPackageApiError(error)) return nonEmpty(error.code)
  return undefined
}

// 서버 응답 본문의 message. 사용자에게 그대로 보여 줄 수 있는 문장이다
export function getServerErrorMessage(error: unknown): string | undefined {
  if (isAxiosLikeError(error)) return nonEmpty(getErrorBody(error)?.message)
  if (isPackageApiError(error)) return nonEmpty(error.message)
  return undefined
}

// TanStack Query 재시도 여부. 401·403은 다시 보내지 않는다
export function isRetryableError(error: unknown): boolean {
  const status = getErrorStatus(error)
  return status === undefined || !NON_RETRYABLE_STATUSES.has(status)
}

interface AxiosLikeError {
  isAxiosError: true
  response?: { status?: unknown; data?: unknown }
}

// axios의 isAxiosError와 같은 판별 (axios/lib/helpers/isAxiosError.js)
function isAxiosLikeError(error: unknown): error is AxiosLikeError {
  return (
    error !== null &&
    typeof error === "object" &&
    (error as { isAxiosError?: unknown }).isAxiosError === true
  )
}

// @umc-product/auth-client의 ApiError: Error + status 숫자 + code(선택)
function isPackageApiError(
  error: unknown,
): error is Error & { status: number; code?: unknown } {
  return (
    error instanceof Error &&
    typeof (error as { status?: unknown }).status === "number"
  )
}

function getErrorBody(error: AxiosLikeError): ServerErrorBody | undefined {
  const body = error.response?.data
  return body !== null && typeof body === "object"
    ? (body as ServerErrorBody)
    : undefined
}

function numberOrUndefined(value: unknown): number | undefined {
  return typeof value === "number" ? value : undefined
}

function nonEmpty(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() !== "" ? value : undefined
}
