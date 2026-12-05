import { Link } from "@tanstack/react-router"
import { type LinkComponentProps } from "@umc-product/react"

// 앱 안 경로에만 쓴다. 외부 링크는 <a>를 쓴다.
// 현재 위치(aria-current)는 디자인 시스템 컴포넌트가 정한다. Link는 기본으로 상위 경로 링크에도
// aria-current="page"를 덮어써서, 정확히 같은 경로일 때만 활성으로 보게 한다
// (예: 지부 관리 화면에서 기수 관리 메뉴까지 현재 메뉴가 되던 문제)
export function RouterLink({ href, ...props }: LinkComponentProps) {
  return <Link activeOptions={{ exact: true }} to={href} {...props} />
}
