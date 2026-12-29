/*
 * 부산·경남 아기랑 나들이 비교 DB — 제휴·예약 링크 설정 (단일 관리 파일) · v2
 * ---------------------------------------------------------------------------
 * v2 구조: 항목마다 `bookingLinks: [{ label, url, verified, official, priceHint, note }]` 배열.
 *   - bookingLinks[].verified: true  → 그 링크가 실제 발급·확인된 주소라서 버튼으로 노출.
 *   - bookingLinks[].official: true  → "공식 안내 (제휴 아님)" 버튼으로 노출. 제휴 수수료와 무관.
 *   - official: false               → "제휴 예매" 버튼(공정위 문구 동반).
 *   - 배열이 비어 있으면 카드·표에는 지도/후기/검색 링크만 보인다.
 * 항목 최상위 `verified: true`는 **제휴 링크가 하나라도 실제 검증됐다**는 뜻이며
 * 기본 정렬(priorityScore)의 제휴 우선 가중치에만 쓰인다. 공식 안내만 있는 곳은 verified: false.
 *
 * 출처: 세시간전 스튜디오(김현주3CM / Starter)에서 발급·클릭 검증한 링크(3ha.in/r/…) 9건.
 *   - 2026-11-24 발급 8건(948951·948932·948933·948934·948942·948936·948955·948939),
 *   - 2026-12-04 링크프라이스 경유 NOL 아르떼 키즈파크 1건(328087).
 * 공식 안내 링크(2026-12-30 재확인 HTTP 200): 씨라이프 부산·롯데월드 어드벤처 부산·
 *   국립부산과학관·소노호텔앤리조트(소노캄 거제)·스파 해수랑. 제휴 3ha.in/r/ 9건도 2026-12-30 302 정상 확인.
 * 공정위 표시광고법상 경제적 이해관계 문구는 페이지 상단 고정 배너 + 제휴 CTA가 보이는 카드/상세/하단에 표시된다.
 */
window.AFFILIATE_CONFIG = {
  asOf: "2026-12-30",
  network: "세시간전(3hoursahead) · 링크프라이스(NOL)",
  disclosure:
    "이 페이지의 일부 예매·숙소 링크는 제휴(세시간전 등) 링크로, 이용 시 일정 수수료를 제공받을 수 있습니다. 구매자가 지불하는 가격에는 영향을 주지 않습니다.",
  cardDisclosure: "이 카드의 예매 링크는 제휴 링크입니다 — 이용 시 일정 수수료를 제공받을 수 있습니다.",
  officialNote: "‘공식 안내 (제휴 아님)’ 버튼은 제휴 링크가 아닙니다. 수수료를 받지 않습니다.",
  links: {
    /* ── 제휴 verified + 공식 안내 병행 ─────────────────────────────────── */
    "busan-aquarium": {
      verified: true,
      label: "[부산] 부산 아쿠아리움 입장권",
      bookingLinks: [
        { label: "[부산] 부산 아쿠아리움 입장권", url: "https://3ha.in/r/948932", verified: true, official: false, priceHint: "21,500원~", note: "당일 구매·당일 사용 불가(D-1 23:59까지 취소 가능)" },
        { label: "씨라이프 부산 아쿠아리움 공식 홈페이지", url: "https://www.visitsealife.com/busan/", verified: true, official: true, priceHint: "", note: "공식 안내 · 제휴 아님" }
      ]
    },
    "lotte-world-busan": {
      verified: true,
      label: "[QR바로입장] 부산 롯데월드 자유이용권",
      bookingLinks: [
        { label: "[QR바로입장] 부산 롯데월드 자유이용권", url: "https://3ha.in/r/948933", verified: true, official: false, priceHint: "", note: "종일권·오후권·야간권" },
        { label: "롯데월드 어드벤처 부산 공식 홈페이지", url: "https://adventure.lotteworld.com/busan/", verified: true, official: true, priceHint: "", note: "공식 안내 · 제휴 아님" }
      ]
    },

    /* ── 제휴 verified (세시간전·링크프라이스 발급 확인) ─────────────────── */
    "skyline-luge": {
      verified: true,
      label: "[부산] 기장 스카이라인 루지 이용권",
      bookingLinks: [
        { label: "[부산] 기장 스카이라인 루지 이용권", url: "https://3ha.in/r/948951", verified: true, official: false, priceHint: "39,000원~", note: "방문 2일 전까지 구매 필수(당일 사용 불가)" }
      ]
    },
    "geoje-panorama": {
      verified: true,
      label: "거제 파노라마 케이블카",
      bookingLinks: [
        { label: "거제 파노라마 케이블카", url: "https://3ha.in/r/948934", verified: true, official: false, priceHint: "", note: "마이리얼트립 상품 연결 확인" }
      ]
    },
    "geoje-oceanstay": {
      verified: true,
      label: "거제 오션스테이펜션 (여기어때)",
      bookingLinks: [
        { label: "거제 오션스테이펜션 (여기어때)", url: "https://3ha.in/r/948942", verified: true, official: false, priceHint: "", note: "여기어때 숙소 연결 확인" }
      ]
    },
    "jeju-hueree": {
      verified: true,
      label: "제주 휴애리 입장권",
      bookingLinks: [
        { label: "제주 휴애리 입장권", url: "https://3ha.in/r/948936", verified: true, official: false, priceHint: "", note: "제주올패스 포함 대상" }
      ]
    },
    "jeju-allpass": {
      verified: true,
      label: "제주올패스 이용권",
      bookingLinks: [
        { label: "제주올패스 이용권", url: "https://3ha.in/r/948955", verified: true, official: false, priceHint: "", note: "휴애리·항공우주박물관·세계자동차&피아노박물관 포함(보롬왓 미포함)" }
      ]
    },
    "seogwipo-cruise": {
      verified: true,
      label: "제주 서귀포유람선",
      bookingLinks: [
        { label: "제주 서귀포유람선", url: "https://3ha.in/r/948939", verified: true, official: false, priceHint: "", note: "마이리얼트립 상품 연결 확인" }
      ]
    },
    "nol-arte-kidspark": {
      verified: true,
      label: "NOL 아르떼 키즈파크 (제주)",
      bookingLinks: [
        { label: "NOL 아르떼 키즈파크 (제주)", url: "https://3ha.in/r/328087", verified: true, official: false, priceHint: "", note: "링크프라이스 경유 야놀자(NOL) 레저 상품 연결 확인" }
      ]
    },

    /* ── 제휴 미발급 + 공식 안내만 있는 곳 (verified: false 유지) ──────────── */
    "national-busan-science-museum": {
      verified: false,
      label: "국립부산과학관 입장권",
      note: "공식 온라인매표소",
      bookingLinks: [
        { label: "국립부산과학관 공식 누리집", url: "https://www.sciport.or.kr/", verified: true, official: true, priceHint: "", note: "공식 안내 · 제휴 아님" }
      ]
    },
    "sono-calm-geoje": {
      verified: false,
      label: "소노캄 거제",
      note: "소노 공식 홈페이지 예약만 사내 규정 인정",
      bookingLinks: [
        { label: "소노호텔앤리조트 공식 홈페이지 (소노캄 거제)", url: "https://www.sonohotelsresorts.com/", verified: true, official: true, priceHint: "", note: "공식 안내 · 제휴 아님 · 사내 규정상 공식 홈페이지 예약만 인정" }
      ]
    },
    "songdo-spa-haesurang": {
      verified: false,
      label: "송도 스파 해수랑 패밀리룸",
      note: "전화 예약",
      bookingLinks: [
        { label: "스파 해수랑 공식 홈페이지", url: "https://www.spahaesurang.co.kr/", verified: true, official: true, priceHint: "", note: "공식 안내 · 제휴 아님" }
      ]
    },

    /* ── 제휴 미발급 placeholder — url을 bookingLinks에 넣고 verified: true로 바꾸면 자동 활성화 ── */
    "p-ark-fruit": { verified: false, label: "영도 피아크 전시 입장권", note: "공식 예매처 확인 필요", bookingLinks: [] },
    "gyeongju-tienda": { verified: false, label: "경주 티엔다 키즈풀빌라", note: "숙소 공식 예약", bookingLinks: [] },
    "uljin-deokgu-spa": { verified: false, label: "덕구온천 콘도 패밀리 스파", note: "호텔 공식 예약", bookingLinks: [] },
    "ulsan-sangsangplay": { verified: false, label: "키즈호텔 상상플레이 등억점", note: "숙소 공식 예약", bookingLinks: [] },
    "hanwha-bellvista": { verified: false, label: "한화리조트 거제 벨버디어", note: "한화 공식 예약", bookingLinks: [] },
    "gyeongju-hilton": { verified: false, label: "경주 힐튼호텔", note: "힐튼 공식 예약", bookingLinks: [] },
    "stay-objet": { verified: false, label: "경주 스테이 오브제", note: "숙소 공식 예약", bookingLinks: [] },
    "ulsan-amethyst-cave": { verified: false, label: "울산 자수정동굴나라 입장권", note: "와그·NOL 패키지 12,900원~ 확인", bookingLinks: [] },
    "gimhae-gaya-theme": { verified: false, label: "김해 가야테마파크", note: "공식 예매", bookingLinks: [] },
    "gyeongju-samguk-yusa": { verified: false, label: "삼국유사테마파크", note: "공식 예매", bookingLinks: [] },
    "gyeongju-cosmic-resort": { verified: false, label: "코스믹 리조트", note: "공식 예매", bookingLinks: [] },
    "gyeongju-expo-park": { verified: false, label: "경주 엑스포대공원", note: "공식 예매", bookingLinks: [] },
    "myeongji-lalazoo": { verified: false, label: "라라쥬 실내동물원", note: "공식 예매", bookingLinks: [] },
    "geoje-seaworld": { verified: false, label: "거제씨월드", note: "온라인 사전예매", bookingLinks: [] },
    "jangyu-spaland": { verified: false, label: "장유스파랜드 가족탕", note: "전화 예약", bookingLinks: [] },
    "yangsan-movie-factory": { verified: false, label: "양산 영화공장", note: "공식 예약", bookingLinks: [] },
    "binwoo-playground": { verified: false, label: "빈우놀이터 대관", note: "대관 예약", bookingLinks: [] },
    "geoje-jungledome": { verified: false, label: "거제 정글돔", note: "마이리얼트립 입점 상품 없음", bookingLinks: [] }
  }
};
