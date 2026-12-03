import { type ComponentPropsWithoutRef } from "react"

import { cn } from "@/utils/cn"

export function SectionCard({
  className,
  ...props
}: ComponentPropsWithoutRef<"section">) {
  return (
    <section
      className={cn(
        "rounded-xl bg-white px-5 pt-7 pb-8 shadow-[0_4px_8px_rgb(239_240_240/0.3)] lg:px-8",
        className,
      )}
      {...props}
    />
  )
}
