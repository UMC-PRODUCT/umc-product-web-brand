// 포트폴리오 문항에 적은 글자를 링크로 읽는다.
// 링크로 읽히면 제출할 주소(scheme이 있는 http/https URL)를, 아니면 null을 돌려준다.
// - http, https 주소를 받는다. 주소 부분(host)에 점이 있어야 한다
// - scheme 없이 "domain.tld/path"로 적어도 받고 앞에 https://를 붙인다
// - 공백이 들어 있거나, 다른 scheme(javascript:, data:, ftp:, mailto:)이거나, 이메일·숫자·파일 이름은 받지 않는다

// 도메인 끝 글자로는 쓰이지 않는 파일 확장자. "resume.pdf"를 도메인으로 읽지 않게 한다
const FILE_EXTENSIONS = new Set([
  "pdf",
  "doc",
  "docx",
  "hwp",
  "hwpx",
  "ppt",
  "pptx",
  "key",
  "xls",
  "xlsx",
  "txt",
  "zip",
  "png",
  "jpg",
  "jpeg",
  "gif",
])

// "example.com:8080/x"처럼 scheme 모양이지만 포트인 경우를 가려내려고 뒤가 숫자 포트인지 본다
const SCHEME_PATTERN = /^([a-z][a-z0-9+.-]*):/i
const PORT_AFTER_COLON_PATTERN = /^\d+(?:[/?#]|$)/
// 끝 글자(tld)는 글자로만 이루어져야 해서 숫자 주소(192.168.0.1)와 "1.5"는 걸러진다.
// scheme 없이 적을 때는 두 글자 이상이어야 한다 ("i.e" 같은 글자를 링크로 읽지 않으려고)
const EXPLICIT_TLD_PATTERN = /^(?:\p{L}+|xn--[a-z0-9-]+)$/iu
const SCHEMELESS_TLD_PATTERN = /^(?:\p{L}{2,}|xn--[a-z0-9-]+)$/iu

function isValidHost(host: string, hasScheme: boolean): boolean {
  const labels = host.split(".")
  if (labels.length < 2 || labels.some((label) => label === "")) return false
  const tld = labels[labels.length - 1] ?? ""
  // https://까지 적은 주소는 파일 이름일 수 없다. .zip처럼 실제로 있는 최상위 도메인을 막지 않는다
  if (hasScheme) return EXPLICIT_TLD_PATTERN.test(tld)
  return (
    SCHEMELESS_TLD_PATTERN.test(tld) && !FILE_EXTENSIONS.has(tld.toLowerCase())
  )
}

export function normalizePortfolioLink(text: string): string | null {
  const trimmed = text.trim()
  if (trimmed === "" || /\s/u.test(trimmed)) return null

  let withScheme = trimmed
  let hasScheme = true
  const scheme = SCHEME_PATTERN.exec(trimmed)
  const afterColon = scheme ? trimmed.slice(scheme[0].length) : ""
  if (scheme && !PORT_AFTER_COLON_PATTERN.test(afterColon)) {
    const name = (scheme[1] ?? "").toLowerCase()
    if ((name !== "http" && name !== "https") || !afterColon.startsWith("//")) {
      return null
    }
  } else {
    withScheme = `https://${trimmed}`
    hasScheme = false
  }

  // 주소 부분: scheme 뒤 "//"부터 첫 /, ?, # 앞까지. 계정 정보(@)와 포트는 받지 않거나 떼어 낸다
  const authority = /^[a-z]+:\/\/([^/?#]*)/i.exec(withScheme)?.[1]
  if (authority === undefined || authority.includes("@")) return null
  const host = authority.replace(/:\d*$/, "")
  if (!isValidHost(host, hasScheme)) return null

  try {
    new URL(withScheme)
  } catch {
    return null
  }
  return withScheme
}
