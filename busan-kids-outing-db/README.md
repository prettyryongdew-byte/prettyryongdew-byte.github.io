# 부산·경남 아기랑 나들이 비교 DB (v2)

- 배포: https://prettyryongdew-byte.github.io/busan-kids-outing-db/
- 기준일: 2026-12-27
- 구성: 정적 HTML/CSS/JS + `data/places.json` + `affiliate-config.js` (빌드 도구·외부 CDN 없음)

## 무엇을 하나 (v2)
- 부산·경남(양산·울산·김해·창원·거제·통영·경주·제주 포함) 아기랑 나들이 **111곳**을 한 페이지에서 비교.
  - **`✓ 직접 다녀옴` 28곳** — 실제 방문 기록 근거. 한 줄 결론(`summary`)·방문 시점(`visitMeta`)·꿀팁 3줄(`tips`)·공개 후기 URL(`reviewUrl`, HTTP 200 확인 9편) 포함.
  - **`가볼 후보` 83곳** — 미방문. 확인된 기본 정보(주소·유모차·주차·요금 등)만 표시하고 결론·꿀팁은 비움.
- 방문 여부 토글 **`전체 / ✓ 직접 다녀옴만`**, 검색(장소명·키워드·꿀팁, 공백 AND), 지역 칩 8개, 조건 토글 7개(유료 체험·숙소 / 무료 / 유모차 OK / 주차 무료 / 반려견 OK / 실후기 있음 / ♥ 즐겨찾기).
- 카드 보기 ↔ 비교 표 보기 전환 (표: 장소·지역·유형·요금·유모차·주차·반려견·후기·예매).
- **장소별 상세 모달 + 고유 공유 URL `#p/{id}`** — 카드 제목·`상세·꿀팁`·표의 장소명을 누르면 열리고, 주소창의 해시로 바로 진입·뒤로 가기 지원.
  - 상세: 배지, 한 줄 결론, 방문 시점, 꿀팁 3줄, 기본 정보, 요금 메모, 예매·안내 링크(제휴/공식), 지도·후기 버튼, **`친구에게 공유하기`**(Web Share API → 불가·실패 시 클립보드 fallback), **`🔗 링크 복사`**, 공유 URL 표시, 토스트 `링크 복사됨`.
  - 예: `https://prettyryongdew-byte.github.io/busan-kids-outing-db/#p/p-ark-fruit` · `#p/geumsaem-museum`
- 하단 `📲 홈 화면에 추가하면 앱처럼 쓸 수 있어요` 안내.
- 즐겨찾기: `localStorage` 키 `busan-kids-outing-db-favs-v1`.
- 기본 정렬(priorityScore): **제휴(verified) 우선 → 유료 체험·숙소 → 실후기 → 가이드 → 직접 다녀옴 → 무료 실내 → 실외·공원 → 식당·카페**. 직접 다녀옴 카드는 상단 틸 바·배지·결론·방문 시점으로 눈에 띄게 표시.

## 데이터 원칙
- 출처: `downloads/20개월_쌍둥이_하원후_나들이_마스터북.md`(27곳), `memory/topics/family-outings/TOPIC.md`(다녀온 기록·후보), Google Drive `나만의_DB > 03_아이랑가볼만한곳`(42곳), `smart-kmom.tistory.com` 공개 글(HTTP 200: /58·/140·/143·/144·/145·/148·/150·/154·/174·/177), 트립노트 365·웜블랙 제주 원문·현주 님 직접 방문 메모(실방문 기록).
- 중복 장소는 1개로 병합. 확인되지 않은 값은 `미확인`, 요금을 모르면 `isPaid: null`.
- 가짜 후기·가격·시설·개월수 창작 없음. `visitMeta`는 **방문일 당시 개월수**.
- `reviewUrl`은 비로그인 HTTP 200 확인된 스마트케이맘 공개 글만. 예약 대기 글(/168·/171·/173·/175·/176 등)은 `reviewUrl: null` + `reviewPending: true` → 카드에 `후기 준비중`.
  - 공개 실후기 10곳(공개 글 9편): /177(정관박물관), /174(피아크·스완양분식), /144(보몽드), /145(빈우놀이터), /143(국립부산과학관), /140(아르떼 키즈파크 제주), /148(덕구온천), /150(키즈호텔 상상플레이), /154(경주 티엔다)
  - 가이드 4곳(/58): 부산시립미술관·낙동강하구에코센터·국립해양박물관·어린이창의교육관
- v2에서 실방문 4곳 추가: 금샘미술관(금정문화회관, /173 예약 2027-01-19), 제주 화조원(/175 예약 2027-01-20), 제주 돌코리숲(/176 예약 2027-01-20) — 세 곳은 공개 전이라 `reviewPending: true` · **정관박물관(/177 즉시 공개 2026-12-27 21:31, `reviewUrl` 연결)**.

## 제휴 구조 (`affiliate-config.js` 한 파일) — v2 `bookingLinks` 배열
```js
"busan-aquarium": {
  verified: true,                 // 제휴 링크가 하나라도 실제 검증됨(정렬 가중치용). 공식만 있으면 false
  bookingLinks: [
    { label: "[부산] 부산 아쿠아리움 입장권", url: "https://3ha.in/r/948932", verified: true, official: false, priceHint: "21,500원~", note: "..." },
    { label: "씨라이프 부산 아쿠아리움 공식 홈페이지", url: "https://www.visitsealife.com/busan/", verified: true, official: true, note: "공식 안내 · 제휴 아님" }
  ]
}
```
- **제휴 verified 9건 유지** — 세시간전 스튜디오(김현주3CM/Starter) 발급·클릭 검증 `https://3ha.in/r/…`(2026-11-24 8건 + 2026-12-04 링크프라이스 NOL 아르떼 키즈파크 1건).
  - 948951 기장 스카이라인 루지 / 948932 부산 아쿠아리움 / 948933 부산 롯데월드 / 948934 거제 파노라마 케이블카 / 948942 거제 오션스테이(여기어때) / 948936 제주 휴애리 / 948955 제주올패스 / 948939 제주 서귀포유람선 / 328087 NOL 아르떼 키즈파크
- **공식 안내(제휴 아님) 5건** — 2026-12-27 HTTP 200 확인: 씨라이프 부산(`visitsealife.com/busan/`), 롯데월드 어드벤처 부산(`adventure.lotteworld.com/busan/`), 국립부산과학관(`sciport.or.kr`), 소노호텔앤리조트(`sonohotelsresorts.com`, 소노캄 거제), 스파 해수랑(`spahaesurang.co.kr`). 버튼에 `공식 안내 (제휴 아님)`으로 표시, 제휴 정렬 가중치 없음.
- `verified: false` placeholder 21개 키 유지(bookingLinks: []). URL을 넣고 `verified: true`로 바꾸면 카드·표·상세에 자동 반영.
- 공정위 문구: 페이지 상단 고정 배너 + 제휴 CTA가 있는 카드/상세 + 푸터. `공식 안내` 버튼은 제휴 아님을 함께 명시.
- 스마트케이맘 블로그 본문은 건드리지 않음(본문 제휴 링크 0개 원칙 유지).

## 파일
- `index.html` — 페이지 (KPI 4칸·방문 여부 토글·모달·토스트·홈 화면 추가 안내)
- `styles.css` — 밝은 에디토리얼(아이보리/화이트 + 딥틸/세이지), 모바일 390px 우선 + v2 모달·배지·토스트
- `app.js` — 검색·필터·정렬·카드/표·즐겨찾기·상세 모달·해시 라우팅(`#p/{id}`)·공유/복사·bookingLinks
- `affiliate-config.js` — 제휴·공식 링크 단일 관리 (bookingLinks 배열)
- `data/places.json` — 111곳 (visited 28 / candidate 83)
- `build_data.py` — places.json 생성기 (원천 데이터·`v2_places.py` 수정 시 재실행)
- `v2_places.py` — v2 실방문 상세(conclusion·visitMeta·tips·reviewUrl) + 신규 실방문 4곳
- `HOW_TO_ADD.md` — 새 후기 1건 누적 템플릿(필드 설명)
- `test_ui.py` — dukpy DOM 스텁 검증(브라우저 없이 렌더·필터·모달·공유·토스트 수치 확인)
- `preview-390.html` — 모바일 390px iframe 미리보기(내부 확인용)

## 다음 고도화 과제
1. 예약 대기 후기(/168·/171·/173·/175·/176) 공개 후 `reviewUrl` 연결 + `reviewPending` 해제.
2. `affiliate-config.js` placeholder에 세시간전/여기어때/야놀자 제휴 URL 발급·검증 후 `verified: true` 전환.
3. 다녀온 새 나들이 추가(`HOW_TO_ADD.md` 템플릿), 가격·운영시간 변동 이력(확인일) 표시.
4. 필터 확장(수유실·기저귀교환대), 상세 모달 내 즐겨찾기 버튼.
