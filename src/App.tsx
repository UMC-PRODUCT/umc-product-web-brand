import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { createRouter, RouterProvider } from "@tanstack/react-router"
import { ToastProvider } from "@umc-product/react"

import { isRetryableError } from "@/api/errors"

import { routeTree } from "./routeTree.gen"

const DEFAULT_STALE_TIME_MS = 30 * 1000
const MAX_QUERY_RETRIES = 1

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: DEFAULT_STALE_TIME_MS,
      // 401·403은 다시 보내도 같으므로 재시도하지 않는다. 401은 API 클라이언트가 이미 토큰을 갱신해 봤다
      retry: (failureCount, error) =>
        failureCount < MAX_QUERY_RETRIES && isRetryableError(error),
      refetchOnMount: true,
    },
  },
})

const router = createRouter({
  routeTree,
  context: { queryClient },
  defaultPreload: "intent",
  // 중첩 레이아웃 안의 없는 경로에서도 루트의 NotFoundPage를 보여 준다
  notFoundMode: "root",
  scrollRestorationBehavior: "instant",
  trailingSlash: "never",
})

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router
  }
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <RouterProvider router={router} />
      </ToastProvider>
    </QueryClientProvider>
  )
}
