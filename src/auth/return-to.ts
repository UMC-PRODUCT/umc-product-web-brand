// 로그인 뒤 돌아갈 경로가 없을 때 보내는 곳. 로그인이 필요한 화면은 리크루팅 운영진 화면이다
export const DEFAULT_RETURN_TO = "/recruiting"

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
