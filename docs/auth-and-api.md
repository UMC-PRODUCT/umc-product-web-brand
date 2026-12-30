# 로그인과 API 연동 가이드

리크루팅 화면이 UMC 계정으로 로그인하고 서버 API를 호출하는 방법을 정리합니다. 로그인은 공통 SSO 클라이언트 `@umc-product/auth-client`가 맡고, 서비스 API는 이 레포의 axios 클라이언트가 맡습니다.

| 항목 | 내용 |
| --- | --- |
| 독자 | 리크루팅 화면에서 API를 연결하는 FE 개발자, PR 리뷰어 |
| 관련 이슈 | #214 (SSO 로그인), #216 (API 클라이언트) |
| 기준일 | 2026-12-02. 로그인(4·5장)은 #214, 운영진 화면 진입 가드(5장)와 API 클라이언트(6~8장)는 #216에서 구현했습니다 |

## 목차

1. [한눈에 보기](#1-한눈에-보기)
2. [인증과 인가의 경계](#2-인증과-인가의-경계)
3. [파일 구조](#3-파일-구조)
4. [SSO 클라이언트 설정](#4-sso-클라이언트-설정)
5. [로그인 흐름](#5-로그인-흐름)
6. [API 클라이언트](#6-api-클라이언트)
7. [서버 응답과 오류](#7-서버-응답과-오류)
8. [화면에서 API 추가하기](#8-화면에서-api-추가하기)
9. [로컬 개발 환경](#9-로컬-개발-환경)
10. [배포](#10-배포)
11. [확인이 필요한 것](#11-확인이-필요한-것)
12. [참고 자료](#12-참고-자료)

## 1. 한눈에 보기

| 하고 싶은 일 | 쓰는 것 |
| --- | --- |
| 로그인 시작, 콜백 처리, 토큰 갱신, 로그아웃 | `getSsoClient()` (`@umc-product/auth-client`) |
| 서버 API 호출 | `api` (`src/api/client.ts`, axios) |
| 화면에서 서버 데이터 읽기 | TanStack Query의 `useQuery(xxxQuery())` |
| 오류 메시지와 원인 구분 | `src/api/errors.ts`의 함수 |
| 이 사용자가 이 화면에 들어와도 되는지 | 운영진 화면 진입 가드(`src/pages/recruiting/_admin/route.tsx`)와 권한 함수(`src/pages/recruiting/-permission/`) |

- 로그인 화면은 **인증 앱**(`auth.university.neordinary.com`)에 있습니다. 이 레포는 로그인 폼을 만들지 않습니다.
- 서버 API는 `Authorization: Bearer <accessToken>` 헤더로만 인증합니다. 쿠키로 인증하지 않습니다.
- API 주소는 환경 변수가 아니라 **현재 접속한 origin**으로 정해집니다.

## 2. 인증과 인가의 경계

| 구분 | 질문 | 담당 |
| --- | --- | --- |
| 인증 (Authentication) | UMC 계정으로 로그인했는가? 토큰이 유효한가? | `@umc-product/auth-client` |
| 인가 (Authorization) | 이 사람이 이 화면에 들어오거나 이 버튼을 눌러도 되는가? | 이 레포의 화면 코드 |

패키지는 로그인, PKCE, 콜백 교환, 토큰 저장·갱신, 로그아웃만 합니다. "운영진만 들어올 수 있다"는 운영진 화면 진입 가드에서, "본인 학교만 편집할 수 있다" 같은 규칙은 화면 작업에서 권한 함수(`src/pages/recruiting/-permission/`, #212)와 서버 응답으로 처리합니다.

**로그인하지 않아도 되는 화면에서는 SSO 클라이언트를 부르지 않습니다.** 랜딩(`/`), 프로젝트, 소개 페이지는 지금처럼 로그인 없이 동작해야 합니다.

## 3. 파일 구조

```text
src/
├── auth/
│   ├── sso-client.ts          # origin 표, clientId 표, getSsoClient() 싱글톤
│   └── return-to.ts           # 로그인 뒤 돌아갈 경로 검사, 기본값 /recruiting/manage
├── api/
│   ├── client.ts              # axios 인스턴스. baseURL /api/v2, Bearer, 401 복구
│   ├── axios.d.ts             # 요청 옵션 skipAuth, _retry 타입
│   ├── response.ts            # ApiResponse<T>
│   ├── errors.ts              # 오류에서 HTTP 상태, 서버 코드, 메시지 꺼내기. 쿼리 재시도 조건
│   ├── endpoints.ts           # 서버 API 경로 표 (/api/v2 뒤의 경로)
│   ├── <도메인>.api.ts         # 도메인별 API 객체. 예: member.api.ts의 memberApi.getMe()
│   ├── member.types.ts        # 내 정보 응답 타입 (런타임 코드 없음)
│   └── member.queries.ts      # 여러 화면이 함께 쓰는 내 정보 쿼리 (myInfoQuery)
├── components/auth/
│   ├── AuthStatusPage.tsx     # 로그인 중 문구와 로그인 오류 화면
│   └── DevLoginForm.tsx       # 로컬 direct 모드 전용 로그인 폼
├── pages/
│   ├── login.tsx              # /login: startLogin 호출
│   ├── auth/callback.tsx      # /auth/callback: handleCallback 호출
│   └── recruiting/
│       ├── -permission/       # 권한 함수(#212), 내 정보 → Viewer 변환(viewer.ts)
│       ├── _admin/route.tsx   # 운영진 화면 진입 가드 (beforeLoad)
│       ├── _admin/-guard/     # 가드 판단 함수
│       └── **/-api/           # 화면별 쿼리 키, queryOptions
└── vite-env.d.ts              # 로컬 전용 VITE_ 변수 타입
```

- `src/auth`와 `src/api`는 여러 화면이 함께 쓰는 기반입니다. **서버를 부르는 API 함수와 경로는 모두 `src/api`에 둡니다.** 화면 폴더의 `-api/`에는 그 화면의 쿼리 키와 queryOptions만 둡니다. `-`로 시작하는 폴더라 라우트로 잡히지 않습니다.
- `/auth/callback` 경로는 서버에 등록된 redirect URI와 같아야 하므로 바꾸지 않습니다.

## 4. SSO 클라이언트 설정

### origin 표와 clientId

`resolveAuthConfig`는 현재 origin으로 stage를 찾고, 패키지에 들어 있는 stage별 주소(`SSO_STAGES`)와 이 앱의 `clientId`를 합쳐 설정을 만듭니다.

| origin | stage | clientId | API | 인증 앱 |
| --- | --- | --- | --- | --- |
| `http://localhost:5173` | `local` | `local` | `""` (Vite 프록시 `/api`) | `http://localhost:5174` 또는 `VITE_AUTH_APP_URL` |
| `https://dev.university.neordinary.com` | `dev` | `website` | `https://api-dev.university.neordinary.com` | `https://dev.auth.university.neordinary.com` |
| `https://university.neordinary.com` | `prod` | `website` | `https://api.university.neordinary.com` | `https://auth.university.neordinary.com` |

- clientId와 redirect URI는 서버의 `app.sso.clients` 설정과 같아야 합니다. `website`는 `https://(dev.)university.neordinary.com/auth/callback`, `local`은 `http://localhost:5173/auth/callback`이 등록되어 있습니다.
- 표에 없는 origin에서는 `UnregisteredOriginError`가 납니다. `pnpm preview`(4173 포트)와 Amplify 기본 도메인(`*.amplifyapp.com`)도 표에 없으므로 **그 환경에서는 로그인할 수 없습니다.**
- API·인증 앱 주소는 패키지가 관리합니다. 이 레포에 다시 적지 않습니다.

### 싱글톤

```ts
// src/auth/sso-client.ts
let client: AuthClient | null = null

export function getSsoClient() {
  if (!client) {
    client = createAuthClient(
      resolveSsoEnv(window.location.origin, readSsoRuntimeEnv()),
      { onUnauthenticated: "login" },
    )
  }
  return client
}
```

- 모듈을 불러올 때가 아니라 **처음 호출할 때** 만듭니다. 표에 없는 origin에서 import만으로 앱 전체가 깨지지 않게 하기 위해서입니다.
- `onUnauthenticated: "login"`은 401이 나고 토큰 갱신도 실패하면 다시 로그인으로 보냅니다.

## 5. 로그인 흐름

```mermaid
sequenceDiagram
    autonumber
    participant User as 사용자
    participant Brand as brand 앱
    participant AuthApp as 인증 앱
    participant API as UMC 서버

    User->>Brand: 운영진 화면 접속
    Brand->>Brand: 진입 가드: 토큰 없음 → /login?redirect=원래 경로
    Brand->>AuthApp: startLogin(returnTo). PKCE 값 저장 후 이동
    AuthApp->>User: 로그인 (이메일, 카카오, 구글, 애플)
    AuthApp->>Brand: /auth/callback?code=...&state=...
    Brand->>API: handleCallback(). code를 토큰으로 교환
    API-->>Brand: accessToken, refreshToken
    Brand->>Brand: returnTo로 이동 (history replace)
    Brand->>API: Authorization: Bearer accessToken
```

- 서버의 SSO 세션(쿠키)이 살아 있으면 `/login`이 폼 없이 바로 로그인을 이어 가고, 원래 경로로 돌아옵니다.

### 운영진 화면 진입 가드

`/recruiting/_admin` 아래 모든 화면(모집 인원 관리, 기수·학교·지부·커리큘럼 설정)은 `src/pages/recruiting/_admin/route.tsx`의 `beforeLoad`를 거칩니다.

| 순서 | 확인 | 결과 |
| --- | --- | --- |
| 1 | 저장된 토큰이 있는지 (`hasStoredSsoToken()`) | 없으면 `/login?redirect=<현재 경로>`로 이동 |
| 2 | 내 정보 조회 (`queryClient.fetchQuery(myInfoQuery())`). 30초 안에는 캐시를 쓰고, 지나면 다시 받은 뒤 판단. 토큰이 만료됐으면 API 클라이언트가 갱신 | 갱신이 실패하면 패키지가 로그인으로 이동("로그인 화면으로 이동하고 있어요"). 갱신 뒤에도 401이면 "로그인 정보를 확인하지 못했어요"와 다시 시도 버튼 |
| 3 | 내 정보를 `Viewer`로 바꿔 리크루팅 역할이 하나라도 있는지 (`toViewer`, `isRecruitingAdmin`) | 없으면 "리크루팅 운영진만 볼 수 있어요" 화면. 하위 화면은 그리지 않음 |
| 4 | 통과 | `context.viewer`로 하위 화면에 전달 |

- 하위 화면은 `Route.useRouteContext()`의 `viewer`를 권한 함수(`getSettingsAccess`, `canViewPage` 등)에 넘겨 화면·버튼별 권한을 판단합니다. 가드는 "운영진인지"만 봅니다.
- `ensureQueryData`를 쓰지 않습니다. 캐시가 있으면 만료 여부와 관계없이 돌려줘, 탭을 연 채로 역할이 바뀌면 새로고침 전까지 반영되지 않습니다.
- 오류 화면은 `-guard/admin-access-error.ts`의 `getAdminAccessErrorKind()`로 나눕니다. 패키지 `ApiError`(401)는 로그인 이동이 이미 시작된 경우에만 나오므로 "이동하고 있어요"를 보여 주고, axios 401은 페이지가 이동하지 않으므로 다시 시도할 수 있게 합니다.
- 내 정보 요청이 서버 오류나 네트워크 오류로 실패하면 "운영진 권한을 확인하지 못했어요" 화면과 다시 시도 버튼을 보여 줍니다. 등록되지 않은 주소(`pnpm preview`, Amplify 기본 도메인 등)에서는 "이 주소에서는 로그인할 수 없어요"가 나옵니다.
- **지원자는 로그인하지 않습니다.** 지원자 화면(`/recruiting`, `_applicant`)과 랜딩은 가드를 거치지 않고, SSO 클라이언트를 부르지 않습니다. 로그인은 운영진만 합니다.
- 운영진의 첫 화면은 모집 관리(`/recruiting/manage` → 모집 인원 계산)입니다. 모든 운영진 역할이 모집 인원 계산을 볼 수 있습니다(범위는 역할마다 다름).
- **`beforeLoad`는 라우트 코드 분할에 포함되지 않습니다.** 여기서 SSO 패키지나 axios를 쓰는 모듈을 바로 import하면 랜딩 첫 번들이 약 19KB(gzip) 커집니다. 그래서 `-guard/load-admin-access.ts`를 `import()`로 불러옵니다.
- 같은 이유로 권한 함수와 가드는 응답 타입을 `src/api/member.types.ts`에서 가져옵니다. 이 프로젝트는 `verbatimModuleSyntax`를 켜 두어 `import { type X } from "..."`도 빈 import로 남기 때문에, API 함수 파일(`member.api.ts`)에서 타입만 가져와도 axios가 딸려 옵니다.

### `/login`

- 검색 파라미터 `redirect`를 `returnTo`로 씁니다. `/`로 시작하고 `//`·`/\`로 시작하지 않으며 탭·줄바꿈이 없는 앱 안 경로만 받습니다. 없으면 운영진 첫 화면인 `/recruiting/manage`로 보냅니다.
- `loginMode`가 `auth-app`이면 들어오자마자 `startLogin(returnTo)`를 부릅니다. dev와 운영은 항상 이 방식입니다.
- `direct`(로컬 기본값)이면 SSO 세션이 있을 때 바로 `startLogin`을, 없을 때 개발 로그인 폼(`src/components/auth/DevLoginForm.tsx`)을 보여 주고 `devLogin(email, password, returnTo)`를 부릅니다. 패키지에도 `DevLoginForm`이 있지만 스타일과 라벨이 없어 빈 화면처럼 보여서, 디자인 시스템의 `TextFieldBox`와 `Button`으로 다시 만들었습니다. 이 폼은 `import.meta.env.DEV`일 때만 불러와 운영 번들에 넣지 않습니다.

### `/auth/callback`

```ts
const result = await getSsoClient().handleCallback(window.location.href)
if (result.status === "success") {
  router.history.replace(result.returnTo)
}
```

- `status`가 `restarting`이면 패키지가 로그인을 다시 시작하는 중이므로 오류 화면을 띄우지 않습니다.
- 교환에 실패하면 "로그인에 실패했습니다" 안내와 다시 시도 버튼을 보여 줍니다.
- React Strict Mode에서 두 번 불려도 패키지가 같은 code를 한 번만 교환합니다.

### 로그아웃

| 하고 싶은 일 | 호출 |
| --- | --- |
| 이 앱의 토큰만 지우기 | `logout()` |
| 인증 앱의 SSO 세션까지 끊기 (다른 계정으로 로그인) | `logout({ global: true, returnTo })` |

- **운영진 헤더의 프로필 메뉴 > 로그아웃**(`src/components/recruiting/AdminHeader.tsx`): `logout({ global: true })`로 토큰과 SSO 세션을 모두 끊고 `/login`으로 보냅니다.
- **임시 `/logout` 라우트**(`src/pages/logout.tsx`): 같은 동작을 주소로 합니다. 리크루팅 역할이 없는 계정은 진입 가드의 안내 화면에 막혀 헤더를 볼 수 없으므로, 안내 화면에 로그아웃 수단이 생길 때까지 남겨 둡니다.
- SSO 세션(쿠키)이 남아 있으면 `/login`이 폼 없이 바로 다시 로그인합니다. 로그인 폼을 다시 보거나 다른 계정으로 바꿀 때는 `/logout`을 먼저 엽니다.

### 토큰 저장

토큰은 패키지가 저장합니다. 이 레포에서 토큰을 직접 저장하거나 읽지 않고, `getSsoClient()`의 함수로만 다룹니다.

| 값 | 저장 위치 | 새로고침하면 |
| --- | --- | --- |
| 액세스 토큰 | **메모리** (`getSsoClient()` 안의 변수). `getAccessToken()`으로 읽음 | 사라짐 |
| 리프레시 토큰 | `localStorage`의 `umc.sso.refreshToken` | 남음 |
| PKCE 값, state, 돌아갈 경로 | `sessionStorage`의 `umc.sso.*` | 로그인이 끝나면 지워짐 |

- 액세스 토큰을 저장소에 두지 않는 것은 페이지에 들어온 스크립트가 쉽게 꺼내 가지 못하게 하기 위해서입니다.
- 새로고침한 뒤 첫 API 요청은 토큰 없이 나가 401을 받고, 클라이언트가 리프레시 토큰으로 새 액세스 토큰을 받아 다시 보냅니다([API 클라이언트](#6-api-클라이언트)).
- 그래서 **로그인을 시도할지는 두 토큰이 모두 없는지로 판단합니다.** `getAccessToken()`만 보면 새로고침할 때마다 로그아웃된 것으로 보입니다.
- 이 값은 토큰이 저장되어 있는지만 알려 줍니다. 서버가 리프레시 토큰을 폐기했거나 만료됐어도 `true`일 수 있습니다. 실제로 로그인된 상태인지는 인증이 필요한 API(예: `/api/v2/member/me`) 요청이 성공하는지로 확인합니다(필요하면 토큰 갱신을 거칩니다). 인증 없이도 성공하는 공개 API로는 판단할 수 없습니다. 갱신까지 실패하면 `onUnauthenticated: "login"`이 다시 로그인으로 보냅니다.

```ts
// src/auth/sso-client.ts. 저장된 토큰이 있는지만 본다. 유효한지는 인증 필수 API 응답으로 확인한다
export function hasStoredSsoToken(): boolean {
  const sso = getSsoClient()
  return sso.getAccessToken() !== null || sso.getRefreshToken() !== null
}
```

### 로그인 확인하기 (로컬)

1. 개발자 도구 → Application → Local Storage → `http://localhost:5173`에 `umc.sso.refreshToken`이 있으면 로그인한 적이 있는 상태입니다. 토큰이 아직 유효한지는 인증이 필요한 API(`/api/v2/member/me`) 호출로 확인합니다.
2. 액세스 토큰은 저장소에 없습니다. 개발자 도구 Network 탭에서 **Preserve log**를 켜고 로그인한 뒤, `token`(`/api/v1/auth/sso/oauth/token`) 응답의 `result.accessToken`에서 볼 수 있습니다. Swagger의 Authorize에는 이 **액세스 토큰**을 넣습니다. 리프레시 토큰으로는 API를 호출할 수 없습니다.
3. Swagger에서 리프레시 토큰으로 갱신 API를 직접 부르지 않습니다. 서버가 리프레시 토큰을 새로 바꿔 주면 브라우저에 저장된 토큰이 무효가 되어 다시 로그인해야 할 수 있습니다.
4. 토큰 값은 채팅, 이슈, PR, 스크린샷에 남기지 않습니다.

### 내 정보와 역할

역할과 소속은 `GET /api/v2/member/me`(내 종합 정보 조회)에서 받습니다. `GET /api/v1/member/me`에는 `isSuperAdmin`이 없어 SUPER_ADMIN을 구분할 수 없습니다.

| 필드 | 뜻 |
| --- | --- |
| `isSuperAdmin` | 시스템 역할 SUPER_ADMIN 보유 여부. 기수와 상관없음 |
| `isUmcProduct` | 서비스 문의 관리 권한(UMC_PRODUCT 또는 SUPER_ADMIN). 리크루팅 권한과 관계없음 |
| `schoolId` | 회원의 소속 학교 |
| `currentGisuMemberInfo` | 활성 기수 정보(`gisuId`, `generation`), 운영진 여부(`isAdmin`), 역할 목록(`roleTypes`). 휴지기면 `null` |
| `challengerRoles[]` | 활성 기수의 운영진 직책. 항목마다 `roleType`, `organizationType`, `organizationId`, `gisuId` |

- SUPER_ADMIN은 기수별 직책이 아니라서 `challengerRoles`가 빈 배열이어도 `isSuperAdmin`이 `true`일 수 있습니다.
- `challengerRoles`는 활성 기수의 직책만 줍니다. 지난 기수의 역할은 `challengerHistory`에 있습니다.
- ID는 문자열로 옵니다(`"gisuId": "6"`). 서버가 모든 숫자를 문자열로 직렬화하므로(`WRITE_NUMBERS_AS_STRINGS`) 프론트 타입도 `string`으로 둡니다.

서버 역할과 리크루팅 권한 함수(`src/pages/recruiting/-permission/`, #212)의 역할 대응입니다.

| 리크루팅 역할 | 서버 값 |
| --- | --- |
| `SUPER_ADMIN` | `isSuperAdmin: true` |
| `HQ_LEAD` (총괄·부총괄) | `CENTRAL_PRESIDENT`, `CENTRAL_VICE_PRESIDENT` |
| `HQ_ADMIN` (중앙운영·교육국) | `CENTRAL_OPERATING_TEAM_MEMBER`, `CENTRAL_EDUCATION_TEAM_MEMBER` |
| `CHAPTER_ADMIN` (지부장) | `CHAPTER_PRESIDENT` |
| `SCHOOL_ADMIN` (회장·부회장) | `SCHOOL_PRESIDENT`, `SCHOOL_VICE_PRESIDENT` |
| `SCHOOL_STAFF` (기타 교내 운영진) | `SCHOOL_ETC_ADMIN` |
| 없음 | 교내 파트장(`SCHOOL_PART_LEADER`). 어느 역할로 볼지 정해질 때까지 권한을 주지 않습니다 |

지부·학교 ID는 `challengerRoles[]`의 `organizationType`과 `organizationId`에서 꺼냅니다. 응답 타입은 `src/api/member.types.ts`의 `MyInfo`, 조회 함수는 `src/api/member.api.ts`의 `memberApi.getMe()`, 쿼리는 `src/api/member.queries.ts`의 `myInfoQuery()`입니다. 리크루팅이 쓰는 필드만 타입에 넣었습니다. 응답을 권한 함수의 입력(`Viewer`)으로 바꾸는 함수는 `src/pages/recruiting/-permission/viewer.ts`의 `toViewer()`입니다. 조직 종류가 직책과 맞지 않는 항목(예: `CHAPTER_PRESIDENT`인데 `SCHOOL`)은 버립니다.

## 6. API 클라이언트

`src/api/client.ts`의 `api` 하나로 서버를 호출합니다. SSO 관련 요청(authorize, token, renew, logout)은 패키지가 직접 보내므로 이 클라이언트로 다시 구현하지 않습니다.

| 단계 | 동작 |
| --- | --- |
| 요청 | 첫 요청 때 `getSsoClient().config.apiBaseUrl`로 `baseURL`을 정합니다. **`baseURL`은 `<서버 주소>/api/v2`로 고정**하고, 경로 표에는 그 뒤의 경로만 적습니다([API 버전](#api-버전)). 로컬은 `/api/v2`입니다 |
| 요청 | 액세스 토큰이 있으면 `Authorization: Bearer` 헤더를 붙입니다. 로그인이 필요 없는 공개 API는 `skipAuth: true`로 헤더를 뺍니다 |
| 응답 | HTTP 200이어도 본문이 `success: false`면 오류로 바꿉니다 |
| 응답 | 401이면 `recoverFromUnauthorized()`로 토큰을 갱신하고 한 번만 다시 보냅니다. `isAuthEndpoint(url)`인 요청과 이미 다시 보낸 요청은 재시도하지 않습니다 |
| 응답 | 갱신에도 실패하면 패키지가 로그인으로 보냅니다 (`onUnauthenticated: "login"`) |

- 타임아웃은 15초입니다. 파일 업로드처럼 오래 걸리는 요청만 따로 늘립니다.
- `Content-Type` 기본값을 두지 않습니다. axios가 객체는 JSON으로 보내고, `FormData`는 multipart로 보냅니다. 기본값을 `application/json`으로 두면 axios가 `FormData`까지 JSON으로 바꿉니다.
- 여러 요청이 동시에 401을 받아도 패키지가 토큰 갱신을 한 번만 합니다(`recoverFromUnauthorized`). 탭이 여러 개면 Web Locks로 탭 사이에서도 한 번만 갱신합니다.
- 화면 코드는 `api`를 직접 부르지 않고 `src/api/<도메인>.api.ts`의 API 객체를 통해 부릅니다.

## 7. 서버 응답과 오류

### 응답 형식

모든 API는 같은 형식으로 응답합니다.

```ts
export type ApiResponse<T> = {
  success: boolean
  code: string
  message: string
  result: T
}
```

API 함수는 `result`만 꺼내서 돌려줍니다. 화면은 `success`, `code`를 보지 않습니다.

### 오류

| HTTP | 서버 코드 | 뜻 | 화면 처리 |
| --- | --- | --- | --- |
| 401 | `COMMON-401`, `SECURITY-0001` | 로그인이 필요하거나 토큰이 없음 | 클라이언트가 갱신을 시도하고, 실패하면 로그인으로 이동. 화면에서 따로 처리하지 않음 |
| 403 | `COMMON-403`, `SECURITY-0002` | 권한 없음 | 서버 메시지를 토스트나 안내 화면으로 표시 |
| 4xx | 도메인별 코드 (예: `RECRUITING-0323`) | 입력값이나 상태 오류 | 서버 메시지를 그대로 표시 |
| 5xx, 네트워크 오류 | 없음 | 서버 오류, 타임아웃 | 공통 문구 "잠시 후 다시 시도해 주세요"를 표시 |

- 서버 메시지는 사용자에게 보여 줄 수 있는 한국어 문장입니다. 코드별 문구를 프론트에 따로 만들지 않습니다.
- 서버의 전체 코드 목록은 서버 레포의 `docs/guides/에러_코드_목록.md`에 있습니다.

`src/api/errors.ts`가 제공하는 함수입니다.

| 함수 | 반환 |
| --- | --- |
| `getErrorStatus(error)` | HTTP 상태 코드. 응답이 없으면 `undefined` |
| `getServerErrorCode(error)` | 서버 `code`. 없으면 `undefined` |
| `getServerErrorMessage(error)` | 서버 `message`. 비어 있으면 `undefined` |
| `isRetryableError(error)` | 다시 시도할 만한 오류인지. 4xx면 `false` |

- 토큰 갱신에 실패하면 axios 오류가 아니라 패키지의 `ApiError`(401)가 올라옵니다. 위 함수는 두 오류를 모두 읽습니다.
- `errors.ts`는 axios와 패키지를 import하지 않고 오류 객체의 모양으로 구분합니다. `src/App.tsx`의 쿼리 재시도 조건이 이 파일을 쓰므로, import하면 랜딩 첫 화면 번들에 axios가 들어가기 때문입니다.

## 8. 화면에서 API 추가하기

### 폴더

```text
src/api/
├── endpoints.ts               # 모든 서버 경로. 도메인별로 묶음
├── gisu.api.ts                # gisuApi: 기수 API 함수와 응답 타입
└── gisu.mock.ts               # 서버 API가 나오기 전 쓰는 mock

src/pages/recruiting/_admin/settings/generations/
├── index.tsx
└── -api/
    └── generations.queries.ts # 이 화면의 쿼리 키와 queryOptions
```

- 경로와 API 함수를 한곳에 두는 이유: 같은 API(예: 학교 목록)를 여러 화면이 쓰고, 서버 경로가 바뀌면 `endpoints.ts`만 고치면 되기 때문입니다.
- 파일을 도메인별로 나누는 이유: A와 B가 동시에 API를 추가해도 같은 파일을 고치지 않게 하기 위해서입니다.
- API 객체는 클래스가 아니라 객체(`export const gisuApi = { ... }`)로 만듭니다. 클래스 메서드는 `queryFn: gisuApi.list`처럼 넘기면 `this`가 풀리고, 쓰지 않는 메서드도 번들에서 빠지지 않습니다.

### 경로, API 함수, 쿼리

```ts
// src/api/endpoints.ts
export const ENDPOINTS = {
  member: { me: "/member/me" },
  gisu: {
    list: "/recruiting/admin/gisus",
    create: "/recruiting/admin/gisus",
    detail: (gisuId: string) => `/recruiting/admin/gisus/${gisuId}`,
    update: (gisuId: string) => `/recruiting/admin/gisus/${gisuId}`,
    remove: (gisuId: string) => `/recruiting/admin/gisus/${gisuId}`,
  },
} as const
```

```ts
// src/api/generation.api.ts
import { api } from "./client"
import { ENDPOINTS } from "./endpoints"
import { listMockGenerations } from "./generation.mock"
import { type Generation, type RecruitingGisuV2Response } from "./generation.types"
import { toGeneration } from "./generationPeriod"
import { type ApiResponse } from "./response"

export const generationApi = {
  list: async (challengerRoleId: string | null): Promise<Generation[]> => {
    if (import.meta.env.VITE_API_MOCK === "true") return listMockGenerations()
    const { data } = await api.get<ApiResponse<RecruitingGisuV2Response[]>>(
      ENDPOINTS.gisu.list,
      challengerRoleId === null ? {} : { params: { challengerRoleId } },
    )
    return data.result.map(toGeneration)
  },
}
```

```ts
// src/api/generation.queries.ts
import { queryOptions, skipToken } from "@tanstack/react-query"

import { generationApi } from "./generation.api"

export const generationKeys = {
  all: ["generation"] as const,
  list: (challengerRoleId: string | null | undefined) =>
    [...generationKeys.all, "list", challengerRoleId] as const,
}

export const generationListQuery = (
  challengerRoleId: string | null | undefined,
) =>
  queryOptions({
    queryKey: generationKeys.list(challengerRoleId),
    queryFn:
      challengerRoleId === undefined
        ? skipToken
        : () => generationApi.list(challengerRoleId),
  })
```

```tsx
// useGenerationList()가 내 정보에서 활성 기수 직책 ID를 골라 목록을 조회한다
const { data, isPending, isError } = useGenerationList()
```

- 기수 목록·생성 API는 `/recruiting/admin/gisus`를 쓰며, 활성 기수의 직책 ID(`selectGenerationListRoleId(me)`)를 `challengerRoleId` 쿼리로 넘깁니다. 슈퍼 관리자(`null`)는 쿼리를 붙이지 않습니다. 목록 응답에는 공식 리크루팅 기간이 없습니다.
- 기수 관리 화면의 상세 조회·수정·삭제는 `/recruiting/admin/gisus/{gisuId}`를 쓰고, 직책 ID는 `selectGenerationDetailRoleId(me, gisuId)`로 고릅니다. 대상 기수의 직책을 먼저 쓰고, 없으면 총괄·부총괄 직책으로 대신합니다. 수정·삭제 버튼은 상세 응답의 `canEdit`·`canEditRecruitingStart`·`canEditParts`·`canDeleteParts`·`canDelete`를 그대로 따르며, 화면이 시각을 다시 계산하지 않습니다. 설정은 공식 리크루팅 종료 시각(없으면 활동 종료 시각)에 닫혀 모든 값이 `false`가 됩니다.
- 공식 리크루팅 기간은 `recruitingStartAt`·`recruitingEndAt`입니다. 생성할 때는 둘 다 필수이고, 상세 응답에서는 기간이 없는 기존 기수가 `null`입니다. 시작이 종료보다 앞이고, 종료가 활동 시작보다 앞이며, 한국 날짜로 시작일과 종료일을 포함해 25일 이내여야 합니다. 어기면 `400 ORGANIZATION-0107`입니다. 둘 다 `null`이면 통과하고 하나만 있으면 거절합니다. 화면 검사도 같은 규칙을 씁니다(`isWithinMaxRecruitingDays`).
- 공식 리크루팅이 시작된 뒤에는 `canEditRecruitingStart`가 `false`입니다. 이때 `recruitingStartAt`이 서버 값과 초만 달라도 `409 ORGANIZATION-0108`이라서 `PATCH` 본문에 아예 담지 않습니다(`toUpdateGenerationRequest`는 시작 날짜·시간이 비어 있으면 담지 않습니다). 종료 시각은 계속 고칠 수 있습니다.
- 활동 파트는 기수를 만들 때 `parts: [{ name }]`으로 함께 등록하고, 상세 응답의 `parts`(등록 순서, 없으면 `[]`)로 받습니다. `PATCH`에서는 `parts: [{ partId, name }]`이 이름 변경, `partId` 없이 `{ name }`만 있으면 맨 뒤에 새 파트 추가이고, 지울 파트는 `deletePartIds: [partId]`에 담습니다. 파트를 더하고 이름을 고치는 것은 `canEditParts`, 저장된 파트를 지우는 것은 `canDeleteParts`(공식 리크루팅 시작 전)를 따르며 못 지우면 `409 RECRUITING-0602`입니다. 같은 파트를 `parts`와 `deletePartIds`에 함께 담으면 `400 RECRUITING-0603`, 없는 파트는 `404 RECRUITING-0601`입니다. 최종 이름이 비었거나 겹치면 `400 RECRUITING-0600`이고, 지운 파트와 같은 이름을 새로 더하는 것은 됩니다. 하나라도 거절되면 아무것도 바꾸지 않습니다.
- 기수 정보(`generation`·`startAt`·`endAt`·`recruiting*`)는 `canEdit`일 때만 보냅니다. 아니면 `409 ORGANIZATION-0101`입니다. 그래서 `GenerationUpdateInput`은 `info`(기수 정보)와 `parts`(`renamed`·`added`·`deletedIds`)를 따로 두고 바뀐 쪽만 담으며, 빈 목록은 키를 만들지 않습니다.
- `PATCH` 응답에는 새 파트의 `partId`와 공식 리크루팅 기간이 없습니다. 화면은 저장 뒤 상세를 다시 받고, 새 파트의 `partId`를 이름으로 찾아 붙인 뒤에야 파트를 다시 저장할 수 있게 합니다(`GenerationInfoForm`). 붙이기 전에 저장하면 같은 파트가 또 추가되기 때문입니다. 그사이 잠금 상태나 파트가 바뀌어 저장이 거절되면(`ORGANIZATION-0101`·`0108`·`0109`, `RECRUITING-0601`·`0602`) 상세를 다시 받아 폼을 서버 값으로 되돌립니다. 이미 있는 기수 번호(`409 ORGANIZATION-0028`)처럼 고쳐서 다시 저장할 수 있는 오류는 입력을 그대로 둡니다. 파트를 지우면 서버가 그 파트의 커리큘럼도 함께 지우므로 `curriculumKeys`의 해당 캐시를 `removeQueries`로 비웁니다.
- 새 기수 생성 가능 여부는 `GET /recruiting/admin/gisus/creation-eligibility?challengerRoleId=`(`generationApi.creationEligibility`)가 `{ canCreate, creatableAt }`로 알려 줍니다. 서버는 번호가 가장 큰 기수의 활동 종료일 50일 전부터 만들 수 있다고 보고, 이르면 생성이 `409 ORGANIZATION-0110`입니다. 목록 화면의 "새 기수" 버튼은 `canCreate === true`일 때만 켜고(로딩·오류면 꺼 둠), 읽기 권한이면 요청하지 않습니다. 쿼리 키는 `generationKeys.all` 아래라 생성·수정·삭제 뒤 함께 갱신됩니다.
- 기수 삭제는 확인 모달에서 확인하면 즉시 `DELETE` 요청을 보내고, 성공 시 목록으로 이동해 닫기 버튼이 있는 삭제 완료 토스트를 띄웁니다.
- 학교 관리 화면은 `/recruiting/admin/gisus/{gisuId}/schools`를 쓰고, 직책 ID는 기수 관리와 같은 `selectGenerationDetailRoleId(me, gisuId)`로 고릅니다. 화면은 `schoolApi`를 직접 부르지 않고 `schools/-api/useSchools.ts`의 훅(`useSchoolList`, `useSchoolDetail`, `useSchoolActions`)만 씁니다. 훅은 내 정보를 받기 전에는 요청하지 않습니다.
- 학교 목록은 `size=100`으로 모든 페이지를 받아 배열로 돌려줍니다. 검색·정렬·지부 탭·페이지 나눔은 화면이 합니다.
- 학교 로고는 업로드 준비(`POST /school-logo-uploads`) → 받은 `uploadUrl`로 `uploadMethod`·`headers` 그대로 파일 전송 → 완료 확인(`PUT /school-logo-uploads/{fileId}/confirmation`) 순서로 올리고, 받은 `fileId`를 등록·수정 본문의 `logoFileId`로 보냅니다. 기존 학교 편집이면 준비·완료 요청에 같은 `schoolId` 쿼리를 붙입니다. 파일 전송은 저장소(S3) 주소라 `api` 인스턴스 대신 `fetch`로 보내 `Authorization` 헤더가 붙지 않게 합니다.
- 새 학교 등록은 로고가 필수입니다. `PATCH`에서 보내지 않은 필드(`null`)는 유지되고, 빈 문자열·빈 배열은 비웁니다. 로고를 바꾸지 않으면 `logoFileId`를 보내지 않습니다. 링크는 입력한 것만 `links: [{ title, type, url }]`로 보냅니다(`title`·`url`이 비면 서버가 거절).
- 학교 오류: 등록 시 같은 이름의 학교와 삭제할 수 없는 학교(지부 배정·모집 시즌 연결)는 `409 ORGANIZATION-0102`, 없는 학교는 `404 ORGANIZATION-0018`입니다. `schoolApi`가 각각 `SchoolDuplicateError`, `SchoolDeleteConflictError`, `SchoolNotFoundError`로 바꿔 던집니다. 학교 삭제는 학교 자체가 아니라 그 기수의 참여만 해제합니다.
- 학교 상세의 `revision`(UUID 문자열)은 `PATCH` 본문과 `DELETE` 쿼리에 그대로 돌려보냅니다. 서버 값과 다르면 `409 ORGANIZATION-0112`이고 `schoolApi`가 `SchoolRevisionConflictError`로 바꿔 던집니다. 보내지 않으면 서버가 충돌을 검사하지 않고 빈 문자열은 400이라서, 응답에 `revision`이 없으면 키를 뺍니다. 지부 배정이 바뀌어도 이 값은 그대로입니다.
- 학교 수정 응답에는 새 `revision`이 있지만 `memberCount`와 `canEdit`이 없어 상세 캐시에 합칩니다. 충돌하면 상세를 다시 받아 고친 칸은 남기고 나머지만 최신 값으로 바꿉니다. 고친 칸이 다른 곳에서도 바뀌었으면(자동 재조회 포함) 어느 칸인지 토스트로 알립니다. 로고 URL은 조회할 때마다 서명 쿼리가 바뀌므로 경로만 비교합니다. 삭제가 충돌하면 최신 상세만 받고 자동으로 다시 삭제하지 않습니다.
- 지부 관리 화면은 `/recruiting/admin/gisus/{gisuId}/chapter-assignments`를 쓰고, 직책 ID는 학교 관리와 같은 `selectGenerationDetailRoleId(me, gisuId)`로 고릅니다(지부장은 지부 직책). 화면은 `chapters/-api/useChapterAssignments.ts`의 훅만 쓰고, 학교 목록 API 대신 배정 응답의 학교(`chapters[].schools`, `unassignedSchools`)를 씁니다. 그래서 지부 화면과 학교 목록의 지부가 같은 서버 데이터에서 나옵니다.
- 조회(`GET`)는 중앙 운영진과 지부장, 저장(`PUT`)은 중앙 운영진만 됩니다(지부장 저장은 403). 지부장 화면은 시안대로 읽기 전용입니다.
- 저장은 지부 생성·이름 변경·삭제와 학교 이동을 한 번에 보냅니다. 본문은 `revision`(조회 때 받은 편집 버전), `chapters`, `deletedChapterIds`입니다. 기존 지부는 `{ chapterId, name, schoolIds }`, 새 지부는 `{ temporaryKey, name, schoolIds }`로 보내고, 조회한 지부는 모두 `chapters`나 `deletedChapterIds` 중 한 곳에 한 번씩 들어가야 합니다. 응답은 저장 뒤 다시 조회한 결과(새 `revision`)라 화면은 이 응답으로 편집 기준을 바꿉니다.
- 지부 오류: 조회 뒤 다른 사람이 배정을 바꿨거나 학교 참여가 바뀌면 `409 ORGANIZATION-0103`, 같은 이름의 지부는 `409 ORGANIZATION-0030`입니다. `chapterApi`가 각각 `ChapterAssignmentsConflictError`, `ChapterNameDuplicateError`로 바꿔 던집니다. 충돌하면 화면이 최신 배정을 다시 받아 편집 기준을 바꾸고 다시 배정하라는 토스트를 띄웁니다. 배정 형태 오류(`400 ORGANIZATION-0104`)와 학교 중복 배정(`409 ORGANIZATION-0029`)은 화면이 막고 있어 저장 실패 토스트로만 처리합니다.
- 지부를 저장하면 지부 캐시를 저장 결과로 바꾸고 학교 캐시(`schoolKeys.all`, 목록·상세)를 무효화해 학교 화면의 지부명을 갱신합니다.
- 반대로 학교를 등록·수정·삭제하면 학교 캐시와 함께 그 기수의 지부 배정 캐시(`chapterKeys.list(gisuId)`)를 무효화합니다. 지부 화면은 배정 응답의 학교 이름·목록을 쓰기 때문입니다.
- 쿼리 키는 화면 폴더마다 `xxxKeys` 객체로 만들고, 저장이 끝나면 같은 키로 `invalidateQueries`를 부릅니다. 여러 화면이 함께 쓰는 쿼리(내 정보, 기수 목록)만 `src/api/<도메인>.queries.ts`에 둡니다.
- 기본 설정은 `src/App.tsx`의 QueryClient를 따릅니다(`staleTime` 30초, 재시도 1회). 4xx는 다시 보내도 결과가 같아서 재시도하지 않습니다(`isRetryableError`).

### API 버전

**리크루팅에서 쓰는 API는 모두 v2로 새로 개발됩니다.** 그래서 `baseURL`을 `/api/v2`로 고정하고, 경로 표에는 `/api/v2` 뒤의 경로만 적습니다.

- 기수(`/recruiting/admin/gisus`), 기수별 학교(`/recruiting/admin/gisus/{gisuId}/schools`), 기수별 지부 배정(`/recruiting/admin/gisus/{gisuId}/chapter-assignments`)은 v2에 연결했습니다.
- 지원자 화면은 모집 공고(`/recruiting/notices`)와 지원·내 지원서(`/recruiting/applications`)를 v2에 연결했습니다. API 함수는 `notice.api.ts`, `application.api.ts`, `myApplication.api.ts`에 있습니다.
- **지원서 제출은 함수(`submitApplication`)만 있고 화면은 아직 가짜 제출(`submitApplicationPreview`)을 씁니다.** 화면을 실제 제출로 바꾸기 전에는 운영에 배포하지 않습니다. 제출은 한 기수에 한 번뿐이라 자동으로 다시 보내지 않고, `SubmitApplicationError`의 `failure`가 `unknown`이면 몇 초 뒤 내 지원서 목록에서 확인합니다.
- 포트폴리오 업로드와 면접 일정 조회는 v2가 없습니다. 업로드는 mock이고, 면접 일정은 항상 `null`입니다.
- v1만 있는 API는 v2가 나오면 연결하고, 그전에는 mock을 씁니다.
- v1 API는 이 클라이언트로 부르지 않습니다. 꼭 필요해지면 `baseURL`을 요청마다 덮어쓰지 말고 팀과 먼저 정합니다.
- SSO 요청(`/api/v1/auth/...`)은 패키지가 따로 보내므로 `baseURL`과 관계없습니다. 그래서 Vite 프록시는 `/api/v2`가 아니라 `/api` 전체를 넘깁니다([API 프록시](#api-프록시)).
- 서버의 [API 호환성 정책](https://github.com/UMC-PRODUCT/umc-product-server/blob/main/docs/guides/API_호환성_정책.md)에 따라 지원이 끝나는 API는 삭제 예정 릴리스가 공지됩니다. 최종 기준은 dev 서버의 Swagger입니다.

### mock 규칙

- mock은 **`src/api/<도메인>.api.ts`의 API 함수 안에서만** 씁니다. 화면에서 mock 파일을 직접 불러오지 않습니다. 서버 API가 나오면 함수 안의 분기만 지우면 됩니다.
- mock 응답은 서버의 응답 타입과 같은 모양으로 만듭니다. 실제 지원자 이름, 연락처 같은 개인정보를 넣지 않습니다.
- 학교와 지부 배정 mock(`school.mock.ts`, `chapter.mock.ts`)은 같은 학교 목록을 나눠 써서, mock에서 지부를 저장하면 학교 목록의 지부명도 바뀝니다. 로그인한 운영진의 실제 소속 학교를 mock 목록에 넣지 않습니다. mock 모드의 학교 편집 가능 여부는 mock의 `canEdit` 값을 따릅니다.
- `VITE_API_MOCK`은 빌드할 때 상수로 바뀌므로, 값이 없는 운영 빌드에서는 mock 코드가 번들에서 빠집니다. 켜려면 `.env.local`에 `VITE_API_MOCK=true`를 넣고 `pnpm dev`를 다시 시작합니다.
- **내 정보(역할)와 로그인은 mock하지 않습니다.** 운영진 화면 진입과 권한 판단에 쓰이므로 서버가 판단한 값만 씁니다. 권한별 화면은 역할별 테스트 계정으로 확인합니다.

### 타입

- 지금은 응답 타입을 **서버 DTO를 보고 직접 씁니다.** dev 서버의 OpenAPI 스키마(`/docs-json`)가 인증 없이 열리지 않아(2026-12-02 기준 401) 타입 생성 스크립트는 아직 넣지 않았습니다([확인이 필요한 것](#11-확인이-필요한-것)).
- 응답 타입은 런타임 코드가 없는 `<도메인>.types.ts`에 둡니다([운영진 화면 진입 가드](#운영진-화면-진입-가드)의 번들 설명 참고).
- 직접 쓴 타입에는 근거가 되는 서버 DTO 이름을 주석으로 남기고, 화면에서 쓰는 필드만 넣습니다(예: `src/api/member.types.ts`의 `MyInfo`는 `MemberSummaryV2Response`).
- 서버는 응답의 **모든 숫자**를 문자열로 직렬화합니다(`JacksonConfig`의 `WRITE_NUMBERS_AS_STRINGS`). ID와 기수(`generation`)뿐 아니라 인원 수(`memberCount`), 페이지 값(`page`, `size`, `totalElements`, `totalPages`)도 `string`으로 두고, 계산이 필요하면 API 함수 안에서 `Number()`로 바꿉니다. boolean과 `null`은 그대로 옵니다.
- 요청 본문의 `Long` 필드는 숫자로 보냅니다(예: 모집 인원 저장의 `schoolId`, 지부 배정 저장의 `chapterId`·`schoolIds`). 테스트 fixture도 실제 직렬화 형태(숫자는 문자열)로 씁니다.
- umc-product-web-v2에 커밋된 `api.d.ts`는 지금 서버와 다르므로 참고하지 않습니다. 예를 들어 그 파일에 있는 `/api/v1/gisu/all`과 v1 커리큘럼 경로는 현재 서버에 없습니다.
- 화면에서 쓰는 모양이 서버 응답과 다르면, API 함수 안에서 바꿔서 돌려줍니다. 화면 컴포넌트가 서버 필드 이름에 묶이지 않게 하기 위해서입니다.

## 9. 로컬 개발 환경

### 설치

`@umc-product/auth-client`는 디자인 시스템과 같은 GitHub Packages에 있습니다. `~/.npmrc`의 `read:packages` 토큰으로 설치됩니다([README 빠른 시작](../README.md#빠른-시작)). `0.1.0`과 `0.1.2`는 깨진 빌드이므로 `0.1.3` 이상을 정확한 버전으로 설치합니다.

### 환경 변수

배포 환경은 origin으로 모든 주소가 정해지므로 환경 변수가 필요 없습니다. 로컬에서만 `.env.local`에 필요한 값을 넣습니다. 목록은 `.env.example`에 있습니다.

| 이름 | 기본값 | 쓰는 경우 |
| --- | --- | --- |
| `VITE_SSO_LOGIN_MODE` | `direct` | 로컬 인증 앱으로 로그인하려면 `auth-app` |
| `VITE_AUTH_APP_URL` | `http://localhost:5174` | `auth-app`이고 인증 앱을 다른 포트에서 띄웠을 때 |
| `VITE_DEV_API_PROXY_TARGET` | `https://api-dev.university.neordinary.com` | 서버를 로컬(`http://localhost:8080` 등)에서 띄웠을 때 |
| `VITE_API_MOCK` | 없음 | `true`면 `src/api/<도메인>.api.ts`의 API 함수가 mock을 돌려줌. 로그인과 내 정보는 mock하지 않음 |

- `VITE_` 값은 빌드 결과에 그대로 들어가 누구나 볼 수 있습니다. 비밀번호, 토큰 같은 비밀값을 넣지 않습니다.
- 값을 바꾼 뒤에는 `pnpm dev`를 다시 시작해야 프록시와 환경 변수에 반영됩니다.

### API 프록시

로컬 stage의 `apiBaseUrl`은 빈 문자열이라 브라우저는 `http://localhost:5173/api/...`로 요청합니다. `vite.config.ts`의 프록시가 이 요청을 `VITE_DEV_API_PROXY_TARGET`으로 넘깁니다. 브라우저 입장에서는 같은 origin이라 CORS 설정이 필요 없습니다.

| 요청 | 보내는 쪽 | 로컬 주소 |
| --- | --- | --- |
| 서비스 API | `api` (`src/api/client.ts`) | `/api/v2/...` |
| 로그인, 토큰 발급·갱신, 로그아웃 | `@umc-product/auth-client` | `/api/v1/auth/...` |

- 프록시 규칙은 `/api` 하나입니다. `/api/v2`로 좁히면 패키지의 토큰 갱신 요청이 프록시를 타지 못해 로컬 로그인이 깨집니다.

### 로그인 방법

| 방법 | 설정 | 특징 |
| --- | --- | --- |
| 개발 로그인 폼 | 기본값. `pnpm dev`만 실행 | 인증 앱 없이 `/login`에서 이메일과 비밀번호로 로그인 |
| 인증 앱 사용 | `VITE_SSO_LOGIN_MODE=auth-app`, 인증 앱(`umc-product-web-auth`)을 5174 포트에서 실행 | 배포와 같은 로그인 화면을 확인할 수 있음 |

- 두 방법 모두 같은 서버 API로 로그인하고 **같은 토큰**을 받습니다. 차이는 이메일과 비밀번호를 입력하는 화면이 어디에 있느냐뿐입니다.
- 패키지 기본값은 `auth-app`이지만, 이 레포는 인증 앱을 함께 띄우지 않으므로 `direct`를 기본값으로 바꿨습니다(`src/auth/sso-client.ts`). `auth-app`인데 인증 앱을 띄우지 않으면 `/login`이 연결할 수 없는 주소로 이동합니다.
- **인증 앱이 필요한 경우:** 소셜 로그인(카카오, 구글, 애플)만 있는 계정이거나, 실제 로그인 화면까지 확인하고 싶을 때입니다. `direct`는 이메일과 비밀번호로만 로그인합니다. `/api/v2/member/me`의 `hasLocalCredential`이 `true`면 비밀번호가 있는 계정입니다.
- **dev에 배포된 인증 앱(`dev.auth.university.neordinary.com`)은 로컬에서 쓸 수 없습니다.** 그 인증 앱이 돌려보낼 수 있는 주소에 `localhost:5173`이 없습니다(인증 웹 `src/lib/auth-env.ts`). `localhost:5173`으로 돌려보내는 것은 로컬에서 띄운 인증 앱뿐입니다.

- 로그인 테스트는 dev 서버의 테스트 계정으로 합니다. 계정 정보는 코드, 이슈, PR에 적지 않습니다.
- 로컬은 `http://localhost:5173`만 등록되어 있습니다. 다른 포트로 띄우면 로그인할 수 없습니다.

## 10. 배포

- **패키지 토큰:** Amplify의 `UMC_PACKAGES_TOKEN`이 `@umc-product/auth-client`도 읽을 수 있어야 합니다. 디자인 시스템과 같은 조직 패키지라 같은 토큰을 씁니다.
- **환경 변수:** Amplify에 추가할 값은 없습니다. `VITE_SSO_LOGIN_MODE`, `VITE_API_MOCK`을 배포 환경에 넣지 않습니다.
- **도메인:** `website` 클라이언트의 redirect URI는 `university.neordinary.com`과 `dev.university.neordinary.com`입니다. 두 도메인은 지금 v2(UPMS)가 쓰고 있어서, **도메인을 옮기기 전까지 Amplify 배포본에서는 로그인할 수 없습니다.** 운영진 화면도 진입 가드 때문에 배포본에서는 열리지 않으므로 로컬에서 확인합니다. 도메인 전환은 [README의 도메인 전환 전에 정할 것](../README.md#도메인-전환-전에-정할-것)을 따릅니다.
- **CORS:** 배포 도메인에서 API 주소로 직접 요청하므로, 서버의 `CORS_ALLOWED_ORIGIN_PATTERNS`에 brand 도메인이 있어야 합니다.

### 환경별로 필요한 설정

| 설정 | 로컬 (`localhost:5173`) | dev·운영 (도메인 전환 뒤) |
| --- | --- | --- |
| 우리 origin 표 (`src/auth/sso-client.ts`) | 등록됨 | 등록됨 |
| 서버 SSO 클라이언트와 redirect URI | `local` 등록됨 | `website` 등록됨 |
| 인증 앱이 돌려보낼 수 있는 주소 | 로컬 인증 앱만 허용 (`direct`면 필요 없음) | `university.neordinary.com`, `dev.university.neordinary.com` 허용됨 |
| API CORS | 필요 없음 (Vite 프록시로 같은 origin) | **BE 확인 필요.** 지금 같은 주소의 v2가 같은 API를 호출하므로 허용되어 있을 가능성이 높음 |
| 프록시 쿠키 처리 | `vite.config.ts`가 `Set-Cookie`의 `Domain`을 지움 (`direct`에 필요) | 해당 없음 |

- 표의 다른 주소(Amplify 기본 도메인, PR 미리보기 등)에서 로그인하려면 위 항목을 모두 새로 등록해야 합니다. 서버 redirect URI·allowed origin·CORS, 인증 앱 허용 주소, 패키지 stage 표, 우리 origin 표입니다.
- `main`에 머지해도 brand가 `university.neordinary.com`을 쓰기 전까지는 운영 배포본에서 로그인할 수 없습니다.

## 11. 확인이 필요한 것

| 항목 | 확인할 곳 | 영향 |
| --- | --- | --- |
| dev 서버의 OpenAPI 스키마(`/docs-json`)를 받을 방법 | BE | 2026-12-02 기준 인증 없이 401. 열리거나 스키마 파일을 받으면 `openapi-typescript`로 타입을 생성하고 직접 쓴 타입을 바꿈 |
| 배포 도메인의 CORS 허용 | BE | 배포본에서 API 호출 가능 여부 |
| 교내 파트장(`SCHOOL_PART_LEADER`)을 리크루팅에서 어느 권한으로 볼지 | 기획 | 지금은 권한 없음으로 처리(`toViewer`). 정해지면 대응 표와 `viewer.ts`를 고침 |
| 역할별 테스트 계정 (11기 기준 SUPER_ADMIN, 총괄, 중앙운영국, 지부장, 회장, 교내 운영진) | BE, QA | 권한별 화면 확인 |
| 서버의 리소스 권한 API(`/api/v1/authorization/resource-permission`)를 리크루팅 화면에서 쓸지 | BE, #212 | 화면별 권한을 프론트 표로 판단할지, 서버에 물을지 |

## 12. 참고 자료

| 자료 | 내용 |
| --- | --- |
| [auth-client 활용 가이드](https://github.com/UMC-PRODUCT/umc-product-auth-client/blob/main/docs/usage.md) | 패키지 설치, 설정, 로그인·콜백, API 연동의 정본 |
| [operations SSO 연동 가이드](https://github.com/UMC-PRODUCT/umc-product-web-operations/blob/develop/docs/sso-integration-guide.md) | 같은 패키지를 먼저 붙인 백오피스의 구현 설명 |
| [operations 인증 패키지 분리 경계](https://github.com/UMC-PRODUCT/umc-product-web-operations/blob/develop/docs/auth-client-package-boundary.md) | 패키지와 앱의 책임 구분 |
| [서버 SSO 인증 흐름](https://github.com/UMC-PRODUCT/umc-product-server/blob/main/docs/onboarding/sso-authentication-flow.md) | authorize, token API와 서버 검증 |
| [서버 에러 코드 목록](https://github.com/UMC-PRODUCT/umc-product-server/blob/main/docs/guides/에러_코드_목록.md) | 서버 `code`와 메시지 |
