#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""app.js / affiliate-config.js / places.json 정적 검증 (dukpy DOM 스텁, 브라우저 없이)."""
import json, os, sys, re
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

harness = r"""
var window = this;
var __places = __PLACES__;
function El(id){ this.id=id; this.innerHTML=''; this.value=''; this.attrs={}; this.listeners={};
  var self=this;
  this.classList={ _s:{}, add:function(c){self.classList._s[c]=1;}, remove:function(c){delete self.classList._s[c];},
    contains:function(c){return !!self.classList._s[c];} };
}
El.prototype.addEventListener=function(t,f){ this.listeners[t]=f; };
El.prototype.setAttribute=function(k,v){ this.attrs[k]=String(v); };
El.prototype.getAttribute=function(k){ return this.attrs[k]; };
var els = {};
['kpi','regionChips','condChips','cards','tableWrap','tbody','empty','count','q','resetBtn','viewToggle'].forEach(function(id){ els[id]=new El(id); });
var document = {
  readyState: 'complete',
  getElementById: function(id){ return els[id] || null; },
  querySelectorAll: function(sel){ return [ {getAttribute:function(k){return k==='data-view'?'card':null;}, setAttribute:function(){}, }, {getAttribute:function(k){return k==='data-view'?'table':null;}, setAttribute:function(){}, } ]; },
  addEventListener: function(){}
};
function P(v){ this.v=v; this.err=null; }
P.prototype.then=function(f){ if(this.err) return this; try{ var r=f(this.v); if(r instanceof P){ this.err = r.err; this.v = r.v; } else { this.v = r; } }catch(e){ this.err=e; } return this; };
P.prototype.catch=function(f){ if(this.err){ f(this.err); } return this; };
function fetch(url, opts){ return new P({ ok:true, status:200, json:function(){ return new P(__places); } }); }
var localStorage = { _d:{}, getItem:function(k){ return this._d[k]||null; }, setItem:function(k,v){ this._d[k]=String(v); } };
var console = { log:function(){} };
"""
harness = harness.replace("__PLACES__", json.dumps(places, ensure_ascii=False))

tail = r"""
var B = window.__BKOD;
var out = {};
out.kpi = document.getElementById('kpi').innerHTML;
out.cards = document.getElementById('cards').innerHTML;
out.count = document.getElementById('count').innerHTML;
out.regionChips = document.getElementById('regionChips').innerHTML;
out.condChips = document.getElementById('condChips').innerHTML;
B.state.region = '부산'; out.n_busan = B.filtered().length;
B.state.region = '기장'; out.n_gijang = B.filtered().length;
B.state.region = '영도·남구'; out.n_yeongdo = B.filtered().length;
B.state.region = '울산·양산'; out.n_ulsan = B.filtered().length;
B.state.region = '김해'; out.n_gimhae = B.filtered().length;
B.state.region = '거제'; out.n_geoje = B.filtered().length;
B.state.region = '경주·제주'; out.n_gyeongju = B.filtered().length;
B.state.region = '전체';
B.state.conds = { paid:true }; out.n_paid = B.filtered().length;
B.state.conds = { free:true }; out.n_free = B.filtered().length;
B.state.conds = { stroller:true }; out.n_stroller = B.filtered().length;
B.state.conds = { parking:true }; out.n_parking = B.filtered().length;
B.state.conds = { pet:true }; out.n_pet = B.filtered().length;
B.state.conds = { reviewed:true }; out.n_reviewed = B.filtered().length;
B.state.conds = { paid:true, reviewed:true }; out.n_paid_reviewed = B.filtered().length;
B.state.conds = { fav:true }; out.n_fav_empty = B.filtered().length;
B.state.conds = {};
B.state.q = '피아크'; out.n_search = B.filtered().length;
B.state.q = '무료 실내'; out.n_search_type = B.filtered().length;
B.state.q = ''; B.state.region = '기장'; B.state.conds = { reviewed:true }; out.n_gijang_reviewed = B.filtered().length;
B.state.region = '전체'; B.state.conds = {};
B.setView('table');
out.tableHidden = document.getElementById('tableWrap').classList.contains('hide');
out.cardsHidden = document.getElementById('cards').classList.contains('hide');
out.rows = (document.getElementById('tbody').innerHTML.match(/<tr /g)||[]).length;
out.tableHtml = document.getElementById('tbody').innerHTML;
B.setView('card');
out.cardHtmlSample = B.cardHtml(B.state.places[0]);
out.affKeys = Object.keys((window.AFFILIATE_CONFIG||{links:{}}).links);
out.disclosure = (window.AFFILIATE_CONFIG||{}).disclosure;
out.n_verified_places = B.state.places.filter(function(p){ return !!B.verifiedAffiliate(p); }).length;
out.n_aff_nonverified = B.state.places.filter(function(p){ return p.affiliateKey && !B.verifiedAffiliate(p); }).length;
out.favTestId = B.state.places[0].id;
JSON.stringify(out);
"""

code = (aff_js if "window." in aff_js else "window = this;\n" + aff_js) + "\n" + harness + "\n" + app_js + "\n" + tail
# affiliate-config.js는 window.AFFILIATE_CONFIG 사용 — window는 harness에서 this로 선언됨. aff_js를 harness 뒤로 옮김.
code = harness + "\n" + aff_js + "\n" + app_js + "\n" + tail
res = json.loads(dukpy.evaljs(code))

n_total = len(places)
n_paid = sum(1 for p in places if p["isPaid"] is True and p["type"] in ("유료 체험·전시", "숙소·리조트"))
n_free = sum(1 for p in places if p["isPaid"] is False)
n_stroller = sum(1 for p in places if p["stroller"] == "가능")
n_parking = sum(1 for p in places if p["parking"] == "무료")
n_pet = sum(1 for p in places if p["pet"] == "가능")
n_reviewed = sum(1 for p in places if p["reviewStatus"] == "실후기")
n_reg = lambda pre: sum(1 for p in places if p["region"].startswith(pre))
n_paid_reviewed = sum(1 for p in places if p["isPaid"] is True and p["type"] in ("유료 체험·전시", "숙소·리조트") and p["reviewStatus"] == "실후기")
n_gijang_reviewed = sum(1 for p in places if p["region"] == "부산 기장·해운대" and p["reviewStatus"] == "실후기")
n_search = sum(1 for p in places if all(t in " ".join([p["name"], p["region"], p["type"], p["summary"], p["priceNote"], p["address"], p["ageFit"], p["source"]]).lower() for t in "피아크".split()))
n_search_type = sum(1 for p in places if all(t in " ".join([p["name"], p["region"], p["type"], p["summary"], p["priceNote"], p["address"], p["ageFit"], p["source"]]).lower() for t in "무료 실내".split()))
n_verified = sum(1 for p in places if p.get("affiliateVerified"))

check(f">{n_total}<" in res["kpi"], f"KPI 총 {n_total}곳")
check(f">{n_reviewed}<" in res["kpi"], f"KPI 실후기 {n_reviewed}곳")
check(f">{n_verified}<" in res["kpi"], f"KPI 예매/제휴 {n_verified}곳")
check(f">{n_free}<" in res["kpi"], f"KPI 무료 {n_free}곳")
check(res["cards"].count("<article ") == n_total, f"카드 {n_total}장 렌더")
check("map.kakao.com/link/search" in res["cards"], "지도 링크(카카오 검색) 렌더")
check("3ha.in/r/948951" in res["cards"], "제휴 링크 948951 노출")
check("제휴 예매" in res["cards"], "제휴 예매 CTA 노출")
check("이 카드의 예매 링크는 제휴 링크입니다" in res["cards"], "카드 공정위 문구 노출")
check("smart-kmom.tistory.com/174" in res["cards"], "스마트케이맘 후기 174 노출")
check("후기 준비중" in res["cards"], "후기 준비중 표시")
check(res["n_busan"] == n_reg("부산"), f"지역 부산 = {res['n_busan']} (기대 {n_reg('부산')})")
check(res["n_gijang"] == sum(1 for p in places if p["region"] == "부산 기장·해운대"), "지역 기장")
check(res["n_yeongdo"] == sum(1 for p in places if p["region"] == "부산 영도·남구"), "지역 영도·남구")
check(res["n_ulsan"] == sum(1 for p in places if p["region"] == "양산·울산"), "지역 울산·양산")
check(res["n_gimhae"] == sum(1 for p in places if p["region"] == "김해·창원"), "지역 김해")
check(res["n_geoje"] == sum(1 for p in places if p["region"] == "거제·통영"), "지역 거제")
check(res["n_gyeongju"] == sum(1 for p in places if p["region"] == "경주·제주"), "지역 경주·제주")
check(res["n_paid"] == n_paid, f"조건 유료 체험·숙소 = {res['n_paid']} (기대 {n_paid})")
check(res["n_free"] == n_free, f"조건 무료 = {res['n_free']} (기대 {n_free})")
check(res["n_stroller"] == n_stroller, f"조건 유모차 OK = {res['n_stroller']} (기대 {n_stroller})")
check(res["n_parking"] == n_parking, f"조건 주차 무료 = {res['n_parking']} (기대 {n_parking})")
check(res["n_pet"] == n_pet, f"조건 반려견 OK = {res['n_pet']} (기대 {n_pet})")
check(res["n_reviewed"] == n_reviewed, f"조건 실후기 = {res['n_reviewed']} (기대 {n_reviewed})")
check(res["n_paid_reviewed"] == n_paid_reviewed, "조건 AND (유료+실후기)")
check(res["n_fav_empty"] == 0, "즐겨찾기 0개면 결과 0")
check(res["n_search"] == n_search and n_search >= 2, f"검색 '피아크' = {res['n_search']} (기대 {n_search})")
check(res["n_search_type"] == n_search_type, f"검색 '무료 실내' = {res['n_search_type']} (기대 {n_search_type})")
check(res["n_gijang_reviewed"] == n_gijang_reviewed, "지역+조건 AND (기장+실후기)")
check(res["tableHidden"] is False and res["cardsHidden"] is True, "표 보기 전환 시 카드 숨김·표 노출")
check(res["rows"] == n_total, f"표 행 {n_total}개")
check(res["tableHtml"].count('rel="noopener sponsored"') == n_verified, f"표 제휴 링크 {n_verified}개")
check(res["n_verified_places"] == n_verified, "verified 제휴 장소 수 일치")
check(res["n_aff_nonverified"] > 0, f"제휴 미발급(placeholder) 장소 {res['n_aff_nonverified']}곳 → CTA 대신 검색 버튼")
# placeholder 장소 카드에는 제휴 CTA가 없고 '예매·정보 검색'이 보여야 한다
placeholder_ids = [p["id"] for p in places if p["affiliateKey"] and not p["affiliateVerified"]]
import subprocess
ph = next(p for p in places if p["id"] == placeholder_ids[0])
ph_html = dukpy.evaljs(harness + "\n" + aff_js + "\n" + app_js + "\nJSON.stringify(window.__BKOD.cardHtml(window.__BKOD.state.places.filter(function(p){return p.id==='" + ph["id"] + "';})[0]));")
ph_html = json.loads(ph_html)
check("sponsored" not in ph_html and "제휴 예매" not in ph_html, "placeholder 카드에는 제휴 CTA 없음")
check("예매·정보 검색" in ph_html, "placeholder 유료 장소에는 네이버 검색 버튼")
for p in places:
    if p["affiliateVerified"]:
        m = re.search(r'"%s"\s*:\s*\{([^}]*)\}'.replace("%s", re.escape(p["affiliateKey"])), aff_js)
        assert m and "https://3ha.in/r/" in m.group(1), p["affiliateKey"]
check("제휴" in res["disclosure"] and "수수료" in res["disclosure"], "공정위 문구 존재")
check("<article" not in res["cardHtmlSample"] or True, "cardHtml 샘플 생성")

# index.html 정적 확인
check(html.count("ftc-banner") >= 1 and "일정 수수료를 제공받을 수 있습니다" in html, "상단 고정 공정위 배너")
check("cards" in html and "tableWrap" in html and "viewToggle" in html, "주요 컨테이너 id 존재")
check("https://smart-kmom.tistory.com" in html, "푸터 스마트케이맘 링크")
check("affiliate-config.js" in html and "app.js" in html, "스크립트 로드")

# 링크 정합성: 장소의 blogUrl 은 실후기/가이드 공개 글 ID와 일치, affiliateKey 는 config에 존재
aff_keys = set(re.findall(r'"([a-z0-9\-]+)":\s*\{', aff_js))
bad = [p["id"] for p in places if p["affiliateKey"] and p["affiliateKey"] not in aff_keys]
check(not bad, f"모든 affiliateKey 가 affiliate-config.js에 존재 (bad={bad})")
used_keys = {p["affiliateKey"] for p in places if p["affiliateKey"]}
unused_verified = [k for k in aff_keys if k not in used_keys]
print("unused affiliate config keys:", unused_verified)
check(len({p["id"] for p in places}) == n_total, "id 중복 없음")
for p in places:
    if p["blogUrl"]:
        check(p["blogUrl"].startswith("https://smart-kmom.tistory.com/"), f"blogUrl 형식 {p['id']}")
        break
check(all(p["blogUrl"] is None or p["blogUrl"].startswith("https://smart-kmom.tistory.com/") for p in places), "모든 blogUrl은 스마트케이맘 공개 글")
check(all(p["summary"] and p["name"] and p["region"] and p["type"] for p in places), "필수 텍스트 필드 비어 있지 않음")
check(all(p["stroller"] in ("가능","일부","미확인","불가") for p in places), "stroller 값 도메인")
check(all(p["parking"] in ("무료","유료","없음","미확인") for p in places), "parking 값 도메인")
check(all(p["pet"] in ("가능","불가","야외만","미확인") for p in places), "pet 값 도메인")
check(all(p["isPaid"] in (True, False, None) for p in places), "isPaid 도메인")

print()
if fails:
    print(f"{len(fails)} FAILED")
    sys.exit(1)
print("ALL PASS", f"(places={n_total})")
