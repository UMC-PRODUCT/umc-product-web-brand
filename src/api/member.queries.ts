import { queryOptions } from "@tanstack/react-query"

import { memberApi } from "./member.api"

// 내 정보는 운영진 화면 진입 가드와 여러 화면이 함께 쓰므로 src/api에 둔다
export const memberKeys = {
  all: ["member"] as const,
  me: () => [...memberKeys.all, "me"] as const,
}

export const myInfoQuery = () =>
  queryOptions({ queryKey: memberKeys.me(), queryFn: memberApi.getMe })
