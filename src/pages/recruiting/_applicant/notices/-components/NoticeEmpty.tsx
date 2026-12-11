interface NoticeEmptyProps {
  message: string
}

// Figma 1766:278513 빈 공고 안내: 여백 상 160 / 하 140,
// 색 #9ca3a3(TealGray-400)은 코드 토큰 teal-grey-400(#adadad)과 값이 달라 코드 토큰을 따른다
export function NoticeEmpty({ message }: NoticeEmptyProps) {
  return (
    <p className="pt-[160px] pb-[140px] text-center text-body-2-medium text-teal-grey-400">
      {message}
    </p>
  )
}
