import { cn } from "@/utils/cn"

interface NoticeEmptyProps {
  message: string
  className?: string
}

// Figma 1766:278513 빈 공고 안내: 여백 상 160 / 하 140,
// 색 #9ca3a3(TealGray-400)은 코드 토큰 teal-grey-400(#adadad)과 값이 달라 코드 토큰을 따른다
export function NoticeEmpty({ message, className }: NoticeEmptyProps) {
  return (
    <p
      className={cn(
        "pt-[160px] pb-[140px] text-center text-body-3-medium text-teal-grey-400",
        className,
      )}
    >
      {message}
    </p>
  )
}
