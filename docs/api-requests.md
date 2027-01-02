# 리크루팅 API 요청서

- 독자: 백엔드 팀, 리크루팅 프론트엔드 담당자
- 소유자: 리크루팅 프론트엔드(모집 관리 화면 담당)
- 기준일: 2026-12-24

화면은 Figma 시안대로 먼저 만들고, 아직 없는 API는 응답 모양을 가정한 mock으로 연결합니다. 이 문서는 그 가정을 백엔드 팀에 요청할 수 있게 화면별로 모읍니다. 화면 PR을 올릴 때마다 함께 고칩니다.

## 읽는 법

- 요청마다 근거가 되는 Figma 프레임 링크, 시안에서 읽은 기획 의도, 화면이 쓰는 필드를 적습니다
- 경로와 메서드는 프론트엔드 제안입니다. 백엔드 팀이 정한 경로가 있으면 그쪽을 따르고 이 문서를 고칩니다
- 프론트엔드가 가정한 타입과 mock은 "코드 위치"에 적습니다. API가 나오면 그 파일의 조회 함수만 실제 요청으로 바꿉니다
- 상태: `요청 전`, `요청함`, `합의됨`, `API에 있음`, `연결됨`

## 기준 명세

팀 노션의 "리크루팅 V2 API 명세" 데이터베이스(2026-12-14 확인, 33개 행)와 대조했습니다. 2026-12-20에 API 계약을 다시 확인했고 운영진용 모집 공고, 지원서 양식 API는 아직 없습니다. 경로 접두사는 `/api/v2/recruiting`이고, 운영진 API는 `/api/v2/recruiting/admin/...` 아래에 둡니다.

| 명세에 있는 것 | 이 문서와의 관계 |
| --- | --- |
| 지원자용 `GET /api/v2/recruiting/notices/open`, `/notices/closed` | 운영진 목록을 대신할 수 없습니다. 지부별 묶음, 학교 id, 마감 전 상태가 없습니다 |
| 지원자용 `GET /api/v2/recruiting/notices/{noticeId}` | 요청 2를 대신할 수 있는지 확인합니다 |
| 운영진용 모집 공고 목록, 마감, 삭제 | 없습니다. 요청 1, 3, 4로 새로 요청합니다 |
| 활동 파트별 커리큘럼 조회, 저장, 게시 | dev API에 있고 커리큘럼 화면이 연결합니다. 요청 5, 6은 이 API에 없는 정보입니다 |
| 지원자용 `GET /api/v2/recruiting/notices/{noticeId}/application-form` | 모집 문항 설정의 저장 모양을 이 응답에 맞춰 요청합니다(요청 8, 11). 2026-12-16부터 응답에 `serverTime`이 있습니다 |
| 운영진용 `GET /api/v2/recruiting/admin/gisus/{gisuId}` | `startAt`, `endAt`은 기수 활동 기간이고 `recruitingStartAt`, `recruitingEndAt`이 공식 리크루팅 기간입니다. 요청 9는 이 응답으로 풀렸습니다 |
| 운영진용 지원서 양식, 문항 저장, 공고 게시 | 없습니다. 요청 7, 8, 10~12로 새로 요청합니다 |

## 요청 목록

| # | 화면 | 요청 | 상태 |
| --- | --- | --- | --- |
| 1 | 모집 목록 보기 | 운영진용 모집 공고 목록(지부별) | 요청 전 |
| 2 | 모집 목록 보기 | 운영진용 모집 공고 상세 | 요청 전 |
| 3 | 모집 목록 보기 | 모집 공고 마감 | 요청 전 |
| 4 | 모집 목록 보기 | 모집 공고 삭제 | 요청 전 |
| 5 | 커리큘럼 | 워크북 사용 여부 | 요청 전 |
| 6 | 커리큘럼 | 함께 편집 중인 운영진 | 요청 전 |
| 7 | 모집 문항 설정 | 중앙 공통 양식과 공고 템플릿 조회 | 요청 전 |
| 8 | 모집 문항 설정 | 중앙 공통 양식과 공고 템플릿 저장 | 요청 전 |
| 9 | 모집 문항 설정 | 기수의 공식 리크루팅 기간 | API에 있음 |
| 10 | 모집 문항 설정 | 학교 모집 공고 만들기(기본 정보) | 요청 전 |
| 11 | 모집 문항 설정 | 학교 모집 공고의 지원서 양식 저장 | 요청 전 |
| 12 | 모집 문항 설정 | 학교 모집 공고 본문 저장과 게시 | 요청 전 |
| 13 | 모집 인원 계산 | 학교별 파트 지원자 수 | 요청 전 |

## 모집 목록 보기

- 화면 주소: `/recruiting/manage/notices`
- Figma 섹션: [모집 목록 보기](https://www.figma.com/design/0PBd2dCJ8XW6Y6NXpd80Hd?node-id=1831-338377)
- 권한표: [화면 권한 표 (접근 & 편집)](https://www.figma.com/design/0PBd2dCJ8XW6Y6NXpd80Hd?node-id=1831-338346)
- 코드 위치: `src/api/adminNotice.types.ts`, `src/api/adminNotice.mock.ts`, `src/api/adminNotice.api.ts`

### 시안에서 읽은 기획 의도

| 역할 | 보는 범위 | 관리 범위 |
| --- | --- | --- |
| SUPER_ADMIN, HQ_LEAD, HQ_ADMIN | 모든 지부 | 없음(읽기만) |
| CHAPTER_ADMIN | 모든 지부 | 본인 소속 학교 공고 |
| SCHOOL_ADMIN, SCHOOL_STAFF | 소속 지부 | 본인 소속 학교 공고 |

- 중앙 운영진과 지부장은 "전체" 탭과 지부별 탭으로 공고를 봅니다([Read only 전체](https://www.figma.com/design/0PBd2dCJ8XW6Y6NXpd80Hd?node-id=1824-321306), [지부장 전체](https://www.figma.com/design/0PBd2dCJ8XW6Y6NXpd80Hd?node-id=1828-326589))
- 교내 회장단은 탭 없이 소속 지부 목록만 봅니다([교내 회장단 Default](https://www.figma.com/design/0PBd2dCJ8XW6Y6NXpd80Hd?node-id=1826-323910))
- 공고가 없는 지부는 "등록된 모집 공고가 없습니다."를 보여 줍니다([Read only Empty](https://www.figma.com/design/0PBd2dCJ8XW6Y6NXpd80Hd?node-id=1824-250519))
- 관리할 수 있는 공고에만 점 세 개 메뉴(모집 마감, 수정하기, 삭제)가 붙습니다([지부장 본인 지부 선택](https://www.figma.com/design/0PBd2dCJ8XW6Y6NXpd80Hd?node-id=1828-327942), [지부장 메뉴 열림](https://www.figma.com/design/0PBd2dCJ8XW6Y6NXpd80Hd?node-id=1828-330180))
- 모집 마감과 삭제는 확인 모달을 거칩니다. 처리 뒤 토스트는 결과만 알리고 되돌리기는 없습니다(2026-12-14 기획 결정)

### 1. 운영진용 모집 공고 목록(지부별)

- 근거: 지부 탭과 지부별 "모집 공고 목록" 카드, 상태 태그(모집 중, 모집 마감), 추가 모집 차수("1차")
- 제안: `GET /api/v2/recruiting/admin/notices`
- 요청자 역할에 맞는 지부만 돌려주기를 요청합니다. 교내 회장단 역할 정보에는 지부 id가 없어서 화면이 소속 지부를 직접 거를 수 없습니다
- 공고가 없는 지부도 빈 배열로 담아 주기를 요청합니다(빈 상태 카드를 그립니다)

```json
[
  {
    "chapterId": "1",
    "chapterName": "수달",
    "notices": [
      {
        "noticeId": "101",
        "schoolId": "11",
        "schoolName": "성신여자대학교",
        "title": "성신여자대학교 UMC 12기 정규 모집",
        "round": null,
        "status": "OPEN",
        "startAt": "2027-02-28T15:00:00Z",
        "endAt": "2027-03-19T15:00:00Z"
      }
    ]
  }
]
```

| 필드 | 화면에서 쓰는 곳 |
| --- | --- |
| `chapterId`, `chapterName` | 지부 탭, 지부 섹션 제목 |
| `schoolId` | 관리 메뉴를 붙일지(본인 소속 학교인지) |
| `schoolName` | 정렬(같은 상태 안에서 학교 이름 가나다순) |
| `title`, `round` | 공고 이름과 추가 모집 차수 |
| `status` | 상태 태그, 정렬(모집 중 먼저), 모집 마감 메뉴 |
| `startAt`, `endAt` | 모집 기간(한국 시간 "YYYY-MM-DD HH:mm ~ MM-DD HH:mm") |

### 2. 운영진용 모집 공고 상세

- 근거: 공고를 누르면 여는 공고 확인 모달([Read only 공고 확인](https://www.figma.com/design/0PBd2dCJ8XW6Y6NXpd80Hd?node-id=1828-331113))
- 제안: `GET /api/v2/recruiting/admin/notices/{noticeId}`
- 명세의 지원자용 `GET /api/v2/recruiting/notices/{noticeId}`를 운영진도 부를 수 있고 마감된 공고 본문도 돌려준다면 새 API 없이 그쪽을 씁니다
- 응답: `{ "noticeId": "101", "title": "...", "content": "..." }`. 본문은 줄바꿈을 그대로 보여 줍니다

### 3. 모집 공고 마감

- 근거: [모집 마감 모달](https://www.figma.com/design/0PBd2dCJ8XW6Y6NXpd80Hd?node-id=1831-351838)의 "마감 처리된 공고는 모집이 종료된 상태로 변경되며, 더 이상 지원을 받지 않아요.", [모집 마감 토스트](https://www.figma.com/design/0PBd2dCJ8XW6Y6NXpd80Hd?node-id=1831-335657)
- 제안: `POST /api/v2/recruiting/admin/notices/{noticeId}/close`
- 권한: 본인 소속 학교 공고만. 중앙 운영진은 호출하지 않습니다
- 실패 문구: 서버 `message`를 토스트로 그대로 보여 줍니다(예: 이미 마감된 공고)

### 4. 모집 공고 삭제

- 근거: [삭제 모달](https://www.figma.com/design/0PBd2dCJ8XW6Y6NXpd80Hd?node-id=1831-352226)의 "삭제한 모집 공고는 복구할 수 없어요.", [삭제 토스트](https://www.figma.com/design/0PBd2dCJ8XW6Y6NXpd80Hd?node-id=1831-336075)
- 제안: `DELETE /api/v2/recruiting/admin/notices/{noticeId}`
- 권한: 본인 소속 학교 공고만. 삭제한 공고를 되살리는 API는 필요하지 않습니다
- 실패 문구: 서버 `message`를 토스트로 그대로 보여 줍니다

### 기획에 확인할 것

- 이미 마감된 공고의 메뉴에도 "모집 마감"이 보입니다([교내 회장단 메뉴 열림](https://www.figma.com/design/0PBd2dCJ8XW6Y6NXpd80Hd?node-id=1826-325029)). 지금 화면은 마감된 공고에서 이 항목을 누를 수 없게 했습니다
- "수정하기"가 여는 화면이 모집 문항 설정인지 확인이 필요합니다. 지금은 `/recruiting/manage/questions`로 이동만 합니다

## 커리큘럼

- 화면 주소: `/recruiting/settings/generations/{generationId}/curriculum`
- Figma: [커리큘럼 Filled](https://www.figma.com/design/0PBd2dCJ8XW6Y6NXpd80Hd?node-id=1716-356853), [워크북 편집 Filled](https://www.figma.com/design/0PBd2dCJ8XW6Y6NXpd80Hd?node-id=1718-360634)
- 연결한 API: `GET`, `PUT /api/v2/recruiting/admin/gisus/{gisuId}/activity-parts/{partId}/curriculums`, `POST .../curriculums/publish`
- 코드 위치: `src/api/curriculum.types.ts`, `src/api/curriculum.api.ts`

### 5. 워크북 사용 여부

- 근거: [토스트 케이스](https://www.figma.com/design/0PBd2dCJ8XW6Y6NXpd80Hd?node-id=2528-146082)의 "사용 중인 워크북은 삭제할 수 없어요."
- 지금 응답의 워크북에는 사용 여부가 없어서 화면이 삭제를 막을 수 없습니다. 이 토스트는 아직 띄우지 않습니다
- 제안: 조회 응답의 워크북마다 `inUse: boolean`을 담아 주기를 요청합니다. 저장 요청에서 사용 중인 워크북이 빠지면 400과 위 문구의 `message`로 거절해 주면 화면은 토스트만 띄웁니다
- 기획에 확인할 것: "사용 중"이 게시된 워크북인지, 챌린저가 제출한 워크북인지

### 6. 함께 편집 중인 운영진

- 근거: 커리큘럼 목록과 워크북 편집 시안 상단의 프로필 묶음([커리큘럼 Filled](https://www.figma.com/design/0PBd2dCJ8XW6Y6NXpd80Hd?node-id=1716-356853))
- 화면은 변경마다 자동 저장하고 다른 운영진이 먼저 저장하면 409를 받아 다시 조회합니다. 누가 같은 파트를 편집하는지 알면 충돌 전에 알릴 수 있습니다
- 제안: `GET .../curriculums/editors`가 최근 편집한 운영진 목록(`memberId`, `name`, `profileImageUrl`, `lastActiveAt`)을 돌려주기를 요청합니다. 실시간 연결 없이 주기 조회로 시작합니다
- 기획에 확인할 것: 프로필 묶음이 동시 편집자인지, 최근 수정한 사람인지

## 모집 문항 설정

- 화면 주소: `/recruiting/manage/questions`
- Figma 섹션: [모집 문항 설정](https://www.figma.com/design/0PBd2dCJ8XW6Y6NXpd80Hd?node-id=1994-231937). 2026-12-15에 중앙 이상 화면에 기본 정보 단계가 추가됐고, 2026-12-20 기준 섹션 이름에서 "수정중"이 빠졌습니다
- 코드 위치: `src/api/applicationForm.types.ts`, `src/api/applicationForm.mock.ts`(지원자용 양식 응답 기준)

### 시안에서 읽은 기획 의도

| 역할 | 단계 | 하는 일 |
| --- | --- | --- |
| 중앙 이상 | 기본 정보 → 모집 문항 → 모집 공고 | 기본 모집 일정을 정하고, 모든 학교가 함께 쓰는 문항과 공고 본문 템플릿을 저장합니다 |
| 지부장, 교내 회장 | 기본 정보 → 모집 문항 → 모집 공고 | 학교 공고의 모집 정보와 일정을 정하고 문항과 본문을 채워 게시합니다 |

- 중앙 기본 정보에서 기본 모집 일정을 정합니다. 모집 공고 단계의 "일정 선택" 모달은 여기서 정한 면접 기간으로 기본 일정 틀을 만듭니다([중앙 기본 정보](https://www.figma.com/design/0PBd2dCJ8XW6Y6NXpd80Hd?node-id=2691-152388), [일정 선택 모달](https://www.figma.com/design/0PBd2dCJ8XW6Y6NXpd80Hd?node-id=2662-170775))
- 중앙 모집 문항은 "기본 문항"(이름, 생년월일, 성별, 노션 이메일, 디스코드 이메일)과 사용 토글이 있는 "수정가능부분 (선택 사항)" 섹션으로 나뉩니다([중앙 모집 문항](https://www.figma.com/design/0PBd2dCJ8XW6Y6NXpd80Hd?node-id=2001-163250))
- 문항은 끌어서 순서를 바꾸고 필수 여부를 고르고 지웁니다. 섹션도 추가하고 지웁니다. 카드 위에 "최근 수정" 시각이 보입니다
- 중앙 저장 모달은 "저장한 모집 공고는 각 학교에 공통으로 제공됩니다."라고 안내합니다([저장 모달](https://www.figma.com/design/0PBd2dCJ8XW6Y6NXpd80Hd?node-id=2585-143629))
- 기본 정보에서 지부, 모집 학교, 모집 유형(정규 모집, 추가모집), 모집 파트, 공고 제목 꼬리말, 서류와 면접의 기간과 결과 발표일을 정합니다([기본 정보](https://www.figma.com/design/0PBd2dCJ8XW6Y6NXpd80Hd?node-id=1832-245041))
- 일정은 공식 리크루팅 기간 안에서만 고릅니다. 기간 밖이면 날짜와 시간에 오류를 표시합니다([기간 밖 오류](https://www.figma.com/design/0PBd2dCJ8XW6Y6NXpd80Hd?node-id=2662-153895))
- 게시 모달은 "게시 후 지원자가 모집 공고를 확인할 수 있어요."라고 안내합니다([게시 모달](https://www.figma.com/design/0PBd2dCJ8XW6Y6NXpd80Hd?node-id=2586-144265))
- 실패 토스트: "변경 사항을 저장하지 못했어요", "문항을 삭제하지 못했어요", "작성하지 않은 항목이 있어요", "모집 공고를 게시하지 못했어요"([토스트](https://www.figma.com/design/0PBd2dCJ8XW6Y6NXpd80Hd?node-id=2165-161991))

### 시안 문항 메뉴와 API 문항 종류

| 시안 | API `QuestionType` |
| --- | --- |
| 주관식, 장문형 | `SHORT_TEXT`, `LONG_TEXT` |
| 단일 선택, 복수 선택 | `RADIO`, `CHECKBOX` |
| 일정 선택 | `SCHEDULE` |
| 파일업로드, 포트폴리오 | `FILE`, `PORTFOLIO` |
| 캘린더(생년월일 같은 날짜 입력) | 없음 |
| 없음 | `DROPDOWN` |

### 7. 중앙 공통 양식과 공고 템플릿 조회

- 근거: 중앙 모집 문항과 모집 공고 화면이 저장해 둔 내용과 "최근 수정" 시각을 불러옵니다
- 제안: `GET /api/v2/recruiting/admin/gisus/{gisuId}/application-form-template`
- 응답: 지원자용 양식 응답의 `sections`와 같은 모양에 `noticeContent`(공고 본문 템플릿)와 `updatedAt`을 더합니다. 기본 문항인지 알 수 있는 값(예: 문항의 `fixed`)과 선택 섹션의 사용 여부도 필요합니다

### 8. 중앙 공통 양식과 공고 템플릿 저장

- 근거: [저장 모달](https://www.figma.com/design/0PBd2dCJ8XW6Y6NXpd80Hd?node-id=2585-143629), 실패 토스트 "변경 사항을 저장하지 못했어요"
- 제안: `PUT /api/v2/recruiting/admin/gisus/{gisuId}/application-form-template`
- 요청: 요청 7 응답에서 id를 뺀 전체 구조입니다. 새 문항은 id 없이 보내고 빠진 문항은 지운 것으로 봅니다. 문항을 하나씩 지우는 API가 따로 필요한지("문항을 삭제하지 못했어요") 함께 정합니다

### 9. 기수의 공식 리크루팅 기간

- 근거: 기본 정보 안내 문구 "공식 리크루팅 기간은 0000년 00월 00일 (00:00) - 0000년 00월 00일 (00:00) 이에요.", [기간 밖 오류](https://www.figma.com/design/0PBd2dCJ8XW6Y6NXpd80Hd?node-id=2662-153895)
- 상태: `GET /api/v2/recruiting/admin/gisus/{gisuId}` 응답에 `recruitingStartAt`, `recruitingEndAt`이 있습니다. 화면은 이 값으로 기간 안내와 기간 밖 오류를 그립니다

### 10. 학교 모집 공고 만들기(기본 정보)

- 근거: [기본 정보](https://www.figma.com/design/0PBd2dCJ8XW6Y6NXpd80Hd?node-id=1832-245041)
- 제안: `POST /api/v2/recruiting/admin/notices`, 고칠 때는 `PATCH /api/v2/recruiting/admin/notices/{noticeId}`
- 요청: `schoolId`, 모집 유형(`REGULAR`, `ADDITIONAL`), 모집 파트(`ChallengerTrack` 목록), 제목 꼬리말, 서류 모집 시작과 끝, 서류 결과 발표, 면접 시작과 끝, 면접 결과 발표
- 서버도 공식 리크루팅 기간 밖의 일정을 거절하고 `message`로 이유를 돌려주기를 요청합니다
- 시안의 기간 규칙([모집 기간](https://www.figma.com/design/0PBd2dCJ8XW6Y6NXpd80Hd?node-id=2662-159384)): 서류 모집 시작부터 면접 결과 발표까지 최대 25일, 정규 모집 서류 접수 3~17일, 추가 모집 서류 접수 1~8일, 면접 결과 발표는 면접 종료 뒤 최대 6일입니다. 서버도 같은 규칙으로 거절해 주기를 요청합니다

### 11. 학교 모집 공고의 지원서 양식 저장

- 근거: 지부장, 교내 회장의 모집 문항 단계
- 제안: `GET`, `PUT /api/v2/recruiting/admin/notices/{noticeId}/application-form`
- 처음 열 때 요청 7의 중앙 양식을 복사해 주는지, 학교가 기본 문항을 고칠 수 있는지 기획 확인이 필요합니다

### 12. 학교 모집 공고 본문 저장과 게시

- 근거: [지부장, 교내 회장 모집 공고](https://www.figma.com/design/0PBd2dCJ8XW6Y6NXpd80Hd?node-id=2165-228783), [게시 모달](https://www.figma.com/design/0PBd2dCJ8XW6Y6NXpd80Hd?node-id=2586-144265), 미작성 토스트 "작성하지 않은 항목이 있어요"
- 제안: 본문은 `PATCH /api/v2/recruiting/admin/notices/{noticeId}`의 `content`로 저장하고 게시는 `POST /api/v2/recruiting/admin/notices/{noticeId}/publish`로 합니다
- 게시 전 필수 항목이 비었으면 서버가 빠진 항목을 알려 주기를 요청합니다. 화면은 "확인하기"로 그 단계로 이동합니다

### 기획에 확인할 것

- 시안의 "캘린더" 문항에 맞는 API 문항 종류가 없고 API의 `DROPDOWN`은 시안 메뉴에 없습니다
- 학교가 중앙 기본 문항을 고치거나 지울 수 있는지, 선택 섹션만 켜고 끌 수 있는지
- 중앙 화면은 단계마다 저장하는지, 마지막 저장 한 번으로 끝나는지
- 중앙 기본 정보의 기본 모집 일정을 요청 7, 8의 템플릿에 함께 담는지, 학교 공고가 그 일정을 기본값으로 받는지

## 모집 인원 계산

- 화면 주소: `/recruiting/manage/headcount`
- Figma: [모집 인원 계산 TO 미설정](https://www.figma.com/design/0PBd2dCJ8XW6Y6NXpd80Hd?node-id=1748-316591)
- 연결한 API: `GET`, `PATCH /api/v2/recruiting/admin/gisus/{gisuId}/quotas`, `POST .../quota-previews`
- 코드 위치: `src/api/quota.types.ts`, `src/api/quota.mock.ts`, `src/pages/recruiting/_admin/manage/headcount/-api/headcountOverview.ts`

### 13. 학교별 파트 지원자 수

- 근거: "[BRAND] 1차 대면회의"에서 학교 칸을 `TO/지원자 수`로 바꾸기로 했고, 시안의 학교 칸과 학교 합계 칸이 `0/0명`입니다. 시안 주석은 "학교 TO / 지원자 수"입니다
- 지금 `GET .../quotas` 응답은 지원자 수를 전체(`totalApplicantCount`)와 지부(`chapterApplicantCount`) 단위로만 줍니다. 학교 항목에는 TO만 있어서 화면은 지원자 수 자리에 `-`를 보여 줍니다
- 제안: `chapters[].schools[]`마다 `applicantCount`(`plan`, `design`, `webPe`, `mobilePe`, 지부 지원자 수와 같은 모양)를 담아 주기를 요청합니다. 학교별 값을 더하면 `chapterApplicantCount`와 같아야 합니다
- 화면은 이 필드가 오면 바로 씁니다. mock은 지부 지원자 수를 학교 수로 나눠 채웁니다
- 불합격 행은 파트별 지원자 수에서 지부 합격 TO를 뺀 값이고, TO가 지원자 수보다 크면 음수로 보입니다. 지금 저장 API는 TO가 지원자 수를 넘어도 거절하지 않아 화면도 막지 않습니다
