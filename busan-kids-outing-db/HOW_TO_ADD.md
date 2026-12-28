# 새 나들이 후기 1건 추가하기 — HOW TO ADD (v2.2)

이 페이지(`https://prettyryongdew-byte.github.io/busan-kids-outing-db/`)에 새로 다녀온 곳을 누적하는 방법입니다.
데이터 원천은 **`v2_places.py`** 한 파일이고, `data/places.json`은 `build_data.py`가 만들어 냅니다. (직접 JSON을 고치지 않습니다.)

## 1) 새 장소일 때 — `v2_places.py`의 `NEW_PLACES`에 기본 정보 1객체

```python
dict(
    id="busan-example",                    # 소문자·숫자·하이픈 고유 slug. 공유 URL은 #p/{id}
    name="장소 이름 (부제)",                # 카드 제목
    address="부산 ○○구 ○○로 000",          # 확인된 주소만. 모르면 ""
    region="부산 금정·동래",                # 부산 금정·동래 / 부산 기장·해운대 / 부산 영도·남구 / 부산 기타 / 양산·울산 / 김해·창원 / 거제·통영 / 경주·제주
    type="유료 체험·전시",                   # 유료 체험·전시 / 숙소·리조트 / 무료 실내 / 실외·공원 / 식당·카페
    isPaid=True,                            # True / False / None(요금 미확인)
    stroller="가능",                        # 가능 / 일부 / 불가 / 미확인
    parking="무료",                         # 무료 / 유료 / 미확인
    pet="불가",                             # 가능 / 야외만 / 불가 / 미확인
    ageFit="두 돌 추천",                     # 두 돌 추천 / 최소 / 미확인
    priceNote="성인 10,000원 · 10:00~18:00 · 월 휴관 · 주차 무료",  # 확인된 요금·시간만
    summary="카드에 보이는 기본 설명 한 줄(사실만).",                  # visited=True면 V2의 conclusion이 대신 보임
    source="스마트케이맘 후기 /176 · 2026-12-27 방문 기록",
    visited=True,                           # 직접 다녀온 곳이면 True
    affiliateKey=None,                      # affiliate-config.js의 키(제휴·공식 링크가 있을 때만)
    blogUrl=None, blogLabel=None, reviewStatus=None, reviewPending=True,  # 공개 후기 URL은 V2의 reviewUrl로
)
```

## 1-b) v2.1·v2.2 선택 필드 — `v2_places.py`의 `V22_FACILITIES` / `V21_FACILITIES` / `V21_MARKET` / `V21_OVERRIDES`
- **수유실·기저귀교환대**: `V22_FACILITIES[id] = dict(nursing="있음"|"없음", diaper="있음"|"없음")`(뒤에 추가된 항목은 `V22_FACILITIES`에) — 공개 후기·마스터북·공식 안내·한국관광공사 TourAPI·공공데이터포털에서 **개별 확인된 곳만** 적고, 확인 안 된 키는 적지 않음(None=미확인 → 필터 제외). "예상"으로 채우지 않는다. 출처를 주석으로 남긴다.
- **참고 시세**: `V21_MARKET[id] = dict(marketNote="...")` — 구글 드라이브 `가족숙소·체험 공구 시세 DB`에서 확인한 값만. 공구가인지 타채널 기준가인지 문장에 그대로 적는다.
- **가격·메모·주소만 갱신**: `V21_OVERRIDES[id] = dict(priceNote="...", address="...")` (결론·팁은 V2 그대로).

## 2) 실방문 상세 — `v2_places.py`의 `V2`에 같은 id로 1객체 (직접 다녀옴만!)

```python
"busan-example": dict(
    conclusion="한 줄 결론 — 어땠는지, 누구에게 맞는지 (예: 토요일 낮 1시 대기 없이 입장, 볼풀장에서 오래 놀았다).",
    visitMeta="2026.12.27(일) · 22개월 쌍둥이",       # 방문 연·월(+요일·시간대) · 당시 아이 개월수
    tips=[                                            # 실제로 겪은 꿀팁 3줄(확인된 내용만, 모자라면 2줄)
        "주차는 기본 1시간 무료 — 나올 때 대기 줄이 생긴다.",
        "유모차 주차는 중간·출구 쪽 두 군데.",
        "볼풀장은 깊지만 아이들이 좋아한다.",
    ],
    reviewUrl="https://smart-kmom.tistory.com/177",   # 비로그인 HTTP 200 확인된 공개 후기 글만. 예약 대기·미공개면 None
    # 필요한 경우에만: desc=(기존 설명 덮어쓰기), address, stroller, parking, pet, priceNote, reviewPending
)
```

### 필드 규칙
| 필드 | 뜻 | 규칙 |
|---|---|---|
| `conclusion` | 한 줄 결론 → places.json의 `summary` | 실방문만. 기존 `summary`는 `desc`로 자동 보존 |
| `visitMeta` | 방문 시점·개월수 | **방문일 당시 개월수** 기준 (오늘 기준 아님) |
| `tips` | 꿀팁 배열(3줄) | 실제 후기·방문 기록에서 확인된 내용만. 지어내기 금지 |
| `reviewUrl` | 공개 후기 버튼 | 2026-12-29처럼 **비로그인 HTTP 200** 확인된 URL만. `None`이면 카드에 "후기 준비중" |
| `visited` | 배지·필터 | `True` = `✓ 직접 다녀옴`, `False` = `가볼 후보` (가볼 후보는 conclusion/visitMeta/tips 비움) |
| `reviewPending` | 후기 준비중 표시 | 예약 발행 대기 글이 있으면 `True` |
| `nursing` / `diaper` | 수유실·기저귀교환대 | `"있음"` / `"없음"` / `null`(미확인, 필터 제외). 개별 확인된 출처가 있을 때만 |
| `marketNote` | 🏷️ 참고 시세 | 가족숙소·체험 공구 시세 DB(2026-12-28 확인)의 확인값만 |

### 제휴·공식 링크 추가 (선택)
`affiliate-config.js`의 해당 키에 `bookingLinks` 배열로 넣고, **실제 발급·클릭 검증된 제휴**만 `verified: true, official: false`로:
```js
"busan-example": {
  verified: true,   // 제휴 링크가 하나라도 검증됐을 때만 true (정렬 가중치)
  bookingLinks: [
    { label: "[부산] 예시 입장권", url: "https://3ha.in/r/000000", verified: true, official: false, priceHint: "12,000원~", note: "당일 사용 불가" },
    { label: "예시 공식 홈페이지", url: "https://example.go.kr/", verified: true, official: true, priceHint: "", note: "공식 안내 · 제휴 아님" }
  ]
}
```
- `official: true` 링크는 버튼에 **`공식 안내 (제휴 아님)`**으로 표시되고 제휴 정렬 가중치를 받지 않습니다.
- 제휴 링크가 없는 유료 장소는 `bookingLinks: []`.

## 3) 재빌드·검증·배포

```sh
cd work/busan-kids-outing-db
python3 build_data.py     # data/places.json 재생성 (콘솔에 total/visited/reviewUrl 개수 출력)
python3 test_ui.py        # dukpy DOM 스텁 검증 → "ALL PASS" 확인
```

배포(GitHub Pages `busan-kids-outing-db/` 폴더만 교체):
```sh
rsync -a --delete --exclude '_bench' --exclude 'shots' --exclude '__pycache__' \
  work/busan-kids-outing-db/ downloads/webapps/busan-kids-outing-db/
# 저장소 clone → busan-kids-outing-db 폴더 교체 → commit → push (deploy-webapps.sh와 같은 방식)
```
배포 후 `https://prettyryongdew-byte.github.io/busan-kids-outing-db/?v=날짜`로 열어 카드·`#p/{id}` 상세·공유 버튼을 확인합니다.

## 4) 체크리스트
- [ ] 방문일 당시 개월수로 `visitMeta` 적음
- [ ] `reviewUrl`은 HTTP 200 확인 (아니면 `None` + `reviewPending: True`)
- [ ] 미확인 시설·수치·후기 문장을 만들지 않음 (수유실·기저귀교환대는 확인된 곳만, 나머지 null)
- [ ] `marketNote`는 출처(공구가/기준가/관측 없음)를 그대로 적음
- [ ] 제휴 링크는 상단 공정위 고지 문구가 유지되는지 확인
- [ ] `python3 build_data.py && python3 test_ui.py` → ALL PASS
