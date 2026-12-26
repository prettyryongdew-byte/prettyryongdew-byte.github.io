/*
 * 부산·경남 아기랑 나들이 비교 DB — 제휴 링크 설정 (단일 관리 파일)
 * ---------------------------------------------------------------
 * verified: true  → 카드·표에 "제휴 예매" CTA가 자동으로 나타납니다. (실제 발급·클릭 검증된 링크만)
 * verified: false → url 이 비어 있는 동안은 CTA가 숨겨지고, 네이버 검색/지도 링크만 보입니다.
 *                   나중에 url 만 붙여 넣고 verified: true 로 바꾸면 그 키를 쓰는 모든 카드에 자동 반영됩니다.
 *
 * 출처: 세시간전 스튜디오(김현주3CM / Starter)에서 발급·클릭 검증한 링크(3ha.in/r/…) 9건.
 *   - 2026-11-24 발급 8건(948951·948932·948933·948934·948942·948936·948955·948939),
 *   - 2026-12-04 링크프라이스 경유 NOL 아르떼 키즈파크 1건(328087).
 * 공정위 표시광고법상 경제적 이해관계 문구는 페이지 상단 고정 배너 + 제휴 CTA가 보이는 카드/하단에 표시됩니다.
 */
window.AFFILIATE_CONFIG = {
  asOf: "2026-12-27",
  network: "세시간전(3hoursahead) · 링크프라이스(NOL)",
  disclosure:
    "이 페이지의 일부 예매·숙소 링크는 제휴(세시간전 등) 링크로, 이용 시 일정 수수료를 제공받을 수 있습니다. 구매자가 지불하는 가격에는 영향을 주지 않습니다.",
  cardDisclosure: "이 카드의 예매 링크는 제휴 링크입니다 — 이용 시 일정 수수료를 제공받을 수 있습니다.",
  links: {
    /* ── verified: true (실제 발급·클릭 검증 완료) ─────────────────────── */
    "skyline-luge": {
      verified: true,
      url: "https://3ha.in/r/948951",
      label: "[부산] 기장 스카이라인 루지 이용권",
      priceHint: "39,000원~",
      note: "방문 2일 전까지 구매 필수(당일 사용 불가)"
    },
    "busan-aquarium": {
      verified: true,
      url: "https://3ha.in/r/948932",
      label: "[부산] 부산 아쿠아리움 입장권",
      priceHint: "21,500원~",
      note: "당일 구매·당일 사용 불가(D-1 23:59까지 취소 가능)"
    },
    "lotte-world-busan": {
      verified: true,
      url: "https://3ha.in/r/948933",
      label: "[QR바로입장] 부산 롯데월드 자유이용권",
      priceHint: "",
      note: "종일권·오후권·야간권"
    },
    "geoje-panorama": {
      verified: true,
      url: "https://3ha.in/r/948934",
      label: "거제 파노라마 케이블카",
      priceHint: "",
      note: "마이리얼트립 상품 연결 확인"
    },
    "geoje-oceanstay": {
      verified: true,
      url: "https://3ha.in/r/948942",
      label: "거제 오션스테이펜션 (여기어때)",
      priceHint: "",
      note: "여기어때 숙소 연결 확인"
    },
    "jeju-hueree": {
      verified: true,
      url: "https://3ha.in/r/948936",
      label: "제주 휴애리 입장권",
      priceHint: "",
      note: "제주올패스 포함 대상"
    },
    "jeju-allpass": {
      verified: true,
      url: "https://3ha.in/r/948955",
      label: "제주올패스 이용권",
      priceHint: "",
      note: "휴애리·항공우주박물관·세계자동차&피아노박물관 포함(보롬왓 미포함)"
    },
    "seogwipo-cruise": {
      verified: true,
      url: "https://3ha.in/r/948939",
      label: "제주 서귀포유람선",
      priceHint: "",
      note: "마이리얼트립 상품 연결 확인"
    },
    "nol-arte-kidspark": {
      verified: true,
      url: "https://3ha.in/r/328087",
      label: "NOL 아르떼 키즈파크 (제주)",
      priceHint: "",
      note: "링크프라이스 경유 야놀자(NOL) 레저 상품 연결 확인"
    },

    /* ── verified: false (제휴 미발급 — url을 붙여 넣고 verified를 true로 바꾸면 자동 활성화) ── */
    "p-ark-fruit": { verified: false, url: "", label: "영도 피아크 전시 입장권", priceHint: "", note: "공식 예매처 확인 필요" },
    "national-busan-science-museum": { verified: false, url: "", label: "국립부산과학관 입장권", priceHint: "", note: "공식 온라인매표소" },
    "gyeongju-tienda": { verified: false, url: "", label: "경주 티엔다 키즈풀빌라", priceHint: "", note: "숙소 공식 예약" },
    "uljin-deokgu-spa": { verified: false, url: "", label: "덕구온천 콘도 패밀리 스파", priceHint: "", note: "호텔 공식 예약" },
    "ulsan-sangsangplay": { verified: false, url: "", label: "키즈호텔 상상플레이 등억점", priceHint: "", note: "숙소 공식 예약" },
    "sono-calm-geoje": { verified: false, url: "", label: "소노캄 거제", priceHint: "", note: "소노 공식 홈페이지 예약만 사내 규정 인정" },
    "hanwha-bellvista": { verified: false, url: "", label: "한화리조트 거제 벨버디어", priceHint: "", note: "한화 공식 예약" },
    "gyeongju-hilton": { verified: false, url: "", label: "경주 힐튼호텔", priceHint: "", note: "힐튼 공식 예약" },
    "stay-objet": { verified: false, url: "", label: "경주 스테이 오브제", priceHint: "", note: "숙소 공식 예약" },
    "ulsan-amethyst-cave": { verified: false, url: "", label: "울산 자수정동굴나라 입장권", priceHint: "", note: "와그·NOL 패키지 12,900원~ 확인" },
    "gimhae-gaya-theme": { verified: false, url: "", label: "김해 가야테마파크", priceHint: "", note: "공식 예매" },
    "gyeongju-samguk-yusa": { verified: false, url: "", label: "삼국유사테마파크", priceHint: "", note: "공식 예매" },
    "gyeongju-cosmic-resort": { verified: false, url: "", label: "코스믹 리조트", priceHint: "", note: "공식 예매" },
    "gyeongju-expo-park": { verified: false, url: "", label: "경주 엑스포대공원", priceHint: "", note: "공식 예매" },
    "myeongji-lalazoo": { verified: false, url: "", label: "라라쥬 실내동물원", priceHint: "", note: "공식 예매" },
    "geoje-seaworld": { verified: false, url: "", label: "거제씨월드", priceHint: "", note: "온라인 사전예매" },
    "jangyu-spaland": { verified: false, url: "", label: "장유스파랜드 가족탕", priceHint: "", note: "전화 예약" },
    "yangsan-movie-factory": { verified: false, url: "", label: "양산 영화공장", priceHint: "", note: "공식 예약" },
    "binwoo-playground": { verified: false, url: "", label: "빈우놀이터 대관", priceHint: "", note: "대관 예약" },
    "songdo-spa-haesurang": { verified: false, url: "", label: "송도 스파 해수랑 패밀리룸", priceHint: "", note: "전화 예약" },
    "geoje-jungledome": { verified: false, url: "", label: "거제 정글돔", priceHint: "", note: "마이리얼트립 입점 상품 없음" }
  }
};
