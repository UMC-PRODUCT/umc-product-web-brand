import {
  Footer as DesignSystemFooter,
  type FooterMode,
  type FooterVariant,
  type LinkComponentProps,
  LinkProvider,
} from "@umc-product/react"

import { type HeaderTone } from "@/components/layout/Section"

const SITE_ORIGIN = "https://university.neordinary.com"

const FOOTER_MODE_BY_TONE: Record<HeaderTone, FooterMode> = {
  dark: "dark",
  light: "light",
}

function toSiteRelativeHref(href: string) {
  if (!href.startsWith(SITE_ORIGIN)) return null
  return href.slice(SITE_ORIGIN.length) || "/"
}

function isExternalHref(href: string) {
  return /^https?:\/\//.test(href)
}

function FooterLink({ href, children, ...rest }: LinkComponentProps) {
  const siteRelativeHref = toSiteRelativeHref(href)

  if (siteRelativeHref) {
    return (
      <a href={siteRelativeHref} {...rest}>
        {children}
      </a>
    )
  }

  if (isExternalHref(href)) {
    return (
      <a href={href} rel="noopener noreferrer" target="_blank" {...rest}>
        {children}
        <span className="sr-only"> (새 창)</span>
      </a>
    )
  }

  return (
    <a href={href} {...rest}>
      {children}
    </a>
  )
}

interface FooterProps {
  tone?: HeaderTone
  variant?: FooterVariant
  className?: string
}

export function Footer({
  tone = "dark",
  variant = "default",
  className,
}: FooterProps) {
  return (
    <LinkProvider component={FooterLink}>
      <DesignSystemFooter
        className={className}
        data-header-tone={tone}
        mode={FOOTER_MODE_BY_TONE[tone]}
        variant={variant}
      />
    </LinkProvider>
  )
}
