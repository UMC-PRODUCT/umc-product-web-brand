import { useSyncExternalStore } from "react"

// 서버에 기수 복구 API가 없고, 디자인 시스템 토스트에는 닫힐 때 부르는 콜백이 없다.
// 그래서 "되돌리기" 토스트가 떠 있는 동안 DELETE를 미뤄 두고, 시간이 지나면 보낸다.
// 되돌리기를 누르면 예약만 지워 요청 자체를 보내지 않는다

// 토스트 노출 시간과 같다 (@umc-product/react 토스트의 ACTION_DURATION 6000ms)
export const GENERATION_UNDO_DELETE_DELAY_MS = 6000

interface ScheduleGenerationDeleteOptions {
  gisuId: string
  // 실제 삭제 요청과 목록 갱신. 끝날 때까지 기수를 목록에서 숨긴다
  onCommit: () => Promise<void>
  onError?: (error: unknown) => void
  delayMs?: number
}

// 값이 바뀔 때마다 새 Set으로 바꿔 useSyncExternalStore 스냅샷이 바뀐 것을 알 수 있게 한다
let pendingIds: ReadonlySet<string> = new Set()
const timers = new Map<string, ReturnType<typeof setTimeout>>()
const listeners = new Set<() => void>()

function setPendingIds(next: ReadonlySet<string>) {
  pendingIds = next
  for (const listener of listeners) listener()
}

function addPending(gisuId: string) {
  setPendingIds(new Set([...pendingIds, gisuId]))
}

function removePending(gisuId: string) {
  if (!pendingIds.has(gisuId)) return
  const next = new Set(pendingIds)
  next.delete(gisuId)
  setPendingIds(next)
}

export function scheduleGenerationDelete({
  gisuId,
  onCommit,
  onError,
  delayMs = GENERATION_UNDO_DELETE_DELAY_MS,
}: ScheduleGenerationDeleteOptions): void {
  if (pendingIds.has(gisuId)) return
  addPending(gisuId)
  const timer = setTimeout(async () => {
    timers.delete(gisuId)
    try {
      // 목록 갱신까지 끝난 뒤에 숨김을 풀어야 지운 기수가 잠깐 다시 보이지 않는다
      await onCommit()
      removePending(gisuId)
    } catch (error) {
      removePending(gisuId)
      onError?.(error)
    }
  }, delayMs)
  timers.set(gisuId, timer)
}

// 아직 요청을 보내지 않았으면 예약을 지우고 true. 이미 보냈거나 예약이 없으면 false
export function cancelGenerationDelete(gisuId: string): boolean {
  const timer = timers.get(gisuId)
  if (timer === undefined) return false
  clearTimeout(timer)
  timers.delete(gisuId)
  removePending(gisuId)
  return true
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function getSnapshot() {
  return pendingIds
}

// 삭제를 기다리는 기수 ID. 기수 목록이 이 기수들을 숨긴다
export function usePendingDeletedGenerationIds(): ReadonlySet<string> {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
}

// 테스트용: 예약을 모두 지우고 처음 상태로 돌린다
export function resetGenerationDeleteQueue(): void {
  for (const timer of timers.values()) clearTimeout(timer)
  timers.clear()
  setPendingIds(new Set())
}
