/* 부산·경남 아기랑 나들이 비교 DB — app.js (의존성 없음) */
(function () {
  "use strict";

  var AFF = (window.AFFILIATE_CONFIG && window.AFFILIATE_CONFIG.links) || {};
  var STORAGE_KEY = "busan-kids-outing-db-favs-v1";

  var REGION_CHIPS = [
    { key: "전체" },
    { key: "부산" },
    { key: "기장" },
    { key: "영도·남구" },
    { key: "울산·양산" },
    { key: "김해" },
    { key: "거제" },
    { key: "경주·제주" }
  ];

  var COND_CHIPS = [
    { key: "paid", label: "유료 체험·숙소" },
    { key: "free", label: "무료" },
    { key: "stroller", label: "유모차 OK" },
    { key: "parking", label: "주차 무료" },
    { key: "pet", label: "반려견 OK" },
    { key: "reviewed", label: "실후기 있음" },
    { key: "fav", label: "♥ 즐겨찾기" }
  ];

  var state = {
    places: [],
    q: "",
    region: "전체",
    conds: {},
    view: "card",
    favs: loadFavs()
  };

  function loadFavs() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      return (Array.isArray(arr) ? arr : []).filter(function (x) { return typeof x === "string"; });
    } catch (e) { return []; }
  }
  function saveFavs() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state.favs)); } catch (e) {}
  }
  function isFav(id) { return state.favs.indexOf(id) !== -1; }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function regionMatch(p, key) {
    if (key === "전체") return true;
    if (key === "부산") return p.region.indexOf("부산") === 0;
    if (key === "기장") return p.region === "부산 기장·해운대";
    if (key === "영도·남구") return p.region === "부산 영도·남구";
    if (key === "울산·양산") return p.region === "양산·울산";
    if (key === "김해") return p.region === "김해·창원";
    if (key === "거제") return p.region === "거제·통영";
    if (key === "경주·제주") return p.region === "경주·제주";
    return true;
  }

  function condMatch(p, key) {
    switch (key) {
      case "paid": return p.isPaid === true && (p.type === "유료 체험·전시" || p.type === "숙소·리조트");
      case "free": return p.isPaid === false;
      case "stroller": return p.stroller === "가능";
      case "parking": return p.parking === "무료";
      case "pet": return p.pet === "가능";
      case "reviewed": return p.reviewStatus === "실후기";
      case "fav": return isFav(p.id);
      default: return true;
    }
  }

  function activeConds() {
    return Object.keys(state.conds).filter(function (k) { return state.conds[k]; });
  }

  function filtered() {
    var q = state.q.trim().toLowerCase();
    var tokens = q ? q.split(/\s+/) : [];
    var conds = activeConds();
    return state.places.filter(function (p) {
      if (!regionMatch(p, state.region)) return false;
      for (var i = 0; i < conds.length; i++) {
        if (!condMatch(p, conds[i])) return false;
      }
      if (tokens.length) {
        var hay = [p.name, p.region, p.type, p.summary, p.priceNote, p.address, p.ageFit, p.source]
          .join(" ").toLowerCase();
        for (var j = 0; j < tokens.length; j++) {
          if (hay.indexOf(tokens[j]) === -1) return false;
        }
      }
      return true;
    });
  }

  function affiliateOf(p) {
    if (!p.affiliateKey) return null;
    var a = AFF[p.affiliateKey];
    if (!a) return null;
    return a;
  }
  function verifiedAffiliate(p) {
    var a = affiliateOf(p);
    return a && a.verified === true && a.url ? a : null;
  }

  function payLabel(p) {
    if (p.isPaid === true) return { cls: "paid", text: "유료" };
    if (p.isPaid === false) return { cls: "free", text: "무료" };
    return { cls: "", text: "요금 미확인" };
  }

  function naverSearchUrl(p) {
    return "https://search.naver.com/search.naver?query=" + encodeURIComponent(p.name + " 예매·운영시간");
  }

  function actionHtml(p) {
    var out = [];
    out.push('<a class="btn" href="' + esc(p.mapUrl) + '" target="_blank" rel="noopener">지도</a>');
    if (p.blogUrl) {
      out.push('<a class="btn" href="' + esc(p.blogUrl) + '" target="_blank" rel="noopener">' +
        (p.reviewStatus === "가이드" ? "가이드 글" : "스마트케이맘 후기") + '</a>');
    } else if (p.reviewPending) {
      out.push('<span class="btn disabled" aria-disabled="true">후기 준비중</span>');
    }
    var aff = verifiedAffiliate(p);
    if (aff) {
      out.push('<a class="btn primary aff" href="' + esc(aff.url) + '" target="_blank" rel="noopener sponsored">제휴 예매' +
        (aff.priceHint ? " · " + esc(aff.priceHint) : "") + '</a>');
    } else if (p.isPaid === true) {
      out.push('<a class="btn" href="' + esc(naverSearchUrl(p)) + '" target="_blank" rel="noopener">예매·정보 검색</a>');
    }
    return out.join("");
  }

  function cardHtml(p) {
    var pay = payLabel(p);
    var aff = verifiedAffiliate(p);
    var fav = isFav(p.id);
    var badges = [];
    badges.push('<span class="badge region">' + esc(p.region) + '</span>');
    badges.push('<span class="badge">' + esc(p.type) + '</span>');
    badges.push('<span class="badge ' + pay.cls + '">' + esc(pay.text) + '</span>');
    if (aff) badges.push('<span class="badge aff">제휴</span>');
    if (p.reviewStatus === "실후기") badges.push('<span class="badge review">실후기</span>');

    var priceNote = p.priceNote ? '<p class="price">' + esc(p.priceNote) + '</p>' : "";
    var affNote = aff
      ? '<p class="aff-note">' + esc((window.AFFILIATE_CONFIG && window.AFFILIATE_CONFIG.cardDisclosure) ||
          "이 카드의 예매 링크는 제휴 링크입니다 — 이용 시 일정 수수료를 제공받을 수 있습니다.") +
        (aff.note ? " (" + esc(aff.note) + ")" : "") + '</p>'
      : "";

    return '' +
      '<article class="card" data-id="' + esc(p.id) + '">' +
        '<div class="card-top">' +
          '<div class="badges">' + badges.join("") + '</div>' +
          '<button class="fav" type="button" data-fav="' + esc(p.id) + '" aria-pressed="' + (fav ? "true" : "false") + '" ' +
            'aria-label="' + esc(p.name) + ' 즐겨찾기">' + (fav ? "♥" : "♡") + '</button>' +
        '</div>' +
        '<h3>' + esc(p.name) + '</h3>' +
        '<p class="summary">' + esc(p.summary) + '</p>' +
        priceNote +
        '<ul class="meta">' +
          '<li>👶 <b>' + esc(p.ageFit || "미확인") + '</b></li>' +
          '<li>🛒 유모차 <b>' + esc(p.stroller) + '</b></li>' +
          '<li>🅿 주차 <b>' + esc(p.parking) + '</b></li>' +
          '<li>🐶 반려견 <b>' + esc(p.pet) + '</b></li>' +
        '</ul>' +
        '<div class="actions">' + actionHtml(p) + '</div>' +
        affNote +
      '</article>';
  }

  function tableRowHtml(p) {
    var pay = payLabel(p);
    var aff = verifiedAffiliate(p);
    var mini = ['<a href="' + esc(p.mapUrl) + '" target="_blank" rel="noopener">지도</a>'];
    if (p.blogUrl) {
      mini.push('<a href="' + esc(p.blogUrl) + '" target="_blank" rel="noopener">' + (p.reviewStatus === "가이드" ? "가이드" : "후기") + '</a>');
    } else if (p.reviewPending) {
      mini.push('<span class="btn disabled" style="min-height:24px;padding:0 6px;font-size:11px">후기 준비중</span>');
    }
    if (aff) {
      mini.push('<a class="aff" href="' + esc(aff.url) + '" target="_blank" rel="noopener sponsored">제휴 예매' + (aff.priceHint ? " · " + esc(aff.priceHint) : "") + '</a>');
    } else if (p.isPaid === true) {
      mini.push('<a href="' + esc(naverSearchUrl(p)) + '" target="_blank" rel="noopener">검색</a>');
    }
    return '<tr data-id="' + esc(p.id) + '">' +
      '<td class="name">' + esc(p.name) + '<small>' + esc(p.ageFit || "") + '</small></td>' +
      '<td>' + esc(p.region) + '</td>' +
      '<td>' + esc(p.type) + '</td>' +
      '<td>' + esc(pay.text) + '</td>' +
      '<td>' + esc(p.stroller) + '</td>' +
      '<td>' + esc(p.parking) + '</td>' +
      '<td>' + esc(p.pet) + '</td>' +
      '<td><div class="mini">' + mini.join("") + '</div></td>' +
    '</tr>';
  }

  function renderKpi() {
    var el = document.getElementById("kpi");
    if (!el) return;
    var total = state.places.length;
    var reviewed = state.places.filter(function (p) { return p.reviewStatus === "실후기"; }).length;
    var affCount = state.places.filter(function (p) { return !!verifiedAffiliate(p); }).length;
    var freeCount = state.places.filter(function (p) { return p.isPaid === false; }).length;
    el.innerHTML =
      '<div class="cell"><div class="num">' + total + '</div><div class="lbl">총 수록 장소</div></div>' +
      '<div class="cell"><div class="num">' + reviewed + '</div><div class="lbl">실후기 있는 곳</div></div>' +
      '<div class="cell"><div class="num">' + affCount + '</div><div class="lbl">예매/제휴 연결</div></div>' +
      '<div class="cell"><div class="num">' + freeCount + '</div><div class="lbl">무료 장소</div></div>';
  }

  function renderRegionChips() {
    var el = document.getElementById("regionChips");
    if (!el) return;
    el.innerHTML = REGION_CHIPS.map(function (c) {
      var n = state.places.filter(function (p) { return regionMatch(p, c.key); }).length;
      return '<button type="button" class="chip" data-region="' + esc(c.key) + '" aria-pressed="' +
        (state.region === c.key ? "true" : "false") + '">' + esc(c.key) + '<span class="n">' + n + '</span></button>';
    }).join("");
  }

  function renderCondChips() {
    var el = document.getElementById("condChips");
    if (!el) return;
    el.innerHTML = COND_CHIPS.map(function (c) {
      return '<button type="button" class="chip cond" data-cond="' + esc(c.key) + '" aria-pressed="' +
        (state.conds[c.key] ? "true" : "false") + '">' + esc(c.label) + '</button>';
    }).join("");
  }

  function render() {
    var list = filtered();
    var cardsEl = document.getElementById("cards");
    var tableWrap = document.getElementById("tableWrap");
    var tbody = document.getElementById("tbody");
    var empty = document.getElementById("empty");
    var count = document.getElementById("count");

    if (count) count.innerHTML = '조건에 맞는 장소 <b>' + list.length + '</b>곳 / 전체 ' + state.places.length + '곳';

    if (!list.length) {
      cardsEl.innerHTML = "";
      tbody.innerHTML = "";
      cardsEl.classList.add("hide");
      tableWrap.classList.add("hide");
      empty.classList.remove("hide");
      return;
    }
    empty.classList.add("hide");

    if (state.view === "table") {
      cardsEl.classList.add("hide");
      tableWrap.classList.remove("hide");
      tbody.innerHTML = list.map(tableRowHtml).join("");
    } else {
      tableWrap.classList.add("hide");
      cardsEl.classList.remove("hide");
      cardsEl.innerHTML = list.map(cardHtml).join("");
    }
  }

  function setView(v) {
    state.view = v;
    var btns = document.querySelectorAll(".viewtoggle button");
    for (var i = 0; i < btns.length; i++) {
      btns[i].setAttribute("aria-pressed", btns[i].getAttribute("data-view") === v ? "true" : "false");
    }
    render();
  }

  function toggleFav(id) {
    var idx = state.favs.indexOf(id);
    if (idx === -1) state.favs.push(id); else state.favs.splice(idx, 1);
    saveFavs();
    render();
  }

  function resetFilters() {
    state.q = "";
    state.region = "전체";
    state.conds = {};
    var input = document.getElementById("q");
    if (input) input.value = "";
    renderRegionChips();
    renderCondChips();
    render();
  }

  function bind() {
    var input = document.getElementById("q");
    if (input) {
      input.addEventListener("input", function () {
        state.q = input.value;
        render();
      });
    }
    var reset = document.getElementById("resetBtn");
    if (reset) reset.addEventListener("click", resetFilters);

    var regionEl = document.getElementById("regionChips");
    if (regionEl) regionEl.addEventListener("click", function (e) {
      var b = e.target.closest("[data-region]");
      if (!b) return;
      state.region = b.getAttribute("data-region");
      renderRegionChips();
      render();
    });

    var condEl = document.getElementById("condChips");
    if (condEl) condEl.addEventListener("click", function (e) {
      var b = e.target.closest("[data-cond]");
      if (!b) return;
      var k = b.getAttribute("data-cond");
      state.conds[k] = !state.conds[k];
      b.setAttribute("aria-pressed", state.conds[k] ? "true" : "false");
      render();
    });

    var viewEl = document.getElementById("viewToggle");
    if (viewEl) viewEl.addEventListener("click", function (e) {
      var b = e.target.closest("[data-view]");
      if (!b) return;
      setView(b.getAttribute("data-view"));
    });

    document.addEventListener("click", function (e) {
      var favBtn = e.target.closest("[data-fav]");
      if (favBtn) {
        toggleFav(favBtn.getAttribute("data-fav"));
      }
    });
  }

  function init() {
    renderCondChips();
    bind();
    fetch("data/places.json", { cache: "no-cache" })
      .then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      })
      .then(function (data) {
        state.places = data.slice().sort(function (a, b) {
          return (b.priorityScore || 0) - (a.priorityScore || 0);
        });
        renderKpi();
        renderRegionChips();
        render();
      })
      .catch(function (err) {
        var el = document.getElementById("empty");
        if (el) {
          el.classList.remove("hide");
          el.innerHTML = "데이터를 불러오지 못했습니다. 잠시 뒤 다시 열어 주세요. (" + esc(err && err.message) + ")";
        }
      });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  // 테스트/디버그용 (읽기 전용)
  window.__BKOD = {
    state: state,
    filtered: filtered,
    verifiedAffiliate: verifiedAffiliate,
    render: render,
    setView: setView,
    cardHtml: cardHtml,
    tableRowHtml: tableRowHtml,
    REGION_CHIPS: REGION_CHIPS,
    COND_CHIPS: COND_CHIPS
  };
})();
