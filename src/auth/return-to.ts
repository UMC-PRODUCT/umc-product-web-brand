// 로그인 뒤 돌아갈 경로가 없을 때 보내는 곳. 지원자도 로그인할 수 있지만 항상 redirect를 넘겨 보내므로
// 기본값은 운영진 첫 화면인 모집 관리로 유지한다. 역할이 없으면 진입 가드가 안내 화면을 보여 준다
export const DEFAULT_RETURN_TO = "/recruiting/manage"

const LOGIN_RETURN_TO_KEY = "umc.brand.loginReturnTo"

// 앱 안 경로만 받는다. 외부 주소(https://…)와 프로토콜 상대 주소(//…)는
// 로그인 뒤 다른 사이트로 보내는 데 쓰일 수 있어 버린다
export function parseReturnTo(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined
  if (!value.startsWith("/") || value.startsWith("//")) return undefined
  // 브라우저는 /\ 도 프로토콜 상대 주소로 해석한다
  if (value.startsWith("/\\")) return undefined
  // URL 파서는 탭과 줄바꿈을 지우므로 /\t/example.com 도 //example.com 이 된다
  if (/[\t\n\r]/.test(value)) return undefined
  return value
}

// 로그인 콜백이 실패해 다시 시도할 때 복귀 경로를 유지하려고 앱 전용 sessionStorage에 저장한다.
// @umc-product/auth-client는 코드 교환 시작 시 자체 저장 값을 비우며 패키지 내부 키는 읽지 않는다
export function rememberLoginReturnTo(path: string): void {
  const safe = parseReturnTo(path)
  try {
    if (safe) {
      window.sessionStorage.setItem(LOGIN_RETURN_TO_KEY, safe)
    } else {
      window.sessionStorage.removeItem(LOGIN_RETURN_TO_KEY)
    }
  } catch {
    // sessionStorage 접근이 막힌 환경에서는 저장을 건너뛴다
  }
}

// 저장된 복귀 경로를 한 번 꺼내고 바로 지운다. 안전하지 않거나 없으면 undefined
export function takeLoginReturnTo(): string | undefined {
  try {
    const value = window.sessionStorage.getItem(LOGIN_RETURN_TO_KEY)
    window.sessionStorage.removeItem(LOGIN_RETURN_TO_KEY)
    return parseReturnTo(value)
  } catch {
    return undefined
  }
}
