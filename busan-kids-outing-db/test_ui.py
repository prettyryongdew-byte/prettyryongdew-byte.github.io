#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""app.js / affiliate-config.js / places.json v2 정적 검증 (dukpy DOM 스텁, 브라우저 없이).
v2 검증: 직접 다녀옴/가볼 후보 배지·필터, 상세 모달(#p/{id}), 공유·링크 복사 토스트,
         bookingLinks 다중(제휴·공식 안내), 꿀팁·방문 시점, 홈 화면 안내."""
import json, os, re, sys
import dukpy

BASE = os.path.dirname(os.path.abspath(__file__))
places = json.load(open(os.path.join(BASE, "data", "places.json"), encoding="utf-8"))
aff_js = open(os.path.join(BASE, "affiliate-config.js"), encoding="utf-8").read()
app_js = open(os.path.join(BASE, "app.js"), encoding="utf-8").read()
html = open(os.path.join(BASE, "index.html"), encoding="utf-8").read()

fails = []
def check(cond, msg):
    if not cond:
        fails.append(msg)
        print("FAIL:", msg)
    else:
        print("ok:", msg)

# ── 1) 데이터 검증 ─────────────────────────────────────────────────────────
by_id = {p["id"]: p for p in places}
visited = [p for p in places if p.get("visited")]
candidates = [p for p in places if not p.get("visited")]
check(len(places) == 117, "총 117곳 (v2.6: 수록 유지)")
check(len(visited) == 30, "직접 다녀옴 30곳")
check(len(candidates) == 87, "가볼 후보 87곳")
check(all(p.get("visitMeta") and p.get("tips") for p in visited), "직접 다녀옴 전부 visitMeta·tips 있음")
check(all(len(p.get("tips") or []) >= 2 for p in visited), "직접 다녀옴 tips 최소 2줄")
check(sum(1 for p in visited if len(p.get("tips") or []) == 3) >= 25, "직접 다녀옴 대부분 꿀팁 3줄")
check(all(p.get("visitMeta") is None and not p.get("tips") and p.get("reviewUrl") is None for p in candidates),
      "가볼 후보는 visitMeta·tips·reviewUrl 비어 있음")
ok_urls = {"https://smart-kmom.tistory.com/140", "https://smart-kmom.tistory.com/143", "https://smart-kmom.tistory.com/144",
           "https://smart-kmom.tistory.com/145", "https://smart-kmom.tistory.com/148", "https://smart-kmom.tistory.com/150",
           "https://smart-kmom.tistory.com/152", "https://smart-kmom.tistory.com/154", "https://smart-kmom.tistory.com/156",
           "https://smart-kmom.tistory.com/158", "https://smart-kmom.tistory.com/159", "https://smart-kmom.tistory.com/160",
           "https://smart-kmom.tistory.com/162",
           "https://smart-kmom.tistory.com/174", "https://smart-kmom.tistory.com/177"}
rev = {p["reviewUrl"] for p in places if p.get("reviewUrl")}
check(rev == ok_urls, "reviewUrl은 HTTP 200 확인된 공개 후기 15편뿐")
check(sum(1 for p in places if p.get("reviewUrl")) == 16, "reviewUrl 연결 장소 16곳(/159는 오션스테이·파노라마 2곳)")
for pid in ("p-ark-fruit", "national-busan-science-museum", "haeundae-aquarium", "geumsaem-museum", "jeju-hwajowon", "jeju-dolcorisup", "jeonggwan-museum"):
    check(pid in by_id, "장소 존재: " + pid)

# ── v2.1: 새 공개 후기·최신 가격·수유실/기저귀교환대·참고 시세 ─────────────
check(by_id["gyeongju-bress"]["reviewUrl"] == "https://smart-kmom.tistory.com/156" and by_id["gyeongju-bress"]["reviewStatus"] == "실후기"
      and by_id["gyeongju-bress"]["reviewPending"] is False, "브레스커피웍스: 공개 후기 /156 연결·reviewPending 해제")
check(by_id["charseong-arthall"]["visited"] and by_id["charseong-arthall"]["reviewUrl"] == "https://smart-kmom.tistory.com/152",
      "차성아트홀: 신규 직접 다녀옴·공개 후기 /152 연결")
check("clubbd-oasis" in by_id and not by_id["clubbd-oasis"]["visited"], "클럽디 오아시스: 신규 가볼 후보")
sc = by_id["sono-calm-geoje"]["priceNote"]
check("2026-12-27 공식" in sc and "2027-02-25" in sc and "262,000원" in sc and "2027-02-23" in sc,
      "소노캄 거제: 2026-12-27 공식 조회가(2/25 패밀리 Pet 262,000원·2/23 무료 취소) 반영")
check("기저귀 갈이대 없음" in by_id["gyeongju-bress"]["priceNote"] and "보불로 204-8" in by_id["gyeongju-bress"]["address"],
      "브레스커피웍스: /156 기준 주소·가격 메모 최신화")
# 수유실·기저귀교환대는 확인된 곳만 (null=미확인)
for pid in ("busan-museum-of-art", "national-busan-science-museum", "gyeongju-arte-kidspark"):
    check(by_id[pid]["nursing"] == "있음" and by_id[pid]["diaper"] == "있음", "수유실·기저귀교환대 있음: " + pid)
for pid in ("busan-museum", "gimhae-poven"):
    check(by_id[pid]["nursing"] == "있음" and by_id[pid]["diaper"] is None, "수유실만 있음·기저귀교환대 미확인: " + pid)
check(by_id["ulsan-sangsangplay"]["nursing"] == "없음" and by_id["ulsan-sangsangplay"]["diaper"] == "없음", "상상플레이: 수유실·기저귀교환대 없음")
check(by_id["gyeongju-bress"]["diaper"] == "없음" and by_id["gyeongju-bress"]["nursing"] is None, "브레스커피웍스: 기저귀 갈이대 없음(수유실 미확인)")
check(by_id["p-ark-fruit"]["nursing"] is None and by_id["p-ark-fruit"]["diaper"] == "있음", "피아크: 수유실 미확인(null)·기저귀교환대 있음(행안부 표준데이터)")
check(by_id["geumsaem-museum"]["nursing"] is None and by_id["geumsaem-museum"]["diaper"] is None, "금샘미술관: 수유실·기저귀교환대 미확인(null)")
check(sum(1 for p in places if p["nursing"] == "있음") == 36 and sum(1 for p in places if p["nursing"] == "없음") == 11,
      "v2.6 수유실 있음 36·없음 11 (나머지 미확인)")
check(sum(1 for p in places if p["diaper"] == "있음") == 35 and sum(1 for p in places if p["diaper"] == "없음") == 4,
      "v2.6 기저귀교환대 있음 35·없음 4 (나머지 미확인)")
# ── v2.2: TourAPI·부산시 공식·공공데이터포털로 1차 확인한 9곳 ──
for pid in ("busan-library-kkumtteurak", "busan-moca-bookforest", "national-fisheries-museum",
            "busan-marine-natural-history", "jeonggwan-museum", "haeundae-aquarium",
            "lotte-world-busan", "lotte-dept-gwangbok"):
    check(by_id[pid]["nursing"] == "있음" and by_id[pid]["diaper"] == "있음", "v2.2 수유실·기저귀교환대 있음: " + pid)
check(by_id["nakdong-eco-center"]["nursing"] == "있음" and by_id["nakdong-eco-center"]["diaper"] is None,
      "v2.2 낙동강하구에코센터: 수유실 있음(부산시 공식)·기저귀교환대 null 유지")
check(by_id["gijang-beaumonde"]["nursing"] is None and by_id["gijang-beaumonde"]["diaper"] is None,
      "v2.2 확인 안 된 곳은 null 유지(보몽드)")
# ── v2.3: 공개 전환 후기(/158·/159)·신규 4곳·1차 확인 수유실/기저귀 11곳 ──
check(by_id["uljin-wangpicheon-park"]["visited"] and by_id["uljin-wangpicheon-park"]["reviewUrl"] == "https://smart-kmom.tistory.com/158"
      and by_id["uljin-wangpicheon-park"]["reviewPending"] is False and len(by_id["uljin-wangpicheon-park"]["tips"]) == 3,
      "v2.3 울진 왕피천공원: 신규 직접 다녀옴·공개 후기 /158·꿀팁 3줄")
check(by_id["geoje-oceanstay"]["reviewUrl"] == "https://smart-kmom.tistory.com/159" and by_id["geoje-oceanstay"]["reviewPending"] is False
      and by_id["geoje-oceanstay"]["reviewStatus"] == "실후기", "v2.3 거제 오션스테이: /159 연결·예약 대기 해제")
check(by_id["geoje-panorama"]["reviewUrl"] == "https://smart-kmom.tistory.com/159" and by_id["geoje-panorama"]["reviewPending"] is False
      and by_id["geoje-panorama"]["reviewStatus"] == "실후기", "v2.3 거제 파노라마 케이블카: /159 연결·예약 대기 해제")
check(sum(1 for p in places if p.get("reviewPending")) == 8, "예약 대기(reviewPending) 8곳 유지(v2.6 /161~195 재확인 — 새 공개 없음)")
check("10kg 이하 반려견 1마리 무료" in by_id["geoje-oceanstay"]["priceNote"] and "18,000" in by_id["geoje-panorama"]["priceNote"],
      "v2.3 /159 기준 가격 메모 최신화")
for pid in ("nc-busan-univ", "bok-busan-money-museum", "busan-securities-museum"):
    check(pid in by_id and not by_id[pid]["visited"], "v2.3 신규 후보: " + pid)
check(by_id["nc-busan-univ"]["address"] == "부산 금정구 부산대학로63번길 2" and "10:30~22:00" in by_id["nc-busan-univ"]["priceNote"]
      and "원내 유모차 대여 미운영" in by_id["nc-busan-univ"]["priceNote"], "NC백화점 부산대점: 주소·공식 영업시간·유모차 미운영")
check(by_id["bok-busan-money-museum"]["parking"] == "무료" and "10:00~16:00" in by_id["bok-busan-money-museum"]["priceNote"],
      "한국은행 부산 화폐전시관: 무료 주차·평일 10:00~16:00")
check(by_id["busan-securities-museum"]["pet"] == "불가" and "10:00~18:00" in by_id["busan-securities-museum"]["priceNote"]
      and "10분당 500원" in by_id["busan-securities-museum"]["priceNote"], "부산증권박물관: 관람시간·주차·반려동물 불가")
for pid in ("busan-citizens-park", "gimhae-gaya-theme", "geoje-jungledome", "busan-119-safety",
            "geoje-shipbuilding-museum", "gimhae-wood-museum", "nc-busan-univ"):
    check(by_id[pid]["nursing"] == "있음" and by_id[pid]["diaper"] == "있음", "v2.3 수유실·기저귀교환대 있음: " + pid)
for pid in ("national-maritime-museum", "children-creative-edu", "geumjeong-library", "jurye-library-deojaram"):
    check(by_id[pid]["nursing"] == "있음" and by_id[pid]["diaper"] == "있음", "v2.3 기저귀교환대 추가(수유실 기존 있음): " + pid)
check(by_id["f1963"]["nursing"] is None and by_id["f1963"]["diaper"] is None, "v2.3 F1963은 1차 출처 없어 null 유지")
check(by_id["busan-modern-history"]["nursing"] == "없음" and by_id["busan-modern-history"]["diaper"] is None, "v2.6 부산근현대역사관 별관: TourAPI 별관 수유실 없음·기저귀교환대 null")
# 참고 시세 (가족숙소·체험 공구 시세 DB)
mk = {p["id"]: p.get("marketNote") for p in places if p.get("marketNote")}
check(set(mk) == {"sono-calm-geoje", "hanwha-bellvista", "stay-objet", "songdo-spa-haesurang", "jangyu-spaland", "clubbd-oasis"},
      "marketNote 6곳(소노캄·벨버디어·스테이 오브제·해수랑·장유스파랜드·클럽디 오아시스)")
check("252,000원" in mk["sono-calm-geoje"] and "공구가 관측 없음" in mk["sono-calm-geoje"], "소노캄 참고 시세: 여기어때 기준가·공구 관측 없음")
check("277,000원" in mk["hanwha-bellvista"] and "성인4+쌍둥이2 불가" in mk["hanwha-bellvista"], "벨버디어 참고 시세: 기준가·인원 조건")
check("공구·특가 없음" in mk["stay-objet"], "스테이 오브제: 감시 4회차 공구·특가 없음")
check("27,500원" in mk["clubbd-oasis"] and "100% 환불" in mk["clubbd-oasis"], "클럽디 오아시스: 12-15 공구 관측가")
check(by_id["p-ark-fruit"]["marketNote"] is None, "참고 시세 없는 곳은 null")

# ── 2) affiliate-config 검증 ────────────────────────────────────────────────
# 간단 JS 파싱: window.AFFILIATE_CONFIG = {...};
ns = {}
try:
    dukpy.evaljs("""
        var window = this;
        %s
        var __out = JSON.stringify(window.AFFILIATE_CONFIG);
    """ % aff_js, _ns=ns)
except Exception as e:  # pragma: no cover
    pass
# dukpy는 결과를 돌려주지 않으므로 JS에서 다시 읽는다
cfg_raw = dukpy.evaljs("""
    var window = this;
    %s
    JSON.stringify(window.AFFILIATE_CONFIG);
""" % aff_js)
cfg = json.loads(cfg_raw)
links = cfg["links"]
aff_links = [(k, b) for k, v in links.items() for b in (v.get("bookingLinks") or []) if b.get("verified") and not b.get("official")]
official_links = [(k, b) for k, v in links.items() for b in (v.get("bookingLinks") or []) if b.get("verified") and b.get("official")]
check(len(aff_links) == 9, "제휴 verified 링크 9건 유지")
check(all(b["url"].startswith("https://3ha.in/r/") for _, b in aff_links), "제휴 9건 모두 3ha.in/r/ URL")
check(len(official_links) >= 5, "공식 안내(제휴 아님) 링크 5건 이상")
check(all(b.get("official") is True for _, b in official_links), "공식 링크에 official: true")
check(all("bookingLinks" in v and isinstance(v["bookingLinks"], list) for v in links.values()), "모든 키가 bookingLinks 배열 구조")
verified_keys = {k for k, v in links.items() if v.get("verified")}
check(len(verified_keys) == 9, "최상위 verified: true 키 9개(제휴만)")
check(cfg.get("asOf") == "2027-01-02", "affiliate-config.js asOf 2027-01-02 갱신")

# ── 3) app.js 실행 (dukpy DOM 스텁) ─────────────────────────────────────────
harness = r"""
var window = this;
var __places = __PLACES__;
function El(id){ this.id=id; this.innerHTML=''; this.textContent=''; this.value=''; this.attrs={}; this.listeners={}; this.scrollTop=0;
  var self=this;
  this.classList={ _s:{}, add:function(c){self.classList._s[c]=1;}, remove:function(c){delete self.classList._s[c];},
    contains:function(c){return !!self.classList._s[c];} };
}
El.prototype.addEventListener=function(t,f){ this.listeners[t]=f; };
El.prototype.setAttribute=function(k,v){ this.attrs[k]=String(v); };
El.prototype.getAttribute=function(k){ return this.attrs[k]; };
El.prototype.focus=function(){ this.focused=true; };
var els = {};
['kpi','regionChips','visitedToggle','condChips','cards','tableWrap','tbody','empty','count','q','resetBtn','viewToggle','modal','modalCard','toast'].forEach(function(id){ els[id]=new El(id); });
var __docListeners = {};
var document = {
  readyState: 'complete',
  body: { classList: { _s:{}, add:function(c){this._s[c]=1;}, remove:function(c){delete this._s[c];}, contains:function(c){return !!this._s[c];} }, appendChild:function(){}, removeChild:function(){} },
  getElementById: function(id){ return els[id] || null; },
  querySelectorAll: function(sel){ return [ {getAttribute:function(k){return k==='data-view'?'card':null;}, setAttribute:function(){}, }, {getAttribute:function(k){return k==='data-view'?'table':null;}, setAttribute:function(){}, } ]; },
  querySelector: function(){ return null; },
  createElement: function(){ return { style:{}, setAttribute:function(){}, select:function(){} }; },
  execCommand: function(){ return true; },
  addEventListener: function(t,f){ __docListeners[t]=f; }
};
var location = { href: 'https://prettyryongdew-byte.github.io/busan-kids-outing-db/', hash:'', pathname:'/busan-kids-outing-db/', search:'' };
var __replaced = [];
var history = { replaceState: function(a,b,url){ __replaced.push(url); location.hash=''; } };
function P(v){ this.v=v; this.err=null; }
P.prototype.then=function(f,g){ if(this.err){ if(g){ try{ this.v=g(this.err); this.err=null; }catch(e){ this.err=e; } } return this; } try{ var r=f(this.v); if(r instanceof P){ this.err=r.err; this.v=r.v; } else { this.v=r; } }catch(e){ this.err=e; } return this; };
P.prototype.catch=function(f){ if(this.err){ try{ this.v=f(this.err); this.err=null; }catch(e){ this.err=e; } } return this; };
var Promise = { resolve: function(v){ return new P(v); }, reject: function(e){ var p=new P(null); p.err=e; return p; } };
function fetch(url, opts){ return new P({ ok:true, status:200, json:function(){ return new P(__places); } }); }
var localStorage = { _d:{}, getItem:function(k){ return this._d[k]||null; }, setItem:function(k,v){ this._d[k]=String(v); } };
var console = { log:function(){} };
var __shared = null;
var navigator = {
  share: function(d){ __shared = d; return new P(true); },
  clipboard: { writeText: function(t){ __clip = t; return new P(true); } }
};
var __clip = null;
var __timers = [];
function setTimeout(f, ms){ __timers.push(ms); return __timers.length; }
function clearTimeout(id){}
var __winListeners = {};
window.addEventListener = function(t,f){ __winListeners[t]=f; };
"""
harness = harness.replace("__PLACES__", json.dumps(places, ensure_ascii=False))

tail = r"""
var B = window.__BKOD;
var out = {};
B.state.places.length;
out.kpi = document.getElementById('kpi').innerHTML;
out.count = document.getElementById('count').innerHTML;
out.cards = document.getElementById('cards').innerHTML;
out.visitedToggle = document.getElementById('visitedToggle').innerHTML;
out.condChips = document.getElementById('condChips').innerHTML;
out.n_all = B.filtered().length;
B.setVisitedOnly(true);
out.n_visited = B.filtered().length;
out.count_visited = document.getElementById('count').innerHTML;
out.cards_visited = document.getElementById('cards').innerHTML;
B.state.region = '부산'; out.n_visited_busan = B.filtered().length;
B.state.region = '전체';
B.setVisitedOnly(false);
B.state.region = '기장'; out.n_gijang = B.filtered().length;
B.state.region = '전체';
// 검색
B.state.q = '피아크'; out.n_search = B.filtered().length; B.state.q = '';
// v2.1: 수유실·기저귀교환대 필터
B.state.conds = {nursing: true}; out.n_nursing = B.filtered().length;
B.state.conds = {diaper: true}; out.n_diaper = B.filtered().length;
B.state.conds = {nursing: true, diaper: true}; out.n_nursing_diaper = B.filtered().length;
B.state.conds = {};
B.state.q = '수유실'; out.n_q_nursing = B.filtered().length; B.state.q = '';
B.state.q = '기저귀교환대'; out.n_q_diaper = B.filtered().length; B.state.q = '';
out.card_arte = B.cardHtml(B.placeById('gyeongju-arte-kidspark'));
out.card_park = B.cardHtml(B.placeById('p-ark-fruit'));
out.card_sang = B.cardHtml(B.placeById('ulsan-sangsangplay'));
out.card_sono = B.cardHtml(B.placeById('sono-calm-geoje'));
out.card_clubbd = B.cardHtml(B.placeById('clubbd-oasis'));
out.card_aqua = B.cardHtml(B.placeById('haeundae-aquarium'));
out.card_moca = B.cardHtml(B.placeById('busan-moca-bookforest'));
out.card_fisheries = B.cardHtml(B.placeById('national-fisheries-museum'));
out.card_marine = B.cardHtml(B.placeById('busan-marine-natural-history'));
out.card_jeonggwan = B.cardHtml(B.placeById('jeonggwan-museum'));
out.card_lotteworld = B.cardHtml(B.placeById('lotte-world-busan'));
out.card_lottedep = B.cardHtml(B.placeById('lotte-dept-gwangbok'));
out.card_uljin = B.cardHtml(B.placeById('uljin-wangpicheon-park'));
out.card_nc = B.cardHtml(B.placeById('nc-busan-univ'));
out.card_bok = B.cardHtml(B.placeById('bok-busan-money-museum'));
out.card_ksd = B.cardHtml(B.placeById('busan-securities-museum'));
out.detail_uljin = B.detailHtml(B.placeById('uljin-wangpicheon-park'));
out.detail_oceanstay = B.detailHtml(B.placeById('geoje-oceanstay'));
out.detail_panorama = B.detailHtml(B.placeById('geoje-panorama'));
out.detail_nc = B.detailHtml(B.placeById('nc-busan-univ'));
out.detail_bok = B.detailHtml(B.placeById('bok-busan-money-museum'));
out.detail_ksd = B.detailHtml(B.placeById('busan-securities-museum'));
out.detail_library = B.detailHtml(B.placeById('busan-library-kkumtteurak'));
out.detail_nakdong = B.detailHtml(B.placeById('nakdong-eco-center'));
out.detail_sono = B.detailHtml(B.placeById('sono-calm-geoje'));
out.detail_arte = B.detailHtml(B.placeById('gyeongju-arte-kidspark'));
out.detail_park = B.detailHtml(B.placeById('p-ark-fruit'));
out.detail_charseong = B.detailHtml(B.placeById('charseong-arthall'));
out.detail_hanwha = B.detailHtml(B.placeById('hanwha-bellvista'));
// v2.4: 새로 1차 확인한 수유실·기저귀교환대·/160 후기
out.card_climate = B.cardHtml(B.placeById('busan-climate-change'));
out.card_seaworld = B.cardHtml(B.placeById('geoje-seaworld'));
out.card_luge = B.cardHtml(B.placeById('skyline-luge'));
out.card_aisoop = B.cardHtml(B.placeById('geumjeong-aisoop'));
out.card_3d = B.cardHtml(B.placeById('yangsan-3d-science'));
out.card_remak = B.cardHtml(B.placeById('geumjeong-office-remak'));
out.card_miryang = B.cardHtml(B.placeById('miryang-icegol'));
out.card_tongdosa = B.cardHtml(B.placeById('tongdosa-seounam'));
out.detail_tongdosa = B.detailHtml(B.placeById('tongdosa-seounam'));
out.detail_climate = B.detailHtml(B.placeById('busan-climate-change'));
out.detail_aisoop = B.detailHtml(B.placeById('geumjeong-aisoop'));
out.detail_remak = B.detailHtml(B.placeById('geumjeong-office-remak'));
out.detail_seaworld = B.detailHtml(B.placeById('geoje-seaworld'));
// v2.5: /162 송도 스파 해수랑 후기·1차 확인 수유실/기저귀 10곳
out.card_songdo = B.cardHtml(B.placeById('songdo-spa-haesurang'));
out.detail_songdo = B.detailHtml(B.placeById('songdo-spa-haesurang'));
out.card_hwamyeong = B.cardHtml(B.placeById('hwamyeong-arboretum'));
out.detail_hwamyeong = B.detailHtml(B.placeById('hwamyeong-arboretum'));
out.card_panorama = B.cardHtml(B.placeById('geoje-panorama'));
out.card_amethyst = B.cardHtml(B.placeById('ulsan-amethyst-cave'));
out.card_geumgang = B.cardHtml(B.placeById('geumgang-park'));
out.card_apec = B.cardHtml(B.placeById('apec-naru-park'));
out.card_eulsukdo = B.cardHtml(B.placeById('eulsukdo-bird-park'));
out.card_expo = B.cardHtml(B.placeById('gyeongju-expo-park'));
out.detail_expo = B.detailHtml(B.placeById('gyeongju-expo-park'));
out.card_arthall = B.cardHtml(B.placeById('charseong-arthall'));
out.card_andersen = B.cardHtml(B.placeById('andersen-fairytale-village'));
// v2.6: TourAPI 열린관광·행안부 공중화장실로 1차 확인한 수유실/기저귀 12곳
out.card_f1963 = B.cardHtml(B.placeById('f1963'));
out.card_swan = B.cardHtml(B.placeById('swan-yangbunsik'));
out.detail_swan = B.detailHtml(B.placeById('swan-yangbunsik'));
out.card_bokcheon = B.cardHtml(B.placeById('bokcheon-museum'));
out.detail_bokcheon = B.detailHtml(B.placeById('bokcheon-museum'));
out.card_fishresearch = B.cardHtml(B.placeById('busan-fisheries-research'));
out.detail_fishresearch = B.detailHtml(B.placeById('busan-fisheries-research'));
out.card_pnu = B.cardHtml(B.placeById('pnu-museum'));
out.card_uljin = B.cardHtml(B.placeById('uljin-wangpicheon-park'));
out.detail_jeju = B.detailHtml(B.placeById('jeju-hueree'));
out.detail_hwamyeongeco = B.detailHtml(B.placeById('hwamyeong-eco-park'));
out.card_hwamyeongeco = B.cardHtml(B.placeById('hwamyeong-eco-park'));
// booking links
out.aquarium_links = B.bookingLinksOf(B.placeById('haeundae-aquarium'));
out.aquarium_aff = !!B.verifiedAffiliate(B.placeById('haeundae-aquarium'));
out.science_links = B.bookingLinksOf(B.placeById('national-busan-science-museum'));
out.science_aff = !!B.verifiedAffiliate(B.placeById('national-busan-science-museum'));
out.skyline_aff = !!B.verifiedAffiliate(B.placeById('skyline-luge'));
out.luge_links = B.bookingLinksOf(B.placeById('skyline-luge'));
// 상세 모달
out.detail_park = B.detailHtml(B.placeById('p-ark-fruit'));
out.detail_skyline = B.detailHtml(B.placeById('skyline-luge'));
out.detail_aqua = B.detailHtml(B.placeById('haeundae-aquarium'));
B.openDetail('p-ark-fruit');
out.modal_id = B.state.modalId;
out.hash_after_open = location.hash;
out.parse = B.parseHash();
out.modal_html = document.getElementById('modalCard').innerHTML;
out.modal_hidden = document.getElementById('modal').classList.contains('hide');
out.permalink = B.permalink(B.placeById('p-ark-fruit'));
B.closeDetail();
out.modal_id_after_close = B.state.modalId;
out.hash_after_close = location.hash;
// 해시 직접 진입
location.hash = '#p/geumsaem-museum';
__winListeners['hashchange']();
out.hash_open_id = B.state.modalId;
out.hash_open_html = document.getElementById('modalCard').innerHTML;
// 없는 해시
B.closeDetail();
location.hash = '#p/does-not-exist';
__winListeners['hashchange']();
out.toast_missing = document.getElementById('toast').textContent;
location.hash = '';
// 공유·복사
B.copyLink(B.placeById('p-ark-fruit'));
out.toast_copy = document.getElementById('toast').textContent;
out.clip = __clip;
B.sharePlace(B.placeById('p-ark-fruit'));
out.shared = __shared;
out.toast_share = document.getElementById('toast').textContent;
// 표 보기
B.setView('table');
out.table = document.getElementById('tbody').innerHTML;
B.setView('card');
JSON.stringify(out);
"""

res = dukpy.evaljs(harness + "\n" + aff_js + "\n" + app_js + "\n" + tail)
out = json.loads(res)

check("117" in out["kpi"] and "30" in out["kpi"] and "87" in out["kpi"], "KPI: 117 / 30 / 87")
check("<b>117</b>" in out["count"], "카운트 117곳")
check("직접 다녀옴" in out["cards"] and "가볼 후보" in out["cards"], "카드에 직접 다녀옴·가볼 후보 배지")
check("data-visited=\"all\"" in out["visitedToggle"] and "data-visited=\"only\"" in out["visitedToggle"], "방문 여부 토글(전체/직접 다녀옴만) 렌더")
check(out["n_all"] == 117, "필터 없음 → 117")
check(out["n_visited"] == 30, "직접 다녀옴만 → 30")
check("30" in out["count_visited"] and "직접 다녀옴만" in out["count_visited"], "카운트에 직접 다녀옴만 표시")
check("가볼 후보" not in out["cards_visited"].split('class="badge candidate"')[1] if False else out["cards_visited"].count('class="badge candidate"') == 0, "직접 다녀옴만 필터 시 가볼 후보 카드 없음")
check(out["cards_visited"].count('class="badge visited"') == 30, "직접 다녀옴 배지 30개")
check(out["n_visited_busan"] == 16, "부산 + 직접 다녀옴만 → 16 (차성아트홀 추가)")
check(out["n_search"] == 2 or out["n_search"] >= 1, "검색 '피아크' → 1곳 이상")
check(len(out["aquarium_links"]) == 2 and out["aquarium_aff"], "아쿠아리움: 제휴 1 + 공식 1, 제휴 있음")
check(sum(1 for b in out["aquarium_links"] if b.get("official")) == 1, "아쿠아리움 공식 안내 링크 official=true")
check(len(out["science_links"]) == 1 and out["science_links"][0].get("official") and not out["science_aff"], "과학관: 공식만, 제휴 아님")
check(out["skyline_aff"] and len(out["luge_links"]) == 1, "스카이라인 루지 제휴 1건")
check("✓ 직접 다녀옴" in out["detail_park"] and "꿀팁 3줄" in out["detail_park"], "피아크 상세: 직접 다녀옴·꿀팁 3줄")
check("2026.12.26(토)" in out["detail_park"] and "볼풀장" in out["detail_park"], "피아크 상세: 방문 시점·꿀팁 내용")
check("#p/p-ark-fruit" in out["detail_park"], "피아크 상세: 공유 URL #p/p-ark-fruit")
check("친구에게 공유하기" in out["detail_park"] and "링크 복사" in out["detail_park"], "상세: 친구에게 공유하기·링크 복사 버튼")
check("https://smart-kmom.tistory.com/174" in out["detail_park"], "피아크 상세: 스마트케이맘 후기 링크")
check("꿀팁 3줄" not in out["detail_skyline"] and "가볼 후보" in out["detail_skyline"], "가볼 후보 상세: 꿀팁 없음·가볼 후보 배지")
check("공식 안내" in out["detail_aqua"] and "(제휴 아님)" in out["detail_aqua"], "아쿠아리움 상세: 공식 안내(제휴 아님)")
check(out["modal_id"] == "p-ark-fruit", "openDetail → state.modalId")
check(out["hash_after_open"] == "#p/p-ark-fruit", "openDetail → 해시 #p/p-ark-fruit")
check(out["parse"] == "p-ark-fruit", "parseHash → p-ark-fruit")
check(out["modal_hidden"] is False, "모달 표시")
check(out["permalink"].endswith("#p/p-ark-fruit"), "permalink가 #p/{id} 포함")
check(out["modal_id_after_close"] is None and out["hash_after_close"] == "", "closeDetail → 모달 닫고 해시 제거")
check(out["hash_open_id"] == "geumsaem-museum" and "금샘미술관" in out["hash_open_html"], "해시 #p/geumsaem-museum 직접 진입 → 상세 열림")
check("해당 장소를 찾을 수 없어요" in out["toast_missing"], "없는 #p/... → 안내 토스트")
check(out["toast_copy"] == "링크 복사됨", "링크 복사 → '링크 복사됨' 토스트")
check(out["clip"] and out["clip"].endswith("#p/p-ark-fruit"), "클립보드에 공유 URL 복사")
check(out["shared"] and out["shared"]["url"].endswith("#p/p-ark-fruit") and "title" in out["shared"], "Web Share API 호출(url/title/text)")
check("직접 다녀옴" in out["table"] and "가볼 후보" in out["table"] and "상세" in out["table"], "표 보기에 방문 배지·상세 버튼")

# ── v2.1 UI 검증: 수유실·기저귀교환대 필터·표시, 참고 시세, 새 후기 ─────────
check('data-cond="nursing"' in out["condChips"] and 'data-cond="diaper"' in out["condChips"] and "수유실 있음" in out["condChips"] and "기저귀교환대 있음" in out["condChips"],
      "조건 칩에 수유실 있음·기저귀교환대 있음 추가")
check(out["n_nursing"] == 36, "v2.6 수유실 있음 필터 → 36곳 (미확인 제외)")
check(out["n_diaper"] == 35, "v2.6 기저귀교환대 있음 필터 → 35곳 (미확인 제외)")
check(out["n_nursing_diaper"] == 25, "v2.6 수유실 + 기저귀교환대 AND → 25곳")
check(out["n_q_nursing"] == 48, "v2.6 검색 '수유실' → 48곳(있음 36·없음 11·기타 1)")
check(out["n_q_diaper"] == 40, "v2.6 검색 '기저귀교환대' → 40곳(있음 35·없음 4·기타 1)")
check("🍼 수유실 <b>있음</b>" in out["card_arte"] and "🧷 기저귀교환대 <b>있음</b>" in out["card_arte"], "카드에 수유실·기저귀교환대 있음 표시")
check("🍼 수유실 <b>미확인</b>" in out["card_f1963"] and "🧷 기저귀교환대 <b>미확인</b>" in out["card_f1963"], "미확인은 카드에 미확인 표시(F1963)")
check("🍼 수유실 <b>없음</b>" in out["card_sang"] and "🧷 기저귀교환대 <b>없음</b>" in out["card_sang"], "없음도 카드에 표시")
check("<th scope=\"col\">수유·기저귀</th>" in html and 'class="facility"' in out["table"], "비교 표에 수유·기저귀 열")
check("<dt>🍼 수유실</dt><dd>있음</dd>" in out["detail_arte"], "상세 모달에 수유실 항목")
check("<dt>🧷 기저귀교환대</dt><dd>있음</dd>" in out["detail_arte"] and "<dt>🧷 기저귀교환대</dt><dd>미확인</dd>" in out["detail_sono"], "상세 모달에 기저귀교환대 항목")
check("참고 시세" in out["card_sono"] and "252,000원" in out["card_sono"] and "가족숙소·체험 공구 시세 DB" in out["card_sono"], "소노캄 카드에 참고 시세")
check("참고 시세" in out["card_clubbd"] and "27,500원" in out["card_clubbd"], "클럽디 오아시스 카드에 참고 시세(공구가)")
check("🏷️ 참고 시세</h3>" in out["detail_sono"] and "여기어때 기준가" in out["detail_sono"] and "출처: 가족숙소·체험 공구 시세 DB" in out["detail_sono"], "상세 모달에 참고 시세 섹션·출처")
check("참고 시세" not in out["detail_park"], "참고 시세 없는 곳은 섹션 없음")
check("252,000원" in out["detail_hanwha"] or "277,000원" in out["detail_hanwha"], "벨버디어 상세에 참고 시세")
check("https://smart-kmom.tistory.com/152" in out["detail_charseong"] and "꿀팁 3줄" in out["detail_charseong"], "차성아트홀 상세: 후기 /152·꿀팁 3줄")
# v2.2: 새로 채운 곳의 카드·상세 표시
check("🍼 수유실 <b>있음</b>" in out["card_aqua"] and "🧷 기저귀교환대 <b>있음</b>" in out["card_aqua"], "v2.2 카드: 씨라이프 부산 수유실·기저귀교환대 있음")
check("<dt>🍼 수유실</dt><dd>있음</dd>" in out["detail_library"] and "<dt>🧷 기저귀교환대</dt><dd>있음</dd>" in out["detail_library"], "v2.2 상세: 부산도서관 꿈뜨락 수유실·기저귀교환대 있음")
check("<dt>🍼 수유실</dt><dd>있음</dd>" in out["detail_nakdong"] and "<dt>🧷 기저귀교환대</dt><dd>미확인</dd>" in out["detail_nakdong"], "v2.2 상세: 낙동강하구에코센터 수유실 있음·기저귀교환대 미확인")
check("🍼 수유실 <b>있음</b>" in out["card_moca"] and "🧷 기저귀교환대 <b>있음</b>" in out["card_moca"], "v2.2 카드: 부산현대미술관 수유실·기저귀교환대 있음")
check("🍼 수유실 <b>있음</b>" in out["card_fisheries"] and "🧷 기저귀교환대 <b>있음</b>" in out["card_fisheries"], "v2.2 카드: 국립수산과학관 수유실·기저귀교환대 있음")
check("🍼 수유실 <b>있음</b>" in out["card_marine"] and "🧷 기저귀교환대 <b>있음</b>" in out["card_marine"], "v2.2 카드: 부산해양자연사박물관 수유실·기저귀교환대 있음")
check("🍼 수유실 <b>있음</b>" in out["card_jeonggwan"] and "🧷 기저귀교환대 <b>있음</b>" in out["card_jeonggwan"], "v2.2 카드: 정관박물관 수유실·기저귀교환대 있음")
check("🍼 수유실 <b>있음</b>" in out["card_lotteworld"] and "🧷 기저귀교환대 <b>있음</b>" in out["card_lotteworld"], "v2.2 카드: 롯데월드 어드벤처 부산 수유실·기저귀교환대 있음")
check("🍼 수유실 <b>있음</b>" in out["card_lottedep"], "v2.2 카드: 롯데백화점 광복점 수유실 있음")
# v2.3: 신규 장소·후기 연결·수유실/기저귀 표시
check("울진 왕피천공원" in out["card_uljin"] and "스마트케이맘 후기" in out["card_uljin"] and "/158" in out["card_uljin"], "v2.3 카드: 울진 왕피천공원·후기 /158")
check("https://smart-kmom.tistory.com/158" in out["detail_uljin"] and "2026.04.17" in out["detail_uljin"] and "꿀팁 3줄" in out["detail_uljin"], "v2.3 상세: 울진 왕피천공원 후기 /158·방문 시점·꿀팁")
check("https://smart-kmom.tistory.com/159" in out["detail_oceanstay"] and "https://smart-kmom.tistory.com/159" in out["detail_panorama"]
      and "후기 준비중" not in out["detail_oceanstay"] and "후기 준비중" not in out["detail_panorama"], "v2.3 상세: 거제 2곳 /159 후기 연결·후기 준비중 해제")
check("🍼 수유실 <b>있음</b>" in out["card_nc"] and "🧷 기저귀교환대 <b>있음</b>" in out["card_nc"], "v2.3 카드: NC백화점 부산대점 수유실·기저귀교환대 있음")
check("<dt>🍼 수유실</dt><dd>미확인</dd>" in out["detail_bok"] and "<dt>🧷 기저귀교환대</dt><dd>미확인</dd>" in out["detail_ksd"],
      "v2.3 후보 상세: 한국은행·증권박물관은 미확인 유지")
check("한국은행 부산본부 화폐전시관" in out["card_bok"] and "부산증권박물관" in out["card_ksd"],
      "v2.3 카드: 한국은행 화폐전시관·부산증권박물관")
check("<dt>🍼 수유실</dt><dd>있음</dd>" in out["detail_nc"] and "<dt>🧷 기저귀교환대</dt><dd>있음</dd>" in out["detail_nc"], "v2.3 상세: NC백화점 부산대점 수유실·기저귀 항목")

# ── v2.4: /160 통도사 서운암 후기 연결·주소/요금, 1차 확인 수유실/기저귀 8곳 ──
check(by_id["tongdosa-seounam"]["reviewUrl"] == "https://smart-kmom.tistory.com/160" and by_id["tongdosa-seounam"]["reviewPending"] is False
      and by_id["tongdosa-seounam"]["reviewStatus"] == "실후기", "v2.4 통도사 서운암: /160 연결·예약 대기 해제")
check("통도사로 108" in by_id["tongdosa-seounam"]["address"] and "08:30~17:30" in by_id["tongdosa-seounam"]["priceNote"]
      and "15,000원" in by_id["tongdosa-seounam"]["priceNote"], "v2.4 통도사 서운암: /160 기준 주소·요금 메모")
check(by_id["busan-climate-change"]["nursing"] == "없음" and by_id["busan-climate-change"]["diaper"] == "있음", "v2.4 부산기후변화체험관: 수유실 없음·기저귀교환대 있음")
check(by_id["miryang-icegol"]["nursing"] == "없음" and by_id["miryang-icegol"]["diaper"] is None, "v2.4 밀양 얼음골 케이블카: 수유실 없음·기저귀교환대 null")
for pid in ("skyline-luge", "geoje-seaworld", "yangsan-3d-science"):
    check(by_id[pid]["nursing"] == "있음" and by_id[pid]["diaper"] is None, "v2.4 수유실 있음(기저귀 null): " + pid)
check(by_id["geumjeong-aisoop"]["nursing"] == "없음" and by_id["geumjeong-aisoop"]["diaper"] == "없음", "v2.4 금정아이숲 들락날락: 수유실·기저귀교환대 없음")
check(by_id["geumjeong-office-remak"]["nursing"] == "있음" and by_id["geumjeong-office-remak"]["diaper"] == "있음", "v2.4 금정구청 들락날락: 금정구청 본관 1층 가족수유실 있음")
check(by_id["tongdosa-seounam"]["diaper"] == "없음" and by_id["tongdosa-seounam"]["nursing"] is None, "v2.4 통도사 서운암: /160 기저귀 갈 곳 없음·수유실 null")
check(by_id["bokcheon-museum"]["nursing"] is None and by_id["gimhae-jinyeong-rail"]["nursing"] is None
      and by_id["geumsaem-museum"]["nursing"] is None, "v2.4 상충·미조사(복천박물관·진영역철도박물관·금샘미술관) null 유지")
check("https://smart-kmom.tistory.com/160" in out["detail_tongdosa"] and "후기 준비중" not in out["detail_tongdosa"],
      "v2.4 상세: 통도사 서운암 /160 후기 연결")
check("스마트케이맘 후기" in out["card_tongdosa"] and "/160" in out["card_tongdosa"],
      "v2.4 카드: 통도사 서운암 /160 후기")
check("🍼 수유실 <b>없음</b>" in out["card_climate"] and "🧷 기저귀교환대 <b>있음</b>" in out["card_climate"],
      "v2.4 카드: 부산기후변화체험관 수유실 없음·기저귀교환대 있음")
check("<dt>🍼 수유실</dt><dd>있음</dd>" in out["detail_seaworld"] and "<dt>🧷 기저귀교환대</dt><dd>미확인</dd>" in out["detail_seaworld"],
      "v2.4 상세: 거제씨월드 수유실 있음·기저귀교환대 미확인")
check("🍼 수유실 <b>있음</b>" in out["card_luge"], "v2.4 카드: 스카이라인 루지 수유실 있음")
check("<dt>🍼 수유실</dt><dd>없음</dd>" in out["detail_aisoop"] and "<dt>🧷 기저귀교환대</dt><dd>없음</dd>" in out["detail_aisoop"],
      "v2.4 상세: 금정아이숲 들락날락 수유실·기저귀교환대 없음")
check("<dt>🍼 수유실</dt><dd>있음</dd>" in out["detail_remak"] and "<dt>🧷 기저귀교환대</dt><dd>있음</dd>" in out["detail_remak"],
      "v2.4 상세: 금정구청 들락날락 수유실·기저귀교환대 있음")
check("🍼 수유실 <b>있음</b>" in out["card_3d"] and "🍼 수유실 <b>없음</b>" in out["card_miryang"],
      "v2.4 카드: 양산 3D과학체험관 수유실 있음·밀양 얼음골케이블카 없음")

# ── 4) index.html 검증 ──────────────────────────────────────────────────────
# ── v2.5: /162 송도 스파 해수랑 후기·1차 확인 수유실/기저귀 10곳 ──
check(by_id["songdo-spa-haesurang"]["reviewUrl"] == "https://smart-kmom.tistory.com/162" and by_id["songdo-spa-haesurang"]["reviewPending"] is False
      and by_id["songdo-spa-haesurang"]["reviewStatus"] == "실후기", "v2.5 송도 스파 해수랑: /162 연결·예약 대기 해제")
check("70,000원" in by_id["songdo-spa-haesurang"]["priceNote"] and "2·5호 09:30" in by_id["songdo-spa-haesurang"]["priceNote"]
      and "12개월 미만 무료" in by_id["songdo-spa-haesurang"]["priceNote"], "v2.5 송도 스파 해수랑: /162 기준 요금·시작 시간 메모")
check("https://smart-kmom.tistory.com/162" in out["detail_songdo"] and "후기 준비중" not in out["detail_songdo"],
      "v2.5 상세: 송도 스파 해수랑 /162 후기 연결")
check("스마트케이맘 후기" in out["card_songdo"] and "/162" in out["card_songdo"], "v2.5 카드: 송도 스파 해수랑 /162 후기")
check(by_id["hwamyeong-arboretum"]["nursing"] == "없음" and by_id["hwamyeong-arboretum"]["diaper"] == "있음", "v2.5 화명수목원: 수유실 없음(TourAPI)·기저귀교환대 있음(행안부)")
check(by_id["geoje-panorama"]["nursing"] == "있음" and by_id["geoje-panorama"]["diaper"] is None, "v2.5 거제 파노라마 케이블카(거제케이블카): 수유실 있음·기저귀교환대 null")
check(by_id["ulsan-amethyst-cave"]["nursing"] == "없음" and by_id["ulsan-amethyst-cave"]["diaper"] is None, "v2.5 울산 자수정동굴나라: 수유실 없음(TourAPI)·기저귀교환대 null")
for pid in ("geumgang-park", "apec-naru-park", "eulsukdo-bird-park", "p-ark-fruit", "charseong-arthall"):
    check(by_id[pid]["diaper"] == "있음" and by_id[pid]["nursing"] is None, "v2.5 기저귀교환대 있음(행안부)·수유실 null: " + pid)
check(by_id["andersen-fairytale-village"]["diaper"] == "있음" and by_id["andersen-fairytale-village"]["nursing"] == "있음",
      "v2.5/v2.6 안데르센 동화마을: 기저귀교환대 있음(행안부)·수유실 있음(TourAPI 2026-12-31)")
check(by_id["gyeongju-expo-park"]["nursing"] == "있음" and by_id["gyeongju-expo-park"]["diaper"] == "있음"
      and "경감로 614" in by_id["gyeongju-expo-park"]["address"], "v2.5 경주 엑스포대공원(경주APEC기념공원): 수유실·기저귀교환대 있음·주소")
check(by_id["gimhae-hwapocheon"]["nursing"] is None and by_id["gimhae-hwapocheon"]["diaper"] is None
      and by_id["gimhae-jinyeong-rail"]["nursing"] is None and by_id["gimhae-jinyeong-rail"]["diaper"] is None
      and by_id["uljin-wangpicheon-park"]["diaper"] is None,
      "v2.5/v2.6 화포천습지과학관·진영역철도박물관 null 유지·왕피천공원 기저귀 null(수유실은 v2.6 있음)")
check("🍼 수유실 <b>없음</b>" in out["card_hwamyeong"] and "🧷 기저귀교환대 <b>있음</b>" in out["card_hwamyeong"],
      "v2.5 카드: 화명수목원 수유실 없음·기저귀교환대 있음")
check("<dt>🧷 기저귀교환대</dt><dd>있음</dd>" in out["detail_hwamyeong"] and "<dt>🍼 수유실</dt><dd>없음</dd>" in out["detail_hwamyeong"],
      "v2.5 상세: 화명수목원 수유실 없음·기저귀교환대 있음")
check("🍼 수유실 <b>있음</b>" in out["card_panorama"], "v2.5 카드: 거제 파노라마 케이블카 수유실 있음")
check("🍼 수유실 <b>없음</b>" in out["card_amethyst"], "v2.5 카드: 울산 자수정동굴나라 수유실 없음")
check("🧷 기저귀교환대 <b>있음</b>" in out["card_geumgang"] and "🧷 기저귀교환대 <b>있음</b>" in out["card_apec"]
      and "🧷 기저귀교환대 <b>있음</b>" in out["card_eulsukdo"], "v2.5 카드: 금강공원·APEC나루공원·을숙도 철새공원 피크닉광장 기저귀교환대 있음")
check("🍼 수유실 <b>있음</b>" in out["card_expo"] and "🧷 기저귀교환대 <b>있음</b>" in out["card_expo"],
      "v2.5 카드: 경주 엑스포대공원 수유실·기저귀교환대 있음")
check("<dt>🍼 수유실</dt><dd>있음</dd>" in out["detail_expo"] and "<dt>🧷 기저귀교환대</dt><dd>있음</dd>" in out["detail_expo"],
      "v2.5 상세: 경주 엑스포대공원 수유실·기저귀교환대 있음")
check("🧷 기저귀교환대 <b>있음</b>" in out["card_arthall"] and "🧷 기저귀교환대 <b>있음</b>" in out["card_andersen"]
      and "🧷 기저귀교환대 <b>있음</b>" in out["card_park"], "v2.5 카드: 차성아트홀(기장군청)·안데르센 동화마을·피아크 기저귀교환대 있음")

# ── v2.6: TourAPI 열린관광·행안부 공중화장실로 1차 확인한 수유실/기저귀 12곳 ──
for pid in ("jeju-hueree", "uljin-wangpicheon-park", "sono-calm-geoje", "hwamyeong-eco-park"):
    check(by_id[pid]["nursing"] == "있음" and by_id[pid]["diaper"] is None, "v2.6 수유실 있음(TourAPI)·기저귀교환대 null: " + pid)
for pid in ("busan-modern-history", "pnu-museum", "seogwipo-cruise", "jeju-hwajowon"):
    check(by_id[pid]["nursing"] == "없음" and by_id[pid]["diaper"] is None, "v2.6 수유실 없음(TourAPI)·기저귀교환대 null: " + pid)
check(by_id["swan-yangbunsik"]["nursing"] == "없음" and by_id["swan-yangbunsik"]["diaper"] == "있음",
      "v2.6 스완양분식 피아크가든점: 수유실 없음·기저귀교환대 있음(TourAPI 기타상세 '유아용 식기, 기저귀교환대, 유아 화장실')")
check(by_id["bokcheon-museum"]["diaper"] == "있음" and by_id["bokcheon-museum"]["nursing"] is None,
      "v2.6 복천박물관: 기저귀교환대 있음(행안부)·수유실 null(상충 유지)")
check(by_id["busan-fisheries-research"]["diaper"] == "있음" and by_id["busan-fisheries-research"]["nursing"] is None
      and "명지오션시티7로 12" in by_id["busan-fisheries-research"]["address"],
      "v2.6 부산수산자원연구소: 기저귀교환대 있음(행안부 수산자원연구소 휴게동)·주소 보강")
for pid in ("f1963", "beomeosa-museum", "gimhae-hwapocheon", "gimhae-jinyeong-rail", "yangsan-movie-factory", "oncheoncheon"):
    check(by_id[pid]["nursing"] is None and by_id[pid]["diaper"] is None, "v2.6 미조사·제외 null 유지: " + pid)
check(by_id["p-ark-fruit"]["nursing"] is None and by_id["p-ark-fruit"]["diaper"] == "있음", "v2.6 피아크 수유실 null 유지(TourAPI 미조사)")
check("🍼 수유실 <b>있음</b>" in out["card_andersen"] and "<dt>🍼 수유실</dt><dd>있음</dd>" in out["detail_jeju"],
      "v2.6 카드/상세: 안데르센 동화마을 수유실 있음·휴애리 수유실 있음")
check("🍼 수유실 <b>있음</b>" in out["card_uljin"] and "🍼 수유실 <b>있음</b>" in out["card_sono"] and "🧷 기저귀교환대 <b>미확인</b>" in out["card_sono"],
      "v2.6 카드: 울진 왕피천공원·소노캄 거제 수유실 있음(소노캄 기저귀 미확인)")
check("🍼 수유실 <b>있음</b>" in out["card_hwamyeongeco"] and "<dt>🍼 수유실</dt><dd>있음</dd>" in out["detail_hwamyeongeco"],
      "v2.6 카드/상세: 화명생태공원 수유실 있음")
check("🍼 수유실 <b>없음</b>" in out["card_swan"] and "🧷 기저귀교환대 <b>있음</b>" in out["card_swan"]
      and "<dt>🧷 기저귀교환대</dt><dd>있음</dd>" in out["detail_swan"], "v2.6 카드/상세: 스완양분식 피아크가든점 수유실 없음·기저귀교환대 있음")
check("🧷 기저귀교환대 <b>있음</b>" in out["card_bokcheon"] and "<dt>🍼 수유실</dt><dd>미확인</dd>" in out["detail_bokcheon"],
      "v2.6 카드/상세: 복천박물관 기저귀교환대 있음·수유실 미확인")
check("🧷 기저귀교환대 <b>있음</b>" in out["card_fishresearch"] and "명지오션시티7로 12" in out["detail_fishresearch"],
      "v2.6 카드/상세: 부산수산자원연구소 기저귀교환대 있음·주소")
check("🍼 수유실 <b>없음</b>" in out["card_pnu"] and "🧷 기저귀교환대 <b>미확인</b>" in out["card_pnu"],
      "v2.6 카드: 부산대학교 박물관 수유실 없음(TourAPI)·기저귀 미확인")

check("공정위 고지" in html and "ftc-banner" in html, "상단 고정 공정위 고지 배너")
check("visitedToggle" in html and "modal" in html and "toast" in html, "index.html: 방문 여부 토글·모달·토스트 요소")
check("홈 화면에 추가하면 앱처럼 쓸 수 있어요" in html, "하단 홈 화면 추가 안내")
check("공식 안내 (제휴 아님)" in html, "공정위 문구에 공식 안내 제휴 아님 명시")
prev_html = open(os.path.join(BASE, "preview-390.html"), encoding="utf-8").read()
check("app.js?v=10" in html and "styles.css?v=10" in html and "affiliate-config.js?v=10" in html and "./?v=10" in prev_html,
      "v2.6 캐시 버스팅 ?v=10 (index.html 스크립트·preview-390 iframe)")
check("2027-01-02" in html and "v2.6" in html, "index.html 기준일·버전 v2.6 표기")

print()
if fails:
    print("FAILED %d" % len(fails))
    sys.exit(1)
print("ALL PASS")
