// 서버의 모든 API가 쓰는 응답 형식. HTTP 200이어도 success가 false면 실패다
export interface ApiResponse<T> {
  success: boolean
  code: string
  message: string
  result: T
}
