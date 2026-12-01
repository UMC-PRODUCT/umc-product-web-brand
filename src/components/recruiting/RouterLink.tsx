import { Link } from "@tanstack/react-router"
import { type LinkComponentProps } from "@umc-product/react"

// 앱 안 경로에만 쓴다. 외부 링크는 <a>를 쓴다
export function RouterLink({ href, ...props }: LinkComponentProps) {
  return <Link to={href} {...props} />
}
