function padTwoDigits(value: number) {
  return String(value).padStart(2, "0")
}

export function formatUpdatedAt(date: Date) {
  const year = String(date.getFullYear()).slice(-2)
  const month = padTwoDigits(date.getMonth() + 1)
  const day = padTwoDigits(date.getDate())
  const hours = padTwoDigits(date.getHours())
  const minutes = padTwoDigits(date.getMinutes())
  return `${year}-${month}-${day} ${hours}:${minutes}`
}

export function UpdatedAtLabel({ updatedAt }: { updatedAt: Date }) {
  return (
    <p className="shrink-0 text-caption-2-medium text-teal-grey-400">
      <time dateTime={updatedAt.toISOString()}>
        {formatUpdatedAt(updatedAt)}
      </time>{" "}
      기준
    </p>
  )
}
