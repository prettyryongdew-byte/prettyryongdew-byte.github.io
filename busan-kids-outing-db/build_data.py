#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
부산·경남 아기랑 나들이 비교 DB — places.json 생성기
출처: downloads/20개월_쌍둥이_하원후_나들이_마스터북.md (27곳),
      memory/topics/family-outings/TOPIC.md (다녀온 기록·후보),
      Google Drive 나만의_DB > 03_아이랑가볼만한곳 (42곳),
      smart-kmom.tistory.com 공개 글 (HTTP 200 확인: 58·140·143·144·145·148·150·152·154·156·174·177)
원칙: 확인되지 않은 값은 미확인/null. 가짜 후기·가격 창작 금지.
v2.1(2026-12-28): v2_places.V21_OVERRIDES/V21_FACILITIES/V21_MARKET — 수유실·기저귀교환대(개별 확인된 곳만)·참고 시세·최신 가격.
v2.2(2026-12-29): v2_places.V22_FACILITIES — TourAPI·부산시 공식·공공데이터포털로 1차 확인된 9곳의 수유실·기저귀교환대 추가.
v2.3(2026-12-30): v2_places.V23_FACILITIES·V23_OVERRIDES — /158 울진 왕피천공원·후보 3곳 추가, /159 거제 후기 연결, 수유실·기저귀교환대 11곳 추가.
v2.4(2026-12-31): v2_places.V24_OVERRIDES·V24_FACILITIES — /160 통도사 서운암 후기 연결·주소/요금 메모 최신화, 1차 출처로 확인된 수유실·기저귀교환대 8곳 추가.
v2.5(2027-01-01): v2_places.V25_OVERRIDES·V25_FACILITIES — /162 송도 스파 해수랑 후기 연결·요금/운영 메모 최신화, 1차 출처로 확인된 수유실·기저귀교환대 10곳 추가.
v2.6(2027-01-02): v2_places.V26_OVERRIDES·V26_FACILITIES — 부산수산자원연구소 주소 보강, 1차 출처로 확인된 수유실·기저귀교환대 12곳 추가.
"""
import json, urllib.parse, os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import v2_places  # noqa: E402  (v2: 실방문 상세·공유 후기 URL·신규 실방문 3곳)

OUT = os.path.join(os.path.dirname(__file__), "data", "places.json")

SMK = "https://smart-kmom.tistory.com/"

def kakao(q):
    return "https://map.kakao.com/link/search/" + urllib.parse.quote(q)

# affiliate-config.js와 중복되지 않게 키만 여기서 정의 (verified 여부는 build에서 affiliate-config.js 파싱)
P = []  # list of dicts

def add(**kw):
    P.append(kw)

# ---------------------------------------------------------------
# 1) 마스터북 27곳 (모두 유모차 2대 동시 진입 가능 → stroller 가능, ageFit 두 돌 추천)
MK = dict(stroller="가능", ageFit="두 돌 추천", source="마스터북(2026-11)", visited=False)

add(id="oncheoncheon", name="온천천 시민공원 (장전~부산대)", region="부산 금정·동래", type="실외·공원", isPaid=False,
    parking="유료", pet="가능", priceNote="무료 · 온천장역 공영주차장(유료)",
    summary="자택 코앞 평지 우레탄 로드. 유모차 2대 나란히 밀기 최적, 애견동반 산책 코스.", **MK)
add(id="geumjeong-library", name="금정도서관 들락날락 & 유아실", address="금정구 청룡동 11-1", region="부산 금정·동래", type="무료 실내", isPaid=False,
    parking="무료", pet="미확인", priceNote="무료 · 도서관 전용 주차장(무료)",
    summary="신발 벗고 들어가는 보드북 코너. 수유실·유아 화장실 완비.", **MK)
add(id="geumjeong-office-remak", name="금정구청 1층 들락날락", address="금정구 중앙대로 1777", region="부산 금정·동래", type="무료 실내", isPaid=False,
    parking="미확인", pet="미확인", priceNote="평일 09~18시 무료 개방 · 구청 지하주차장",
    summary="EBS 미디어아트와 안전 매트 쉼터. 도보권 초근접 실내.", **MK)
add(id="geumgang-park", name="금강공원 초입 무장애 나눔길", region="부산 금정·동래", type="실외·공원", isPaid=False,
    parking="유료", pet="미확인", priceNote="무료 · 공영주차장 완비",
    summary="울창한 소나무 숲속 완만한 목재 데크로드. 피톤치드 힐링 코스.", **MK)
add(id="spo1-park", name="스포원파크 금정체육공원", region="부산 금정·동래", type="실외·공원", isPaid=False,
    parking="무료", pet="미확인", priceNote="무료 · 광활한 무료 주차장",
    summary="차 없는 초대형 평지 광장과 잔디밭. 아기들이 넘어져도 안심.", **MK)
add(id="dusil-park", name="구서동 두실 평지 어린이공원", region="부산 금정·동래", type="실외·공원", isPaid=False,
    parking="미확인", pet="미확인", priceNote="무료 · 인근 골목/공영주차",
    summary="언덕 없는 완전 평지 놀이터. 낮은 미끄럼틀과 그네.", **MK)
add(id="mandeok-ginkgo", name="만덕 은행나무숲 평지 숲길", region="부산 기타", type="실외·공원", isPaid=False,
    parking="미확인", pet="미확인", priceNote="무료",
    summary="노란 단풍길과 완만한 평지 데크. 산성터널 통과 직후.", **MK)
add(id="geumjeongsanseong-herb", name="금정산성 허브랑야생화 광장", region="부산 금정·동래", type="실외·공원", isPaid=False,
    parking="미확인", pet="미확인", priceNote="무료 · 자체 주차장",
    summary="산성마을 안쪽 조용한 평지 잔디마당과 허브 산책로.", **MK)
add(id="busan-library-kkumtteurak", name="부산도서관 '꿈뜨락' 유아실", region="부산 기타", type="무료 실내", isPaid=False,
    parking="미확인", pet="미확인", priceNote="무료 / 자유 입장",
    summary="지하 1층 신발 벗는 온돌 매트룸. 기어다니기 좋은 따뜻한 유아실.", **MK)
add(id="children-creative-edu", name="부산광역시교육청 어린이창의교육관", region="부산 기타", type="무료 실내", isPaid=False,
    parking="유료", pet="미확인", priceNote="전시관 100% 무료 · 사전 예약 추천 · 어린이대공원 공영주차장 10분당 300원",
    summary="영유아 촉감 놀이터·볼풀장·수유실. 10층 전망대, 동절기 09:30~16:30.", **MK, blogUrl=SMK+"58", blogLabel="스마트케이맘 5곳 가이드", reviewStatus="가이드")
add(id="national-fisheries-museum", name="국립수산과학관", region="부산 기장·해운대", type="무료 실내", isPaid=False,
    parking="무료", pet="미확인", priceNote="관람료·주차료 무료 · 월 휴무",
    summary="수족관 터널과 바다 터치풀. 전 층 완만한 실내 슬로프로 유모차 직결.", **MK)
add(id="national-busan-science-museum", name="국립부산과학관 (새싹누리관·꼬마기차)", region="부산 기장·해운대", type="유료 체험·전시", isPaid=True,
    parking="유료", pet="미확인", priceNote="상설전시관 성인 3,000원·7세 미만 무료 / 새싹누리관 1인 1,000원(13개월~6세) / 주차 1일 2,000원 · 꼬마기차는 12월 말까지 공사, 2027년 1월 재개장 예정",
    summary="부산 최고의 영유아 실내 과학놀이터. 22개월 쌍둥이·성인 둘이면 입장료 1만 원.", stroller="가능", ageFit="두 돌 추천", source="마스터북(2026-11)+스마트케이맘 후기", blogUrl=SMK+"143", blogLabel="스마트케이맘 후기 (2026-12-19)", reviewStatus="실후기", visited=True)
add(id="f1963", name="F1963 & 현대 모터스튜디오", region="부산 기장·해운대", type="무료 실내", isPaid=False,
    parking="미확인", pet="미확인", priceNote="무료(식음료 별도) · 지하주차장 엘리베이터 직결",
    summary="전 층 실내 평지와 예스24 유아 동화 코너. 비 오는 날 대안.", **MK)
add(id="national-maritime-museum", name="국립해양박물관 어린이박물관", address="영도구 동삼동", region="부산 영도·남구", type="무료 실내", isPaid=False,
    parking="유료", pet="미확인", priceNote="일반 전시 무료(4D영상관 5,000원) · 주차 첫 3시간 2,000원 · 월 휴관 · 피딩쇼 11:30",
    summary="1층 실내 키즈 해양체험관·대형 수족관·미니 잠수함. 유모차 대여·수유실 있음.", **MK, blogUrl=SMK+"58", blogLabel="스마트케이맘 5곳 가이드", reviewStatus="가이드")
add(id="busan-moca-bookforest", name="부산현대미술관 '책그림섬'", region="부산 기타", type="무료 실내", isPaid=False,
    parking="미확인", pet="미확인", priceNote="무료(온라인 예약)",
    summary="지하 1층 동화책 숲속 놀이터. 미디어아트와 유아 빈백 소파.", **MK)
add(id="busan-modern-history", name="부산근현대역사관 별관", region="부산 기타", type="무료 실내", isPaid=False,
    parking="미확인", pet="미확인", priceNote="무료",
    summary="구 한국은행 아치형 실내 문화공간. 1층 유아 그림책 공간과 평지 동선.", **MK)
add(id="busan-citizens-park", name="부산시민공원", region="부산 기타", type="실외·공원", isPaid=False,
    parking="미확인", pet="미확인", priceNote="무료 · 지하/야외 대형 주차장",
    summary="부산 최고 평지 공원. 뽀로로 도서관, 자연 모래놀이터, 잔디밭.", **MK)
add(id="hwamyeong-eco-park", name="화명생태공원 연꽃습지", region="부산 기타", type="실외·공원", isPaid=False,
    parking="미확인", pet="미확인", priceNote="무료 · 생태공원 P1~P3 주차장",
    summary="완벽한 무장애 목재 데크로드. 가을 갈대와 연꽃습지 유모차 로드.", **MK)
add(id="hwamyeong-arboretum", name="화명수목원 평지 숲길", region="부산 기타", type="실외·공원", isPaid=False,
    parking="무료", pet="미확인", priceNote="무료 · 수목원 무료 주차장",
    summary="입구부터 온실까지 이어지는 무장애 평지 숲길.", **MK)
add(id="apec-naru-park", name="해운대 APEC나루공원", region="부산 기장·해운대", type="실외·공원", isPaid=False,
    parking="유료", pet="미확인", priceNote="무료 · 나루공원 공영주차장",
    summary="수영강변을 따라 끝없이 펼쳐진 평지 우레탄길. 자전거길 분리.", **MK)
add(id="samnak-eco-park", name="삼락생태공원 갈대 산책로", region="부산 기타", type="실외·공원", isPaid=False,
    parking="무료", pet="미확인", priceNote="무료 · 무료 주차장 완비",
    summary="가을 은빛 억새밭 사이로 난 평지길과 넓은 잔디마당.", **MK)
add(id="hoedong-reservoir", name="회동수원지 땅뫼산 황토숲길", region="부산 금정·동래", type="실외·공원", isPaid=False,
    parking="유료", pet="가능", priceNote="무료 · 오륜대 공영주차장",
    summary="호수를 바라보며 걷는 편백숲 평지 데크. 애견동반 산책 코스.", **MK)
add(id="eulsukdo-bird-park", name="을숙도 철새공원 피크닉광장", region="부산 기타", type="실외·공원", isPaid=False,
    parking="유료", pet="미확인", priceNote="무료 · 야외 주차장(저렴)",
    summary="광활한 잔디밭과 핑크뮬리 군락지. 돗자리 펴고 뛰놀기 좋은 곳.", **MK)
add(id="dongnae-eupseong", name="동래읍성 북문광장 숲길", region="부산 금정·동래", type="실외·공원", isPaid=False,
    parking="미확인", pet="미확인", priceNote="무료 · 읍성 역사관 주차장",
    summary="성곽길 초입 평지 잔디마당과 무장애 데크 쉼터.", **MK)
add(id="jukeong-dream-set", name="기장 죽성드림세트장 해안데크", region="부산 기장·해운대", type="실외·공원", isPaid=False,
    parking="유료", pet="미확인", priceNote="무료 · 세트장 앞 공영주차장",
    summary="푸른 동해 바다 바로 위로 이어진 완만한 무장애 목재 데크길.", **MK)
add(id="ananti-cove-walk", name="기장 아난티 코브 해안산책로", region="부산 기장·해운대", type="실외·공원", isPaid=False,
    parking="미확인", pet="미확인", priceNote="무료 · 힐튼/아난티 주차장",
    summary="호텔 앞 바다 산책로. 카페·서점·넓은 잔디광장 연계.", **MK)
add(id="dadaepo-gouni-trail", name="다대포 고우니 생태길", region="부산 기타", type="실외·공원", isPaid=False,
    parking="유료", pet="미확인", priceNote="무료 · 공영주차장 완비",
    summary="백사장 위로 길게 뻗은 바다 위 목재 데크로드. 낙조 뷰.", **MK)

# ---------------------------------------------------------------
# 2) 다녀온 기록·후보 (TOPIC.md, 2026-11~12)
add(id="busan-museum", name="부산박물관", region="부산 영도·남구", type="무료 실내", isPaid=False,
    stroller="미확인", parking="미확인", pet="미확인", ageFit="두 돌 추천", priceNote="무료",
    summary="11-15 방문. 귀가길 공원칼국수와 묶은 나들이. (2026-11-15 방문)", source="TOPIC 다녀온 기록", visited=True)
add(id="haeundae-aquarium", name="해운대 아쿠아리움 (씨라이프)", region="부산 기장·해운대", type="유료 체험·전시", isPaid=True,
    stroller="미확인", parking="미확인", pet="미확인", ageFit="두 돌 추천",
    priceNote="36개월 미만 무료(등본 지참) · 주말 당일권은 온라인 할인 없어 현장 발권(11-7 방문 기준)",
    summary="11-07 방문. 주말 당일권은 온라인 할인 없어 현장 발권이 편했던 곳.", source="TOPIC 다녀온 기록", visited=True, affiliateKey="busan-aquarium")
add(id="lotte-world-busan", name="롯데월드 어드벤처 부산", region="부산 기장·해운대", type="유료 체험·전시", isPaid=True,
    stroller="미확인", parking="미확인", pet="미확인", ageFit="미확인", priceNote="제휴 자유이용권 링크 확인(가격 미확인)",
    summary="기장 오시리아. 세시간전 제휴 [QR바로입장] 자유이용권 링크 확인됨.", source="세시간전 제휴 확인", visited=False, affiliateKey="lotte-world-busan")
add(id="skyline-luge", name="기장 스카이라인 루지", region="부산 기장·해운대", type="유료 체험·전시", isPaid=True,
    stroller="미확인", parking="미확인", pet="미확인", ageFit="미확인",
    priceNote="제휴 이용권 39,000원~ · 방문 2일 전까지 구매 필수(당일 사용 불가)",
    summary="기장 오시리아. 세시간전 제휴 이용권 링크 확인됨(즉시확정).", source="세시간전 제휴 확인", visited=False, affiliateKey="skyline-luge")
add(id="geoje-panorama", name="거제 파노라마 케이블카", region="거제·통영", type="유료 체험·전시", isPaid=True,
    stroller="미확인", parking="미확인", pet="미확인", ageFit="두 돌 추천",
    priceNote="오션스테이 투숙객 제휴 할인(1인 3,000원) · 제휴 케이블카 링크 확인",
    summary="11-09 방문. 거제 오션스테이 숙소 제휴 할인과 함께 이용.", source="TOPIC 다녀온 기록", visited=True, affiliateKey="geoje-panorama", reviewPending=True)
add(id="geoje-oceanstay", name="거제 오션스테이 401호", region="거제·통영", type="숙소·리조트", isPaid=True,
    stroller="미확인", parking="미확인", pet="가능", ageFit="두 돌 추천",
    priceNote="복층 독채 50평형(165.3㎡)·기준 6인·최대 14인·침실 4·욕실 3 · 추가 1인(36개월 이상) 20,000원 · 여기어때 제휴 링크 확인",
    summary="11-08~09 숙박. 유아 비품·키즈룸, 파노라마 케이블카 숙소 제휴 할인, 테라스 바비큐.", source="TOPIC 다녀온 기록", visited=True, affiliateKey="geoje-oceanstay", reviewPending=True)
add(id="geoje-jungledome", name="거제 정글돔", region="거제·통영", type="유료 체험·전시", isPaid=True,
    stroller="미확인", parking="미확인", pet="미확인", ageFit="두 돌 추천", priceNote="요금 미확인 · 마이리얼트립 입점 상품 없음",
    summary="11-09 방문. 실내 정글돔 나들이.", source="TOPIC 다녀온 기록", visited=True)
add(id="tongdosa-seounam", name="양산 통도사 서운암", region="양산·울산", type="실외·공원", isPaid=False,
    stroller="일부", parking="유료", pet="미확인", ageFit="두 돌 추천",
    priceNote="입장료 무료 · 주차비 6,000원 · 계단 5분",
    summary="11-18 방문. 부모님 모시고 차로 주차장까지 — 계단 5분, 16만 도자대장경.", source="TOPIC 다녀온 기록", visited=True, reviewPending=True)
add(id="cheolma-ondangol", name="철마 온당골", region="부산 기장·해운대", type="식당·카페", isPaid=True,
    stroller="미확인", parking="미확인", pet="미확인", ageFit="두 돌 추천",
    priceNote="서울식 불고기 23,500원 · 향미 솥밥 3,000원 · 주말 1시간 30분 대기, 평일 11시 직후 착석",
    summary="11-24 평일 방문. 서울식 불고기+솥밥, 육수·야채 리필.", source="TOPIC 다녀온 기록", visited=True, reviewPending=True)
add(id="songdo-spa-haesurang", name="송도 스파 해수랑 (패밀리룸)", region="부산 기타", type="유료 체험·전시", isPaid=True,
    stroller="미확인", parking="미확인", pet="미확인", ageFit="두 돌 추천",
    priceNote="패밀리룸 3시간 주말 100,000원(21개월 기준 후기) · 09:30 입실",
    summary="11-29 방문. 남항대교 뷰 패밀리룸, 얕은 단차의 가족탕.", source="TOPIC 다녀온 기록", visited=True, reviewPending=True)
add(id="look-at-the-barista", name="송정 룩앳더바리스타 신관", region="부산 기장·해운대", type="식당·카페", isPaid=True,
    stroller="미확인", parking="무료", pet="가능", ageFit="두 돌 추천",
    priceNote="아메리카노 5,000원 · 주차 2시간 무료 · 1층만 반려동물 동반",
    summary="11-30 방문. 구덕포 오션뷰 카페, 평일 오전 동부산 롯데 가기 전 들르기 좋음.", source="TOPIC 다녀온 기록", visited=True, reviewPending=True)
add(id="gowajeong-gijang", name="고와정 기장본점", region="부산 기장·해운대", type="식당·카페", isPaid=True,
    stroller="미확인", parking="무료", pet="미확인", ageFit="두 돌 추천",
    priceNote="상차림비 5,000원 · 초등학생 3,000원 · 11:30 오픈 · 무료 주차",
    summary="11-30 방문. 평일 점심 예약하고 고른 와규·소고기짜파게티.", source="TOPIC 다녀온 기록", visited=True, reviewPending=True)
add(id="hwagahwa-galbi", name="구서동 가화숯불생갈비", region="부산 금정·동래", type="식당·카페", isPaid=True,
    stroller="미확인", parking="미확인", pet="미확인", ageFit="두 돌 추천", priceNote="요금 미확인",
    summary="12-24 재방문한 동네 숯불생갈비.", source="TOPIC 다녀온 기록", visited=True, reviewPending=True)
add(id="eonnyang-jinmi", name="언양진미불고기", region="양산·울산", type="식당·카페", isPaid=True,
    stroller="미확인", parking="미확인", pet="미확인", ageFit="두 돌 추천",
    priceNote="크리스마스 점심 12:00 앞 3팀 대기 · 유아의자 넉넉 · 야채쌈 랩 세팅·냉면·후식 야구르트",
    summary="12-25 방문. 구워 나오는 언양식 불고기, 신발 벗고 올라가는 식탁 자리.", source="TOPIC 다녀온 기록", visited=True, reviewPending=True)
add(id="p-ark-fruit", name="영도 피아크 〈푸룻푸룻프렌즈 : 빠씨를 찾아서2〉", address="부산 영도구 해양로195번길 180 피아크 2층", region="부산 영도·남구", type="유료 체험·전시", isPaid=True,
    stroller="가능", parking="유료", pet="미확인", ageFit="두 돌 추천",
    priceNote="성인 16,000·청소년 14,000·어린이 13,000원 · 2026-12-11~2027-03-28 · 10:00~18:00(입장 마감 17:00)·연중무휴 · 주차 기본 1시간 무료(10분당 500원)",
    summary="12-26 방문. 체험형 전시(블록·공 붙이기·볼풀장), 주말 낮 1시 대기 없이 입장. 유모차 주차 2곳.", source="TOPIC 다녀온 기록", visited=True,
    affiliateKey="p-ark-fruit",
    blogUrl=SMK+"174", blogLabel="스마트케이맘 후기 (2026-12-26)", reviewStatus="실후기")
add(id="swan-yangbunsik", name="스완양분식 피아크가든점", address="부산 영도구 피아크 2층", region="부산 영도·남구", type="식당·카페", isPaid=True,
    stroller="미확인", parking="유료", pet="미확인", ageFit="두 돌 추천",
    priceNote="계란눈꽃치즈돈까스 15,500 · 계란함박스테이크 15,000 · 오무라이스 10,000원(합계 40,500원)",
    summary="12-26 방문. 피아크 전시 보고 바로 먹기 좋은 2층 경양식집.", source="TOPIC 다녀온 기록", visited=True,
    blogUrl=SMK+"174", blogLabel="스마트케이맘 후기 (2026-12-26) 수록", reviewStatus="실후기")
add(id="gijang-beaumonde", name="기장 보몽드 (Beaumonde)", address="부산 기장군 장안읍 구기길 19-7", region="부산 기장·해운대", type="식당·카페", isPaid=True,
    stroller="가능", parking="무료", pet="야외만", ageFit="두 돌 추천",
    priceNote="입장료 없음(1인 1음료 또는 1메뉴, 베이커리 제외) · 매일 10:00~24:00 · 아메리카노 6,800원 · 주차 무료 · 무료 미니기차",
    summary="12-12 방문. 무료 미니기차·분수 정원. 아기의자는 주말 점심 만석, 1층에 아기의자·이유식 전자레인지.", source="TOPIC 다녀온 기록", visited=True,
    blogUrl=SMK+"144", blogLabel="스마트케이맘 후기 (2026-12-19)", reviewStatus="실후기")
add(id="binwoo-playground", name="부산 금정 빈우놀이터", address="부산 금정구 부곡로 104 2층", region="부산 금정·동래", type="유료 체험·전시", isPaid=True,
    stroller="미확인", parking="미확인", pet="미확인", ageFit="두 돌 추천",
    priceNote="주말 4시간 대관 160,000원(2026-12-14 결제) · 아기 6명·어른 5명 · 인근 시장 주차장 2대",
    summary="12-14 주말 대관. 만족도는 높지 않았지만 또래 모임 대안이 적음. 아기의자·환기 사전 확인 필요.", source="TOPIC 다녀온 기록", visited=True,
    blogUrl=SMK+"145", blogLabel="스마트케이맘 후기 (2026-12-19)", reviewStatus="실후기")
add(id="lotte-dept-gwangbok", name="롯데백화점 광복점", region="부산 기타", type="무료 실내", isPaid=False,
    stroller="미확인", parking="미확인", pet="미확인", ageFit="두 돌 추천",
    priceNote="입장 무료(식음료 별도) · 지하주차장 직결 · B1 아쿠아틱 분수쇼 매시 정각 · 식사 빕스(36개월 미만 무료)",
    summary="12-20 비 오는 날 방문. B1 분수쇼 보고 빕스에서 식사.", source="TOPIC 다녀온 기록", visited=True)
add(id="gyeongju-tienda", name="경주 티엔다 키즈풀빌라 C동", address="경주시 외동읍 신계입실길 248", region="경주·제주", type="숙소·리조트", isPaid=True,
    stroller="가능", parking="미확인", pet="미확인", ageFit="두 돌 추천",
    priceNote="C동 40평(기준 4인·최대 8인) · 월~목 45만·금·일 60만·토 75만 원 · 추가 1인 3만 원 · 바베큐 숯 4만·전기 2만 원",
    summary="24시간 온수풀(3×7m·수심 1m)과 100평 잔디마당. 당일 예약 가능, 보행기튜브 준비.", source="TOPIC 다녀온 기록", visited=True,
    blogUrl=SMK+"154", blogLabel="스마트케이맘 후기 (2026-12)", reviewStatus="실후기")
add(id="gyeongju-bress", name="경주 브레스커피웍스", region="경주·제주", type="식당·카페", isPaid=True,
    stroller="불가", parking="유료", pet="미확인", ageFit="최소",
    priceNote="플레인 브레상 6,200원 · 유모차 반입 불가 · 아기의자 없음 · 지하주차장 계단",
    summary="비 오는 날 포장해 온 빵과 커피. 유모차·아기의자 없는 곳.", source="스마트케이맘 예약 글", visited=True, reviewPending=True)
add(id="gyeongju-arte-kidspark", name="아르떼 키즈파크 제주", address="제주시 애월읍 월각로 929", region="경주·제주", type="유료 체험·전시", isPaid=True,
    stroller="미확인", parking="미확인", pet="미확인", ageFit="두 돌 추천",
    priceNote="어린이(12개월~13세) 2시간 평일 25,000·주말 30,000원 / 3시간 30,000·35,000원 · 보호자 8,000원 · 12개월 미만 무료 · 미끄럼 방지 양말 필수",
    summary="미디어아트 벽면 실내 놀이터. 2시간 초과가 25분 안쪽이면 2시간권, 30분 넘기면 3시간권이 이득.", source="TOPIC 다녀온 기록", visited=True,
    affiliateKey="nol-arte-kidspark", blogUrl=SMK+"140", blogLabel="스마트케이맘 후기 (2026-12-18)", reviewStatus="실후기")
add(id="uljin-deokgu-spa", name="덕구온천 콘도 패밀리 스파", address="경북 울진군 북면 덕구온천로 924", region="경주·제주", type="숙소·리조트", isPaid=True,
    stroller="미확인", parking="미확인", pet="미확인", ageFit="두 돌 추천",
    priceNote="콘도 패밀리 스파 1박 정상가 520,000원 · 프라이빗 스파룸 2시간 60,000원~ · 24개월 미만 무료(증빙)·방수기저귀 필수 · 침실 2·욕실 2(115.5㎡)",
    summary="경북 울진. 객실 전용 스파에서 물 온도·높이 조절, 가족끼리만 사용.", source="TOPIC 다녀온 기록", visited=True,
    blogUrl=SMK+"148", blogLabel="스마트케이맘 후기 (2026-12-15)", reviewStatus="실후기")
add(id="ulsan-sangsangplay", name="키즈호텔 상상플레이 등억점", address="울산 울주군 상북면 알프스온천4길 2", region="양산·울산", type="숙소·리조트", isPaid=True,
    stroller="미확인", parking="미확인", pet="미확인", ageFit="두 돌 추천",
    priceNote="키즈 디럭스 온돌 100,000원~ · VIP 벙커 120,000원~ · VIP 프리미엄 트윈 160,000원~ (1박) · 칫솔·치약 유료",
    summary="넓은 가족탕·로비 장난감 대여·주말 당일 예약. 아기의자·수유실·기저귀교환대·유모차 대여 없음.", source="TOPIC 다녀온 기록", visited=True,
    blogUrl=SMK+"150", blogLabel="스마트케이맘 후기 (2026-12-15)", reviewStatus="실후기")
add(id="miryang-icegol", name="밀양 얼음골 케이블카", region="양산·울산", type="유료 체험·전시", isPaid=True,
    stroller="미확인", parking="미확인", pet="미확인", ageFit="미확인", priceNote="요금 미확인 · 12-25 홈페이지 트래픽 초과로 현장 확인 필요",
    summary="12-25 국도24 CCTV로 도로·산 능선 눈 없음 확인. 겨울 눈 나들이 후보.", source="TOPIC 12-25 크리스마스 눈 나들이", visited=False)
add(id="yangsan-eden-valley", name="양산 에덴밸리 (스키장·눈썰매장)", region="양산·울산", type="실외·공원", isPaid=True,
    stroller="미확인", parking="미확인", pet="미확인", ageFit="미확인",
    priceNote="요금 미확인 · 12-25 기준 스키장 오픈 예정(미개장)·눈썰매장 휴무",
    summary="밀양 방면 스키장·눈썰매 후보. 개장 여부 확인 필요.", source="TOPIC 12-25 크리스마스 눈 나들이", visited=False)
add(id="ulsan-amethyst-cave", name="울산 자수정동굴나라", region="양산·울산", type="유료 체험·전시", isPaid=True,
    stroller="미확인", parking="무료", pet="미확인", ageFit="두 돌 추천",
    priceNote="24개월 미만 무료(증빙) · 현장 동굴만 대인 8,000원 · 와그·NOL 동굴+보트 PKG 12,900원(부부 25,800원) · 온라인은 방문 1시간 전 구매 필수",
    summary="울주 자수정동굴. 주말 09:15~17:30·연중무휴·주차 무료, 동굴 내부 12~16°C.", source="TOPIC 12-25 안내", visited=False)
add(id="gimhae-gaya-theme", name="김해 가야테마파크", region="김해·창원", type="유료 체험·전시", isPaid=True,
    stroller="미확인", parking="미확인", pet="미확인", ageFit="미확인",
    priceNote="36개월 미만 무료 · 12/25~26 20시 연장·매시간 스노우타임(당시 이벤트 기준)",
    summary="김해 가야테마파크. 겨울 스노우타임·인공눈 후보.", source="TOPIC 12-25 크리스마스 눈 나들이", visited=False)
add(id="stay-objet", name="경주 스테이 오브제", region="경주·제주", type="숙소·리조트", isPaid=True,
    stroller="미확인", parking="미확인", pet="가능", ageFit="미확인", priceNote="요금 미확인(공구 감시 중)",
    summary="독채 방3·욕3·온수풀·반려견. 대가족 모임 숙소 후보 1순위.", source="TOPIC 대가족 모임 숙소 후보", visited=False)
add(id="sono-calm-geoje", name="소노캄 거제", region="거제·통영", type="숙소·리조트", isPaid=True,
    stroller="미확인", parking="미확인", pet="가능", ageFit="두 돌 추천",
    priceNote="사내 규정상 공식 홈페이지 예약만 인정 · 2027-02-24 1박 제3자 몰 262,000~272,087원(최대혜택 237,535) · 25만 원 이하면 예약 기준",
    summary="펫 동반 숙소 후보(성인4·아기2·소형견1). 2월 휴가 감시 대상.", source="TOPIC 사내 휴양소·펫 숙소 레이더", visited=False)
add(id="hanwha-bellvista", name="한화리조트 거제 벨버디어", region="거제·통영", type="숙소·리조트", isPaid=True,
    stroller="미확인", parking="미확인", pet="미확인", ageFit="두 돌 추천", priceNote="요금 미확인",
    summary="뽀로로 테마·사내 휴양소 후보(2월 휴가 2순위).", source="TOPIC 사내 휴양소·펫 숙소 레이더", visited=False)
add(id="gyeongju-hilton", name="경주 힐튼호텔", region="경주·제주", type="숙소·리조트", isPaid=True,
    stroller="미확인", parking="미확인", pet="미확인", ageFit="두 돌 추천", priceNote="요금 미확인",
    summary="사내 휴양소 후보 1순위(반려견 없이 성인2·아기2).", source="TOPIC 2월 휴가 감시", visited=False)
# 2026-11 제주 여행(15개월 시점) — 세시간전 제휴 링크 확인된 곳
add(id="jeju-hueree", name="제주 휴애리 자연생활공원", region="경주·제주", type="유료 체험·전시", isPaid=True,
    stroller="미확인", parking="미확인", pet="미확인", ageFit="두 돌 추천",
    priceNote="제휴 입장권 링크 확인(가격 미확인) · 제주올패스 포함 대상",
    summary="2026-11 제주 여행 방문. 비 오는 날 동선으로 다녀온 자연생활공원(입장권 제휴 링크 확인).", source="TOPIC 다녀온 기록·세시간전 제휴", visited=True, affiliateKey="jeju-hueree")
add(id="jeju-allpass", name="제주올패스 이용권", region="경주·제주", type="유료 체험·전시", isPaid=True,
    stroller="미확인", parking="미확인", pet="미확인", ageFit="두 돌 추천",
    priceNote="휴애리·항공우주박물관·세계자동차&피아노박물관 포함 · 보롬왓은 미포함 · 제휴 링크 확인",
    summary="제주 유료 관광지 묶음 패스. 입장료 있는 곳에 쓰고, 무료인 아침미소목장 등에는 쓰지 않기.", source="세시간전 제휴 확인", visited=False, affiliateKey="jeju-allpass")
add(id="seogwipo-cruise", name="제주 서귀포유람선", region="경주·제주", type="유료 체험·전시", isPaid=True,
    stroller="미확인", parking="미확인", pet="미확인", ageFit="미확인", priceNote="제휴 링크 확인(가격 미확인)",
    summary="서귀포 바다 유람선. 세시간전 제휴 링크 확인됨.", source="세시간전 제휴 확인", visited=False, affiliateKey="seogwipo-cruise")

# ---------------------------------------------------------------
# 3) Google Drive 나만의_DB > 03_아이랑가볼만한곳 (42곳) — 중복 제외
DRV = "Drive 나만의_DB(2026-12-09 추출)"
# A. 딸기체험 농장 12곳
farms = [
 ("changwon-bitdolbaegi", "창원 대산 빛돌배기마을", "경남 창원시 의창구 대산면 진산대로505번길 51-17", "김해·창원"),
 ("busan-durufarm", "부산 강서 두루팜", "부산 강서구 봉림동 234-5", "부산 기타"),
 ("busan-planb-farm", "부산 강서 플랜비 체험농장", "부산 강서구 죽림동 529", "부산 기타"),
 ("tongyeong-deumppeuk", "통영 듬뿍농원", "경남 통영시 도산면 오산길 36", "거제·통영"),
 ("ulsan-haetteuneun-strawberry", "울산 해뜨는딸기", "울산 북구 중산동 847-1", "양산·울산"),
 ("gimhae-gaya-strawberry", "김해 가야딸기테마파크", "경남 김해시 이동 72-10", "김해·창원"),
 ("gimhae-cloudberry", "김해 클라우드베리", "경남 김해시 이동 19-18", "김해·창원"),
 ("changwon-junam-farmer", "창원 주남농부더하기", "경남 창원시 의창구 동읍 월잠리 81-8", "김해·창원"),
 ("changwon-jindori-farm", "창원 진돌이팜", "경남 창원시 의창구 대산면 우암리 563", "김해·창원"),
 ("jinju-down-strawberry", "진주 다운딸기", "경남 진주시 집현면 장흥리 771", "김해·창원"),
 ("haman-miju-strawberry", "함안 미주딸기농장", "경남 함안군 법수면 대송로 246", "김해·창원"),
 ("miryang-strawberry-ttattatta", "밀양 딸기 따따따", "경남 밀양시 상남면 평촌리 1501", "양산·울산"),
]
for _id, nm, addr, rg in farms:
    add(id=_id, name=nm, address=addr, region=rg, type="유료 체험·전시", isPaid=True,
        stroller="미확인", parking="미확인", pet="미확인", ageFit="미확인",
        priceNote="딸기체험 농장 · 운영·예약은 방문 전 확인",
        summary="겨울 딸기체험 농장. (@travel_withpeach 공개 목록, 사전 예약 확인)", source=DRV, visited=False)

# B. 부산 아이랑 무료 실내 12곳 중 신규 8곳 (국립해양박물관·국립수산과학관·어린이창의교육관·양산3D 중복 제외)
add(id="andersen-fairytale-village", name="안데르센 동화마을", region="부산 기장·해운대", type="무료 실내", isPaid=False,
    stroller="미확인", parking="미확인", pet="미확인", ageFit="미확인", priceNote="무료 · 예약제 · 월 휴무",
    summary="기장 안데르센 동화마을. 무료 예약제.", source=DRV, visited=False)
add(id="chorok-umbrella-it-play", name="초록우산 IT놀이터", region="부산 기타", type="무료 실내", isPaid=False,
    stroller="미확인", parking="미확인", pet="미확인", ageFit="미확인", priceNote="무료 · 예약제 · 13세 이하",
    summary="동구. 무료 IT 체험 놀이터, 예약제.", source=DRV, visited=False)
add(id="busan-climate-change", name="부산기후변화체험관", region="부산 기타", type="무료 실내", isPaid=False,
    stroller="미확인", parking="미확인", pet="미확인", ageFit="미확인", priceNote="무료 · 체험형 · 월 휴무",
    summary="북구. 무료 체험형 기후변화 전시관.", source=DRV, visited=False)
add(id="busan-119-safety", name="부산119안전체험관 '새싹안전마을'", region="부산 금정·동래", type="무료 실내", isPaid=False,
    stroller="미확인", parking="미확인", pet="미확인", ageFit="미확인", priceNote="무료 · 사전예약 필수 · 월 휴무",
    summary="동래구. 영유아 '새싹안전마을' 사전예약 필수.", source=DRV, visited=False)
add(id="busan-marine-natural-history", name="부산해양자연사박물관", address="부산 동래구 우장춘로 175", region="부산 금정·동래", type="무료 실내", isPaid=False,
    stroller="일부", parking="유료", pet="미확인", ageFit="두 돌 추천", priceNote="무료 · 월 휴관 · 인근 공영주차장(박물관 내 주차 없음)",
    summary="1관 해양동물 전시, 2관 어린이 체험공간·아기쉼터. 1관 엘리베이터는 좁은 편.", source=DRV, visited=False)
add(id="yeonje-comics-library", name="연제만화도서관", region="부산 기타", type="무료 실내", isPaid=False,
    stroller="미확인", parking="미확인", pet="미확인", ageFit="미확인", priceNote="무료 · 만화책 3만 권",
    summary="연제구. 무료 만화도서관.", source=DRV, visited=False)
add(id="busan-fisheries-research", name="부산수산자원연구소", region="부산 기타", type="무료 실내", isPaid=False,
    stroller="미확인", parking="미확인", pet="미확인", ageFit="미확인", priceNote="무료 · 평일만 운영",
    summary="강서구. 물고기 먹이주기·조개 만지기 체험, 평일만 운영.", source=DRV, visited=False)
add(id="myeongji-rollulalla", name="명지 롤루랄라", region="부산 기타", type="무료 실내", isPaid=False,
    stroller="미확인", parking="미확인", pet="미확인", ageFit="두 돌 추천", priceNote="무료",
    summary="강서구 명지. 튜브 미끄럼틀·빛 블록 실내 놀이터, 걷기 전 아기도 좋음.", source=DRV, visited=False)
add(id="yangsan-3d-science", name="양산 3D과학체험관", region="양산·울산", type="무료 실내", isPaid=False,
    stroller="미확인", parking="미확인", pet="미확인", ageFit="미확인", priceNote="무료 · 프로그램 사전예약 · 월 휴관",
    summary="VR·홀로그램·볼풀. 무료, 프로그램 사전예약제.", source=DRV, visited=False)

# C. @vivir_babytrip 실내 8곳 중 신규 4곳 (명지 롤루랄라·국립부산과학관 중복 제외)
add(id="gyeongju-cosmic-resort", name="코스믹 리조트 (경주)", address="경북 경주시 천북남로 176", region="경주·제주", type="유료 체험·전시", isPaid=True,
    stroller="일부", parking="미확인", pet="미확인", ageFit="미확인",
    priceNote="36개월 미만 무료 · 10:00~19:00(주말 20:00) · 유모차 반입 제한",
    summary="경주 천북. 주차하고 바로 실내로, 추워도 뛰어노는 곳.", source=DRV, visited=False)
add(id="gyeongju-samguk-yusa", name="삼국유사테마파크", region="경주·제주", type="유료 체험·전시", isPaid=True,
    stroller="미확인", parking="미확인", pet="미확인", ageFit="미확인", priceNote="요금 미확인",
    summary="경주. 추워도 실컷 뛰어노는 실내·외 테마파크.", source=DRV, visited=False)
add(id="gyeongju-expo-park", name="경주 엑스포대공원", region="경주·제주", type="실외·공원", isPaid=True,
    stroller="미확인", parking="미확인", pet="미확인", ageFit="미확인", priceNote="36개월 미만 무료",
    summary="경주. 36개월 미만 무료.", source=DRV, visited=False)
add(id="myeongji-lalazoo", name="라라쥬 실내동물원", address="부산 강서구 명지국제8로10번길 38, CGV 명지 4층", region="부산 기타", type="유료 체험·전시", isPaid=True,
    stroller="미확인", parking="무료", pet="미확인", ageFit="미확인",
    priceNote="10:30~19:00 연중무휴 · 지하 1·2층 무료주차",
    summary="CGV 명지 4층 실내동물원. 동물 좋아하는 아기에게.", source=DRV, visited=False)

# D. @vivir_babytrip 최근 게시물 11항목 (양산 영화공장은 아래에서 1회만)
add(id="jurye-library-deojaram", name="주례열린도서관 · 더자람터", address="부산 사상구 주례로 110", region="부산 기타", type="무료 실내", isPaid=False,
    stroller="미확인", parking="미확인", pet="미확인", ageFit="두 돌 추천",
    priceNote="도서관 무료 · 더자람터 09:00~18:00(월·공휴일 휴무) · 부산 거주 취학 전 0~5세, 센터 회원가입 후 무료 · 수유실·전자레인지",
    summary="사상구. 0~5세 무료 놀이·도서 공간, 수유실·전자레인지.", source=DRV, visited=False)
add(id="jangyu-spaland", name="장유스파랜드 가족탕", address="경남 김해시 대청로104번길 84", region="김해·창원", type="유료 체험·전시", isPaid=True,
    stroller="미확인", parking="미확인", pet="미확인", ageFit="두 돌 추천",
    priceNote="2인실 2시간 35,000원(12개월부터 1인 5,000원) · 1시간 추가 10,000원",
    summary="김해 장유. 프라이빗 가족탕, 2인실 2시간 35,000원.", source=DRV, visited=False)
add(id="gimhae-wood-museum", name="김해목재문화박물관 꿈크는나무놀이터", region="김해·창원", type="무료 실내", isPaid=None,
    stroller="미확인", parking="미확인", pet="미확인", ageFit="미확인",
    priceNote="원목 장난감 2시간 · 사전예약 필수(당일 전화 예약) · 보호자 1명 입장",
    summary="김해. 원목 장난감 놀이터, 사전예약 필수.", source=DRV, visited=False)
add(id="gimhae-poven", name="포븐 (김해 베이커리카페)", region="김해·창원", type="식당·카페", isPaid=True,
    stroller="미확인", parking="미확인", pet="미확인", ageFit="두 돌 추천",
    priceNote="요금 미확인 · 수유실·아기의자·엘리베이터",
    summary="김해 대형 베이커리카페. 수유실·아기의자·엘리베이터.", source=DRV, visited=False)
add(id="geoje-unga-mulhoe", name="웅아물회 (거제)", region="거제·통영", type="식당·카페", isPaid=True,
    stroller="미확인", parking="미확인", pet="미확인", ageFit="미확인", priceNote="요금 미확인",
    summary="거제. 해녀가 잡은 해산물 식당.", source=DRV, visited=False)
add(id="geoje-shipbuilding-museum", name="조선해양문화관 (유아조선소)", region="거제·통영", type="무료 실내", isPaid=False,
    stroller="미확인", parking="미확인", pet="미확인", ageFit="두 돌 추천", priceNote="미취학 아이 무료 · 월 휴관",
    summary="거제. 유아조선소 체험, 미취학 아이 무료.", source=DRV, visited=False)
add(id="geoje-ilun-playground", name="일운어린이놀이터", region="거제·통영", type="실외·공원", isPaid=False,
    stroller="미확인", parking="미확인", pet="미확인", ageFit="두 돌 추천", priceNote="무료",
    summary="거제. 바다 앞 대형 놀이터.", source=DRV, visited=False)
add(id="geoje-seaworld", name="거제씨월드", region="거제·통영", type="유료 체험·전시", isPaid=True,
    stroller="미확인", parking="미확인", pet="미확인", ageFit="두 돌 추천",
    priceNote="24개월 미만 무료(24개월부터 소인 요금) · 온라인 사전예매 · 생태설명회(벨루가·돌고래·파충류)",
    summary="거제. 해양동물 생태설명회, 온라인 사전예매.", source=DRV, visited=False)
add(id="yangsan-movie-factory", name="양산 영화공장", address="경남 양산시 덕계북길 35", region="양산·울산", type="유료 체험·전시", isPaid=True,
    stroller="일부", parking="미확인", pet="미확인", ageFit="미확인",
    priceNote="48개월 미만 무료 · 2·3층 엘리베이터 없음(유모차는 1층)",
    summary="양산. 프라이빗 룸 영화관, 48개월 미만 무료.", source=DRV, visited=False)
add(id="gimhae-hwapocheon", name="화포천습지과학관", region="김해·창원", type="무료 실내", isPaid=False,
    stroller="미확인", parking="미확인", pet="미확인", ageFit="미확인",
    priceNote="무료 · 월 휴관 · 겨울 철새 전망대 · 체험 프로그램은 4~7세",
    summary="김해. 겨울 철새 전망대, 무료.", source=DRV, visited=False)
add(id="gimhae-jinyeong-rail", name="진영역 철도박물관", region="김해·창원", type="무료 실내", isPaid=False,
    stroller="미확인", parking="미확인", pet="미확인", ageFit="두 돌 추천",
    priceNote="무료 · 월 휴관 · 기관석·무궁화호 객실 체험",
    summary="김해 진영. 기관석·무궁화호 객실 체험, 무료.", source=DRV, visited=False)

# ---------------------------------------------------------------
# 4) TOPIC 상설 후보·팝업
add(id="geumjeong-aisoop", name="금정아이숲 '들락날락'", region="부산 금정·동래", type="무료 실내", isPaid=False,
    stroller="미확인", parking="미확인", pet="미확인", ageFit="두 돌 추천", priceNote="무료 · 토 가족 전용",
    summary="금성동. 토요일 가족 전용 들락날락.", source="TOPIC 상설 후보(방문 전 재확인)", visited=False)
add(id="bokcheon-museum", name="복천박물관", region="부산 금정·동래", type="무료 실내", isPaid=False,
    stroller="미확인", parking="미확인", pet="미확인", ageFit="미확인", priceNote="무료 · 대부분 월 휴관",
    summary="동래구. 무료 박물관, 방문 전 휴관일 확인.", source="TOPIC 상설 후보(방문 전 재확인)", visited=False)
add(id="pnu-museum", name="부산대학교 박물관", region="부산 금정·동래", type="무료 실내", isPaid=False,
    stroller="미확인", parking="미확인", pet="미확인", ageFit="미확인", priceNote="무료 · 대부분 월 휴관",
    summary="금정구. 무료 박물관, 방문 전 휴관일 확인.", source="TOPIC 상설 후보(방문 전 재확인)", visited=False)
add(id="beomeosa-museum", name="범어사 성보박물관", region="부산 금정·동래", type="무료 실내", isPaid=False,
    stroller="미확인", parking="미확인", pet="미확인", ageFit="미확인", priceNote="무료 · 대부분 월 휴관",
    summary="금정구. 무료 박물관, 방문 전 휴관일 확인.", source="TOPIC 상설 후보(방문 전 재확인)", visited=False)
add(id="rilakkuma-popup", name="리락쿠마×스미코구라시 PLUS 팝업", address="롯데백화점 부산본점 B1", region="부산 기타", type="무료 실내", isPaid=False,
    stroller="미확인", parking="미확인", pet="미확인", ageFit="두 돌 추천", priceNote="무료 · 2027-01-31까지 · 웰컴키즈존",
    summary="서면 롯데백화점 부산본점 B1 무료 팝업.", source="TOPIC 12-24 무료 팝업·전시 후보", visited=False)
add(id="anpanman-popup", name="호빵맨의 겨울빵학 in BUSAN", address="서면 삼정타워 7F", region="부산 기타", type="무료 실내", isPaid=False,
    stroller="미확인", parking="미확인", pet="미확인", ageFit="두 돌 추천", priceNote="무료 · 2027-01-03까지 · 현장입장",
    summary="서면 삼정타워 7F 무료 팝업.", source="TOPIC 12-24 무료 팝업·전시 후보", visited=False)
add(id="shinsegye-gallery-winter", name="신세계갤러리 《Winter Fantasy》", address="신세계백화점 센텀시티", region="부산 기장·해운대", type="무료 실내", isPaid=False,
    stroller="미확인", parking="미확인", pet="미확인", ageFit="미확인", priceNote="무료 · 2027-01-24까지",
    summary="센텀시티 신세계갤러리 무료 전시.", source="TOPIC 12-20 실내 전시 후보", visited=False)
add(id="busan-museum-of-art", name="부산시립미술관", region="부산 기장·해운대", type="무료 실내", isPaid=False,
    stroller="가능", parking="유료", pet="미확인", ageFit="두 돌 추천",
    priceNote="한시 무료(정상 성인 5,000원) · 주차 10분당 400원·하루 최고 15,000원 · 월 휴관 · 유모차 10대 대여",
    summary="해운대. 어린이갤러리·수유실(기저귀교환대·전자레인지). 앞 광장과 해운대 해변 연계.", source="스마트케이맘 5곳 가이드", visited=False,
    blogUrl=SMK+"58", blogLabel="스마트케이맘 5곳 가이드", reviewStatus="가이드")
add(id="nakdong-eco-center", name="낙동강하구에코센터", region="부산 기타", type="무료 실내", isPaid=False,
    stroller="가능", parking="유료", pet="미확인", ageFit="두 돌 추천",
    priceNote="관람 무료 · 주차 10분당 100원·하루 2,400원 · 월 휴관 · 08:00~19:00",
    summary="사하구. 2층 상설전시실·체험존·탐조대·미니도서관, 유모차 대여.", source="스마트케이맘 5곳 가이드", visited=False,
    blogUrl=SMK+"58", blogLabel="스마트케이맘 5곳 가이드", reviewStatus="가이드")

# ---------------------------------------------------------------
# 제휴 placeholder 키 매핑 (affiliate-config.js 의 verified:false 항목과 1:1)
AFF_KEY_BY_ID = {
    "p-ark-fruit": "p-ark-fruit",
    "national-busan-science-museum": "national-busan-science-museum",
    "gyeongju-tienda": "gyeongju-tienda",
    "uljin-deokgu-spa": "uljin-deokgu-spa",
    "ulsan-sangsangplay": "ulsan-sangsangplay",
    "sono-calm-geoje": "sono-calm-geoje",
    "hanwha-bellvista": "hanwha-bellvista",
    "gyeongju-hilton": "gyeongju-hilton",
    "stay-objet": "stay-objet",
    "ulsan-amethyst-cave": "ulsan-amethyst-cave",
    "gimhae-gaya-theme": "gimhae-gaya-theme",
    "gyeongju-samguk-yusa": "gyeongju-samguk-yusa",
    "gyeongju-cosmic-resort": "gyeongju-cosmic-resort",
    "gyeongju-expo-park": "gyeongju-expo-park",
    "myeongji-lalazoo": "myeongji-lalazoo",
    "geoje-seaworld": "geoje-seaworld",
    "jangyu-spaland": "jangyu-spaland",
    "yangsan-movie-factory": "yangsan-movie-factory",
    "binwoo-playground": "binwoo-playground",
    "songdo-spa-haesurang": "songdo-spa-haesurang",
    "geoje-jungledome": "geoje-jungledome",
}
for p in P:
    if p["id"] in AFF_KEY_BY_ID and not p.get("affiliateKey"):
        p["affiliateKey"] = AFF_KEY_BY_ID[p["id"]]

# ---------------------------------------------------------------
# affiliate 키 기본값
for p in P:
    p.setdefault("affiliateKey", None)
    p.setdefault("visited", False)
    p.setdefault("blogUrl", None)
    p.setdefault("blogLabel", None)
    p.setdefault("reviewStatus", None)
    p.setdefault("address", "")
    p.setdefault("reviewPending", False)
    p.setdefault("priorityScore", 0)

# 중복 id 점검
ids = [p["id"] for p in P]
dups = {x for x in ids if ids.count(x) > 1}
assert not dups, dups

# affiliate-config.js 읽어 verified 목록 파싱
import re
aff_js = open(os.path.join(os.path.dirname(__file__), "affiliate-config.js"), encoding="utf-8").read()
verified = set(re.findall(r'^\s*"([a-z0-9\-]+)":\s*\{\s*verified:\s*true', aff_js, flags=re.M))
# 키는 줄 시작이 아닐 수도 있어 단순 파싱
def parse_entry(key):
    # v2: bookingLinks 배열(중괄호 중첩)을 지원하기 위해 균형 중괄호로 항목 본문을 잘라낸다.
    m = re.search(r'"%s"\s*:\s*\{' % re.escape(key), aff_js)
    if not m: return False
    i = m.end() - 1
    depth = 0
    for j in range(i, len(aff_js)):
        if aff_js[j] == '{': depth += 1
        elif aff_js[j] == '}':
            depth -= 1
            if depth == 0:
                body = aff_js[i + 1:j]
                break
    else:
        return False
    # 최상위 verified만 본다 (bookingLinks 안의 verified는 제휴 아님·공식 링크일 수 있음)
    head = body.split('bookingLinks', 1)[0]
    return bool(re.search(r'verified\s*:\s*true', head))

# ---------------------------------------------------------------
# v2: 신규 실방문 3곳 추가 + 실방문 상세(conclusion→summary, desc, visitMeta, tips, reviewUrl)
for item in v2_places.NEW_PLACES:
    add(**item)

for p in P:
    p.setdefault("address", "")
    p.setdefault("affiliateKey", None)
    p.setdefault("blogUrl", None)
    p.setdefault("blogLabel", None)
    p.setdefault("reviewStatus", None)
    p.setdefault("reviewPending", False)
    p.setdefault("visited", False)
    p["desc"] = None
    p["visitMeta"] = None
    p["tips"] = []
    p["reviewUrl"] = None
    v = v2_places.V2.get(p["id"])
    if v is not None:
        # 기존 summary는 desc로 보존하고, v2 summary(한 줄 결론)로 교체
        p["desc"] = v.get("desc") or p["summary"]
        p["summary"] = v["conclusion"]
        p["visitMeta"] = v.get("visitMeta")
        p["tips"] = v.get("tips") or []
        p["reviewUrl"] = v.get("reviewUrl")
        for k in ("address", "stroller", "parking", "pet", "priceNote", "reviewPending"):
            if k in v:
                p[k] = v[k]
        if p["reviewUrl"]:
            # HTTP 200 확인된 공개 후기만 reviewUrl로 (blogUrl과 동일 글)
            p["reviewPending"] = False
            p["reviewStatus"] = "실후기"

# ---------------------------------------------------------------
# v2.1: 수유실·기저귀교환대(확인된 곳만)·참고 시세·필드 덮어쓰기
for p in P:
    p.setdefault("nursing", None)
    p.setdefault("diaper", None)
    p.setdefault("marketNote", None)

_ids = {p["id"] for p in P}
for _pid, ov in v2_places.V21_OVERRIDES.items():
    assert _pid in _ids, "V21_OVERRIDES unknown id: " + _pid
    for p in P:
        if p["id"] == _pid:
            for k, v in ov.items():
                p[k] = v
for _pid, fac in v2_places.V21_FACILITIES.items():
    assert _pid in _ids, "V21_FACILITIES unknown id: " + _pid
    for p in P:
        if p["id"] == _pid:
            for k, v in fac.items():
                assert k in ("nursing", "diaper") and v in ("있음", "없음"), (k, v)
                p[k] = v
for _pid, mk in v2_places.V21_MARKET.items():
    assert _pid in _ids, "V21_MARKET unknown id: " + _pid
    for p in P:
        if p["id"] == _pid:
            p["marketNote"] = mk["marketNote"]
# v2.2: 1차 출처로 재확인한 수유실·기저귀교환대 추가 (확인된 키만 덮어쓰기, 나머지 null 유지)
for _pid, fac in v2_places.V22_FACILITIES.items():
    assert _pid in _ids, "V22_FACILITIES unknown id: " + _pid
    for p in P:
        if p["id"] == _pid:
            for k, v in fac.items():
                assert k in ("nursing", "diaper") and v in ("있음", "없음"), (k, v)
                p[k] = v
# v2.3: 가격 메모 최신화(/159) + 1차 출처로 재확인한 수유실·기저귀교환대 추가
for _pid, ov in v2_places.V23_OVERRIDES.items():
    assert _pid in _ids, "V23_OVERRIDES unknown id: " + _pid
    for p in P:
        if p["id"] == _pid:
            for k, v in ov.items():
                p[k] = v
for _pid, fac in v2_places.V23_FACILITIES.items():
    assert _pid in _ids, "V23_FACILITIES unknown id: " + _pid
    for p in P:
        if p["id"] == _pid:
            for k, v in fac.items():
                assert k in ("nursing", "diaper") and v in ("있음", "없음"), (k, v)
                p[k] = v
# v2.4: /160 통도사 서운암 주소·요금 메모 최신화 + 1차 출처로 확인한 수유실·기저귀교환대 8곳
for _pid, ov in v2_places.V24_OVERRIDES.items():
    assert _pid in _ids, "V24_OVERRIDES unknown id: " + _pid
    for p in P:
        if p["id"] == _pid:
            for k, v in ov.items():
                p[k] = v
for _pid, fac in v2_places.V24_FACILITIES.items():
    assert _pid in _ids, "V24_FACILITIES unknown id: " + _pid
    for p in P:
        if p["id"] == _pid:
            for k, v in fac.items():
                assert k in ("nursing", "diaper") and v in ("있음", "없음"), (k, v)
                p[k] = v
# v2.5: /162 송도 스파 해수랑 후기 연결·가격 메모 최신화 + 1차 출처로 확인한 수유실·기저귀교환대 10곳
for _pid, ov in v2_places.V25_OVERRIDES.items():
    assert _pid in _ids, "V25_OVERRIDES unknown id: " + _pid
    for p in P:
        if p["id"] == _pid:
            for k, v in ov.items():
                p[k] = v
for _pid, fac in v2_places.V25_FACILITIES.items():
    assert _pid in _ids, "V25_FACILITIES unknown id: " + _pid
    for p in P:
        if p["id"] == _pid:
            for k, v in fac.items():
                assert k in ("nursing", "diaper") and v in ("있음", "없음"), (k, v)
                p[k] = v
# v2.6: 부산수산자원연구소 주소 보강 + 1차 출처로 확인한 수유실·기저귀교환대 12곳
for _pid, ov in v2_places.V26_OVERRIDES.items():
    assert _pid in _ids, "V26_OVERRIDES unknown id: " + _pid
    for p in P:
        if p["id"] == _pid:
            for k, v in ov.items():
                p[k] = v
for _pid, fac in v2_places.V26_FACILITIES.items():
    assert _pid in _ids, "V26_FACILITIES unknown id: " + _pid
    for p in P:
        if p["id"] == _pid:
            for k, v in fac.items():
                assert k in ("nursing", "diaper") and v in ("있음", "없음"), (k, v)
                p[k] = v

for p in P:
    p["affiliateVerified"] = bool(p["affiliateKey"] and parse_entry(p["affiliateKey"]))
    # mapUrl: 카카오 지도 검색 링크
    q = p["name"]
    # 괄호 부제는 지도 검색에 방해되어 제거
    q = re.sub(r"\s*[\(〈].*$", "", q).strip()
    if p.get("address"):
        q = q + " " + p["address"]
    p["mapUrl"] = kakao(q)
    # priorityScore: 제휴(verified) 우선 → 유료 체험·숙소 → 실후기 → 가이드 → 무료 실내 → 실외 → 식당·카페
    s = 0
    if p["affiliateVerified"]: s += 500
    if p["isPaid"] is True and p["type"] in ("유료 체험·전시", "숙소·리조트"): s += 300
    if p["reviewStatus"] == "실후기": s += 150
    if p["reviewStatus"] == "가이드": s += 40
    if p["visited"]: s += 30
    if p["type"] == "무료 실내": s += 60
    if p["type"] == "식당·카페": s += 55
    if p["type"] == "실외·공원": s += 50
    if p["isPaid"] is False and p["type"] in ("무료 실내", "실외·공원"): s += 10
    p["priorityScore"] = s

P.sort(key=lambda x: (-x["priorityScore"], x["name"]))

os.makedirs(os.path.dirname(OUT), exist_ok=True)
json.dump(P, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)

# 요약
from collections import Counter
print("total", len(P))
print("visited", sum(1 for p in P if p["visited"]), "candidates", sum(1 for p in P if not p["visited"]))
print("reviewUrl", sum(1 for p in P if p.get("reviewUrl")), "tips-filled", sum(1 for p in P if p.get("tips")))
print("regions", Counter(p["region"] for p in P))
print("types", Counter(p["type"] for p in P))
print("paid", Counter(str(p["isPaid"]) for p in P))
print("review 실후기", sum(1 for p in P if p["reviewStatus"] == "실후기"), "가이드", sum(1 for p in P if p["reviewStatus"] == "가이드"))
print("affiliate verified places", [(p["name"], p["affiliateKey"]) for p in P if p["affiliateVerified"]])
print("stroller", Counter(p["stroller"] for p in P), "parking", Counter(p["parking"] for p in P), "pet", Counter(p["pet"] for p in P))
print("nursing", Counter(str(p["nursing"]) for p in P), "diaper", Counter(str(p["diaper"]) for p in P), "marketNote", sum(1 for p in P if p.get("marketNote")))
print("pending", sum(1 for p in P if p.get("reviewPending")), [p["id"] for p in P if p.get("reviewPending")])
