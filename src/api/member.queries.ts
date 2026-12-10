import { queryOptions } from "@tanstack/react-query"

import { memberApi } from "./member.api"

// 내 정보는 운영진 화면 진입 가드와 여러 화면이 함께 쓰므로 src/api에 둔다
export const memberKeys = {
  all: ["member"] as const,
  me: () => [...memberKeys.all, "me"] as const,
  optionalMe: () => [...memberKeys.all, "optional-me"] as const,
}

export const myInfoQuery = () =>
  queryOptions({ queryKey: memberKeys.me(), queryFn: memberApi.getMe })

// 로그인하지 않아도 되는 화면에서 쓰는 내 정보 쿼리.
// 운영진 가드의 myInfoQuery가 null 캐시를 받지 않도록 키를 분리한다
export const optionalMyInfoQuery = () =>
  queryOptions({
    queryKey: memberKeys.optionalMe(),
    queryFn: memberApi.getMeIfSignedIn,
  })
