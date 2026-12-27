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
check(len(places) == 111, "총 111곳 (기존 107 + 실방문 신규 4)")
check(len(visited) == 28, "직접 다녀옴 28곳")
check(len(candidates) == 83, "가볼 후보 83곳")
check(all(p.get("visitMeta") and p.get("tips") for p in visited), "직접 다녀옴 전부 visitMeta·tips 있음")
check(all(len(p.get("tips") or []) >= 2 for p in visited), "직접 다녀옴 tips 최소 2줄")
check(sum(1 for p in visited if len(p.get("tips") or []) == 3) >= 25, "직접 다녀옴 대부분 꿀팁 3줄")
check(all(p.get("visitMeta") is None and not p.get("tips") and p.get("reviewUrl") is None for p in candidates),
      "가볼 후보는 visitMeta·tips·reviewUrl 비어 있음")
ok_urls = {"https://smart-kmom.tistory.com/140", "https://smart-kmom.tistory.com/143", "https://smart-kmom.tistory.com/144",
           "https://smart-kmom.tistory.com/145", "https://smart-kmom.tistory.com/148", "https://smart-kmom.tistory.com/150",
           "https://smart-kmom.tistory.com/154", "https://smart-kmom.tistory.com/174", "https://smart-kmom.tistory.com/177"}
rev = {p["reviewUrl"] for p in places if p.get("reviewUrl")}
check(rev == ok_urls, "reviewUrl은 HTTP 200 확인된 공개 후기 9편뿐")
for pid in ("p-ark-fruit", "national-busan-science-museum", "haeundae-aquarium", "geumsaem-museum", "jeju-hwajowon", "jeju-dolcorisup", "jeonggwan-museum"):
    check(pid in by_id, "장소 존재: " + pid)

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

check("111" in out["kpi"] and "28" in out["kpi"] and "83" in out["kpi"], "KPI: 111 / 28 / 83")
check("<b>111</b>" in out["count"], "카운트 111곳")
check("직접 다녀옴" in out["cards"] and "가볼 후보" in out["cards"], "카드에 직접 다녀옴·가볼 후보 배지")
check("data-visited=\"all\"" in out["visitedToggle"] and "data-visited=\"only\"" in out["visitedToggle"], "방문 여부 토글(전체/직접 다녀옴만) 렌더")
check(out["n_all"] == 111, "필터 없음 → 111")
check(out["n_visited"] == 28, "직접 다녀옴만 → 28")
check("28" in out["count_visited"] and "직접 다녀옴만" in out["count_visited"], "카운트에 직접 다녀옴만 표시")
check("가볼 후보" not in out["cards_visited"].split('class="badge candidate"')[1] if False else out["cards_visited"].count('class="badge candidate"') == 0, "직접 다녀옴만 필터 시 가볼 후보 카드 없음")
check(out["cards_visited"].count('class="badge visited"') == 28, "직접 다녀옴 배지 28개")
check(out["n_visited_busan"] == 15, "부산 + 직접 다녀옴만 → 15 (실측)")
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

# ── 4) index.html 검증 ──────────────────────────────────────────────────────
check("공정위 고지" in html and "ftc-banner" in html, "상단 고정 공정위 고지 배너")
check("visitedToggle" in html and "modal" in html and "toast" in html, "index.html: 방문 여부 토글·모달·토스트 요소")
check("홈 화면에 추가하면 앱처럼 쓸 수 있어요" in html, "하단 홈 화면 추가 안내")
check("공식 안내 (제휴 아님)" in html, "공정위 문구에 공식 안내 제휴 아님 명시")

print()
if fails:
    print("FAILED %d" % len(fails))
    sys.exit(1)
print("ALL PASS")
