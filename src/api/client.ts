import { type AuthClient, isAuthEndpoint } from "@umc-product/auth-client"
import axios, {
  AxiosError,
  type AxiosInstance,
  type InternalAxiosRequestConfig,
  isAxiosError,
} from "axios"

import { getSsoClient } from "@/auth/sso-client"

const DEFAULT_TIMEOUT_MS = 15_000

type ApiAuth = Pick<
  AuthClient,
  "config" | "getAccessToken" | "recoverFromUnauthorized" | "renewAccessToken"
>

// 리크루팅 API는 모두 v2로 개발된다. baseURL을 /api/v2로 고정하고, 경로 표(endpoints.ts)에는
// /api/v2 뒤의 경로만 적는다. SSO 요청(/api/v1/auth/...)은 패키지가 따로 보내므로 영향이 없다
const API_PREFIX = "/api/v2"

// 로컬은 apiBaseUrl이 ""라 /api/v2가 되고, Vite 프록시(/api)가 dev 서버로 넘긴다
export function resolveApiBaseURL(apiBaseUrl: string): string {
  const origin = apiBaseUrl.replace(/\/+$/, "").replace(/\/api(\/v\d+)?$/, "")
  return `${origin}${API_PREFIX}`
}

export function createApiClient(getAuth: () => ApiAuth): AxiosInstance {
  // Content-Type 기본값은 두지 않는다. axios가 객체는 JSON으로 보내고,
  // JSON 기본값이 있으면 FormData까지 JSON으로 바꿔 파일 업로드가 깨진다
  const instance = axios.create({ timeout: DEFAULT_TIMEOUT_MS })

  instance.interceptors.request.use((config) => {
    // SSO 설정은 첫 요청 때 읽는다. import 때 읽으면 등록되지 않은 origin에서
    // 이 모듈을 불러오기만 해도 UnregisteredOriginError로 앱이 깨진다
    const auth = getAuth()
    config.baseURL ??= resolveApiBaseURL(auth.config.apiBaseUrl)
    if (config.skipAuth) {
      config.headers.delete("Authorization")
      return config
    }
    const token = auth.getAccessToken()
    if (token) config.headers.set("Authorization", `Bearer ${token}`)
    return config
  })

  instance.interceptors.response.use(
    (response) => {
      const body: unknown = response.data
      if (isFailureBody(body)) {
        throw new AxiosError(
          body.message ?? "요청에 실패했어요.",
          AxiosError.ERR_BAD_RESPONSE,
          response.config,
          response.request,
          response,
        )
      }
      return response
    },
    async (error: unknown) => {
      if (!isAxiosError(error) || error.response?.status !== 401) throw error
      const config = error.config
      if (!config || !shouldRecover(config)) throw error

      config._retry = true
      const auth = getAuth()
      // 새로고침 뒤에는 액세스 토큰이 메모리에 없어 첫 요청이 401이 된다.
      // optionalAuth 요청은 토큰 갱신만 시도하고 실패해도 로그인으로 보내지 않는다
      const token = config.optionalAuth
        ? await auth.renewAccessToken()
        : await auth.recoverFromUnauthorized()
      config.headers.set("Authorization", `Bearer ${token}`)
      return instance.request(config)
    },
  )

  return instance
}

function shouldRecover(config: InternalAxiosRequestConfig): boolean {
  if (config.skipAuth || config._retry) return false
  // 토큰 갱신·로그아웃 같은 인증 API의 401은 갱신으로 풀 수 없다
  return !isAuthEndpoint(`${config.baseURL ?? ""}${config.url ?? ""}`)
}

function isFailureBody(
  body: unknown,
): body is { success: false; message?: string } {
  return (
    body !== null &&
    typeof body === "object" &&
    (body as { success?: unknown }).success === false
  )
}

// 화면은 api를 직접 부르지 않고 화면 폴더 -api/의 API 함수를 거친다
export const api = createApiClient(getSsoClient)
