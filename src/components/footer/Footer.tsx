import { Link } from "@tanstack/react-router"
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

const SITE_PATHS = ["/", "/about/umc-product", "/about/central-office"] as const

type SitePath = (typeof SITE_PATHS)[number]

interface SiteLocation {
  path: SitePath
  hash?: string
}

function isSitePath(pathname: string): pathname is SitePath {
  return SITE_PATHS.some((sitePath) => sitePath === pathname)
}

function toSiteLocation(href: string): SiteLocation | null {
  if (!href.startsWith(SITE_ORIGIN)) return null
  const { pathname, hash } = new URL(href)
  if (!isSitePath(pathname)) return null
  return { path: pathname, hash: hash.slice(1) || undefined }
}

function isExternalHref(href: string) {
  return /^https?:\/\//.test(href)
}

function FooterLink({ href, children, ...rest }: LinkComponentProps) {
  const siteLocation = toSiteLocation(href)

  if (siteLocation) {
    return (
      <Link hash={siteLocation.hash} to={siteLocation.path} {...rest}>
        {children}
      </Link>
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
