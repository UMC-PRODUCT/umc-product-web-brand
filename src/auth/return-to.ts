// 로그인 뒤 돌아갈 경로가 없을 때 보내는 곳. 로그인하는 사람은 운영진뿐이므로(지원자는 로그인하지 않음)
// 운영진 첫 화면인 모집 관리로 보낸다. 역할이 없으면 진입 가드가 안내 화면을 보여 준다
export const DEFAULT_RETURN_TO = "/recruiting/manage"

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
