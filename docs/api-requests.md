# 리크루팅 API 요청서

- 독자: 백엔드 팀, 리크루팅 프론트엔드 담당자
- 소유자: 리크루팅 프론트엔드(모집 관리 화면 담당)
- 기준일: 2026-12-15

화면은 Figma 시안대로 먼저 만들고, 아직 없는 API는 응답 모양을 가정한 mock으로 연결합니다. 이 문서는 그 가정을 백엔드 팀에 요청할 수 있게 화면별로 모읍니다. 화면 PR을 올릴 때마다 함께 고칩니다.

## 읽는 법

- 요청마다 근거가 되는 Figma 프레임 링크, 시안에서 읽은 기획 의도, 화면이 쓰는 필드를 적습니다
- 경로와 메서드는 프론트엔드 제안입니다. 백엔드 팀이 정한 경로가 있으면 그쪽을 따르고 이 문서를 고칩니다
- 프론트엔드가 가정한 타입과 mock은 "코드 위치"에 적습니다. API가 나오면 그 파일의 조회 함수만 실제 요청으로 바꿉니다
- 상태: `요청 전`, `요청함`, `합의됨`, `연결됨`

## 기준 명세

팀 노션의 "리크루팅 V2 API 명세" 데이터베이스(2026-12-14 확인, 33개 행)와 대조했습니다. 2026-12-15에 dev API도 다시 확인했고 운영진용 모집 공고 API는 아직 없습니다. 경로 접두사는 `/api/v2/recruiting`이고, 운영진 API는 `/api/v2/recruiting/admin/...` 아래에 둡니다.

| 명세에 있는 것 | 이 문서와의 관계 |
| --- | --- |
| 지원자용 `GET /api/v2/recruiting/notices/open`, `/notices/closed` | 운영진 목록을 대신할 수 없습니다. 지부별 묶음, 학교 id, 마감 전 상태가 없습니다 |
| 지원자용 `GET /api/v2/recruiting/notices/{noticeId}` | 요청 2를 대신할 수 있는지 확인합니다 |
| 운영진용 모집 공고 목록, 마감, 삭제 | 없습니다. 요청 1, 3, 4로 새로 요청합니다 |
| 활동 파트별 커리큘럼 조회, 저장, 게시 | dev API에 있고 커리큘럼 화면이 연결합니다. 요청 5, 6은 이 API에 없는 정보입니다 |

## 요청 목록

| # | 화면 | 요청 | 상태 |
| --- | --- | --- | --- |
| 1 | 모집 목록 보기 | 운영진용 모집 공고 목록(지부별) | 요청 전 |
| 2 | 모집 목록 보기 | 운영진용 모집 공고 상세 | 요청 전 |
| 3 | 모집 목록 보기 | 모집 공고 마감 | 요청 전 |
| 4 | 모집 목록 보기 | 모집 공고 삭제 | 요청 전 |
| 5 | 커리큘럼 | 워크북 사용 여부 | 요청 전 |
| 6 | 커리큘럼 | 함께 편집 중인 운영진 | 요청 전 |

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
