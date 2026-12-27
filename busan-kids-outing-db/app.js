/* 부산·경남 아기랑 나들이 비교 DB — app.js v2 (의존성 없음)
 * v2: 직접 다녀옴/가볼 후보 배지·필터, 장소 상세 모달(#p/{id} 공유 URL), 공유·링크 복사,
 *     꿀팁 3줄·방문 시점, bookingLinks 다중(제휴·공식 안내) */
(function () {
  "use strict";

  var CFG = window.AFFILIATE_CONFIG || {};
  var AFF = CFG.links || {};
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
    { key: "nursing", label: "수유실 있음" },
    { key: "diaper", label: "기저귀교환대 있음" },
    { key: "reviewed", label: "실후기 있음" },
    { key: "fav", label: "♥ 즐겨찾기" }
  ];

  var state = {
    places: [],
    q: "",
    region: "전체",
    conds: {},
    visitedOnly: false,
    view: "card",
    favs: loadFavs(),
    modalId: null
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

  function placeById(id) {
    for (var i = 0; i < state.places.length; i++) {
      if (state.places[i].id === id) return state.places[i];
    }
    return null;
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
      case "nursing": return p.nursing === "있음";
      case "diaper": return p.diaper === "있음";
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
      if (state.visitedOnly && !p.visited) return false;
      if (!regionMatch(p, state.region)) return false;
      for (var i = 0; i < conds.length; i++) {
        if (!condMatch(p, conds[i])) return false;
      }
      if (tokens.length) {
        var hay = [p.name, p.region, p.type, p.summary, p.desc || "", p.priceNote, p.address, p.ageFit, p.source,
          p.visitMeta || "", (p.tips || []).join(" "), p.visited ? "직접 다녀옴" : "가볼 후보",
          p.nursing ? "수유실 " + p.nursing : "", p.diaper ? "기저귀교환대 " + p.diaper : "", p.marketNote || ""]
          .join(" ").toLowerCase();
        for (var j = 0; j < tokens.length; j++) {
          if (hay.indexOf(tokens[j]) === -1) return false;
        }
      }
      return true;
    });
  }

  /* ── 예약/제휴 링크 (v2: bookingLinks 배열) ─────────────────────────── */
  function bookingLinksOf(p) {
    if (!p.affiliateKey) return [];
    var a = AFF[p.affiliateKey];
    if (!a) return [];
    var out = [];
    if (Array.isArray(a.bookingLinks)) {
      for (var i = 0; i < a.bookingLinks.length; i++) {
        var b = a.bookingLinks[i];
        if (b && b.url && b.verified === true) out.push(b);
      }
    } else if (a.verified === true && a.url) {
      /* 구버전 단일 url 구조 호환 */
      out.push({ label: a.label, url: a.url, verified: true, official: false, priceHint: a.priceHint || "", note: a.note || "" });
    }
    return out;
  }

  function verifiedAffiliate(p) {
    var list = bookingLinksOf(p);
    for (var i = 0; i < list.length; i++) {
      if (!list[i].official) return list[i];
    }
    return null;
  }

  function payLabel(p) {
    if (p.isPaid === true) return { cls: "paid", text: "유료" };
    if (p.isPaid === false) return { cls: "free", text: "무료" };
    return { cls: "", text: "요금 미확인" };
  }

  function naverSearchUrl(p) {
    return "https://search.naver.com/search.naver?query=" + encodeURIComponent(p.name + " 예매·운영시간");
  }

  function affiliateBtn(b, extraClass) {
    return '<a class="btn primary aff' + (extraClass ? " " + extraClass : "") + '" href="' + esc(b.url) + '" target="_blank" rel="noopener sponsored">제휴 예매' +
      (b.priceHint ? " · " + esc(b.priceHint) : "") + '</a>';
  }
  function officialBtn(b, extraClass) {
    return '<a class="btn official' + (extraClass ? " " + extraClass : "") + '" href="' + esc(b.url) + '" target="_blank" rel="noopener" title="공식 안내 · 제휴 아님">공식 안내 <small class="no-aff">(제휴 아님)</small></a>';
  }
  function bookingButtonsHtml(p, extraClass) {
    var list = bookingLinksOf(p);
    var out = [];
    for (var i = 0; i < list.length; i++) {
      out.push(list[i].official ? officialBtn(list[i], extraClass) : affiliateBtn(list[i], extraClass));
    }
    return out.join("");
  }
  function bookingMiniHtml(p) {
    var list = bookingLinksOf(p);
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var b = list[i];
      if (b.official) out.push('<a href="' + esc(b.url) + '" target="_blank" rel="noopener" title="공식 안내 · 제휴 아님">공식</a>');
      else out.push('<a class="aff" href="' + esc(b.url) + '" target="_blank" rel="noopener sponsored">제휴 예매' + (b.priceHint ? " · " + esc(b.priceHint) : "") + '</a>');
    }
    return out.join("");
  }
  function disclosureHtml(p) {
    var aff = verifiedAffiliate(p);
    var list = bookingLinksOf(p);
    var hasOfficial = false;
    for (var i = 0; i < list.length; i++) { if (list[i].official) hasOfficial = true; }
    var out = "";
    if (aff) {
      out += '<p class="aff-note">' + esc(CFG.cardDisclosure ||
        "이 카드의 예매 링크는 제휴 링크입니다 — 이용 시 일정 수수료를 제공받을 수 있습니다.") +
        (aff.note ? " (" + esc(aff.note) + ")" : "") + '</p>';
    }
    if (hasOfficial) {
      out += '<p class="official-note">' + esc(CFG.officialNote || "‘공식 안내 (제휴 아님)’ 버튼은 제휴 링크가 아닙니다.") + '</p>';
    }
    return out;
  }

  function actionHtml(p) {
    var out = [];
    out.push('<a class="btn" href="' + esc(p.mapUrl) + '" target="_blank" rel="noopener">지도</a>');
    if (p.reviewUrl) {
      out.push('<a class="btn review-link" href="' + esc(p.reviewUrl) + '" target="_blank" rel="noopener">스마트케이맘 후기</a>');
    } else if (p.blogUrl) {
      out.push('<a class="btn" href="' + esc(p.blogUrl) + '" target="_blank" rel="noopener">' +
        (p.reviewStatus === "가이드" ? "가이드 글" : "스마트케이맘 후기") + '</a>');
    } else if (p.reviewPending) {
      out.push('<span class="btn disabled" aria-disabled="true">후기 준비중</span>');
    }
    out.push(bookingButtonsHtml(p, ""));
    if (!verifiedAffiliate(p) && p.isPaid === true) {
      out.push('<a class="btn" href="' + esc(naverSearchUrl(p)) + '" target="_blank" rel="noopener">예매·정보 검색</a>');
    }
    out.push('<button type="button" class="btn detail-btn" data-detail="' + esc(p.id) + '">상세·꿀팁</button>');
    return out.join("");
  }

  function badgeHtml(p) {
    var pay = payLabel(p);
    var b = [];
    if (p.visited) b.push('<span class="badge visited">✓ 직접 다녀옴</span>');
    else b.push('<span class="badge candidate">가볼 후보</span>');
    b.push('<span class="badge region">' + esc(p.region) + '</span>');
    b.push('<span class="badge">' + esc(p.type) + '</span>');
    b.push('<span class="badge ' + pay.cls + '">' + esc(pay.text) + '</span>');
    if (verifiedAffiliate(p)) b.push('<span class="badge aff">제휴</span>');
    if (p.reviewStatus === "실후기") b.push('<span class="badge review">실후기</span>');
    return b.join("");
  }

  function facilityText(v) { return v || "미확인"; }

  function marketNoteCard(p) {
    if (!p.marketNote) return "";
    return '<p class="market-note"><b>🏷️ 참고 시세</b> ' + esc(p.marketNote) +
      ' <span class="market-src">가족숙소·체험 공구 시세 DB · 2026-12-28 확인</span></p>';
  }

  function cardHtml(p) {
    var fav = isFav(p.id);
    var priceNote = p.priceNote ? '<p class="price">' + esc(p.priceNote) + '</p>' : "";
    var marketNote = marketNoteCard(p);
    var visitLine = (p.visited && p.visitMeta) ? '<p class="visit-meta">📅 ' + esc(p.visitMeta) + '</p>' : "";
    var tipsLine = (p.visited && p.tips && p.tips.length) ? '<p class="tips-count">💡 꿀팁 ' + p.tips.length + '줄</p>' : "";

    return '' +
      '<article class="card' + (p.visited ? " is-visited" : " is-candidate") + '" data-id="' + esc(p.id) + '">' +
        '<div class="card-top">' +
          '<div class="badges">' + badgeHtml(p) + '</div>' +
          '<button class="fav" type="button" data-fav="' + esc(p.id) + '" aria-pressed="' + (fav ? "true" : "false") + '" ' +
            'aria-label="' + esc(p.name) + ' 즐겨찾기">' + (fav ? "♥" : "♡") + '</button>' +
        '</div>' +
        '<h3><a class="card-title" href="#p/' + esc(p.id) + '" data-detail="' + esc(p.id) + '">' + esc(p.name) + '</a></h3>' +
        visitLine +
        '<p class="summary' + (p.visited ? " conclusion" : "") + '">' + esc(p.summary) + '</p>' +
        tipsLine +
        priceNote +
        marketNote +
        '<ul class="meta">' +
          '<li>👶 <b>' + esc(p.ageFit || "미확인") + '</b></li>' +
          '<li>🛒 유모차 <b>' + esc(p.stroller) + '</b></li>' +
          '<li>🅿 주차 <b>' + esc(p.parking) + '</b></li>' +
          '<li>🐶 반려견 <b>' + esc(p.pet) + '</b></li>' +
          '<li>🍼 수유실 <b>' + esc(facilityText(p.nursing)) + '</b></li>' +
          '<li>🧷 기저귀교환대 <b>' + esc(facilityText(p.diaper)) + '</b></li>' +
        '</ul>' +
        '<div class="actions">' + actionHtml(p) + '</div>' +
        disclosureHtml(p) +
      '</article>';
  }

  function tableRowHtml(p) {
    var pay = payLabel(p);
    var mini = ['<a href="' + esc(p.mapUrl) + '" target="_blank" rel="noopener">지도</a>'];
    if (p.reviewUrl || p.blogUrl) {
      mini.push('<a href="' + esc(p.reviewUrl || p.blogUrl) + '" target="_blank" rel="noopener">' + (p.reviewStatus === "가이드" ? "가이드" : "후기") + '</a>');
    } else if (p.reviewPending) {
      mini.push('<span class="btn disabled" style="min-height:24px;padding:0 6px;font-size:11px">후기 준비중</span>');
    }
    mini.push(bookingMiniHtml(p));
    if (!verifiedAffiliate(p) && p.isPaid === true) {
      mini.push('<a href="' + esc(naverSearchUrl(p)) + '" target="_blank" rel="noopener">검색</a>');
    }
    mini.push('<button type="button" class="mini-detail" data-detail="' + esc(p.id) + '">상세</button>');
    return '<tr class="' + (p.visited ? "row-visited" : "row-candidate") + '" data-id="' + esc(p.id) + '">' +
      '<td class="name"><button type="button" class="table-name" data-detail="' + esc(p.id) + '">' + esc(p.name) + '</button>' +
        '<span class="badge ' + (p.visited ? "visited sm" : "candidate sm") + '">' + (p.visited ? "✓ 직접 다녀옴" : "가볼 후보") + '</span>' +
        (p.visitMeta ? '<small>' + esc(p.visitMeta) + '</small>' : '') + '</td>' +
      '<td>' + esc(p.region) + '</td>' +
      '<td>' + esc(p.type) + '</td>' +
      '<td>' + esc(pay.text) + '</td>' +
      '<td>' + esc(p.stroller) + '</td>' +
      '<td>' + esc(p.parking) + '</td>' +
      '<td>' + esc(p.pet) + '</td>' +
      '<td class="facility">🍼 ' + esc(facilityText(p.nursing)) + '<br>🧷 ' + esc(facilityText(p.diaper)) + '</td>' +
      '<td><div class="mini">' + mini.join("") + '</div></td>' +
    '</tr>';
  }

  /* ── 상세 모달 ──────────────────────────────────────────────────────── */
  function permalink(p) {
    var base = (typeof location !== "undefined" && location.href) ? location.href.split("#")[0] : "";
    return base + "#p/" + encodeURIComponent(p.id);
  }

  function parseHash() {
    var h = (typeof location !== "undefined" && location.hash) || "";
    var m = /^#p\/(.+)$/.exec(h);
    if (!m) return null;
    try { return decodeURIComponent(m[1]); } catch (e) { return m[1]; }
  }

  function detailHtml(p) {
    var shareUrl = permalink(p);
    var visit = p.visited
      ? '<p class="modal-visit"><span class="badge visited">✓ 직접 다녀옴</span>' + (p.visitMeta ? ' <span class="visit-meta">📅 ' + esc(p.visitMeta) + '</span>' : '') + '</p>'
      : '<p class="modal-visit"><span class="badge candidate">가볼 후보</span> <span class="visit-meta">아직 직접 다녀오지 않은 곳입니다. 확인된 기본 정보만 보여 드려요.</span></p>';

    var tips = "";
    if (p.visited && p.tips && p.tips.length) {
      tips = '<section class="modal-section"><h3>꿀팁 ' + p.tips.length + '줄</h3><ol class="tips">' +
        p.tips.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join("") + '</ol></section>';
    }

    var desc = p.desc ? '<p class="modal-desc">' + esc(p.desc) + '</p>' : "";

    var meta = '<dl class="modal-meta">' +
      '<div><dt>👶 아이 나이</dt><dd>' + esc(p.ageFit || "미확인") + '</dd></div>' +
      '<div><dt>🛒 유모차</dt><dd>' + esc(p.stroller) + '</dd></div>' +
      '<div><dt>🅿 주차</dt><dd>' + esc(p.parking) + '</dd></div>' +
      '<div><dt>🐶 반려견</dt><dd>' + esc(p.pet) + '</dd></div>' +
      '<div><dt>🍼 수유실</dt><dd>' + esc(facilityText(p.nursing)) + '</dd></div>' +
      '<div><dt>🧷 기저귀교환대</dt><dd>' + esc(facilityText(p.diaper)) + '</dd></div>' +
      (p.address ? '<div class="wide"><dt>📍 주소</dt><dd>' + esc(p.address) + '</dd></div>' : '') +
      '</dl>';

    var price = p.priceNote ? '<p class="price modal-price">' + esc(p.priceNote) + '</p>' : '';

    var market = p.marketNote
      ? '<section class="modal-section market"><h3>🏷️ 참고 시세</h3><p class="market-note">' + esc(p.marketNote) + '</p>' +
        '<p class="market-src">출처: 가족숙소·체험 공구 시세 DB(평균 공구가 누적 · 구글 드라이브) · 2026-12-28 확인 — 공구가가 아니라 기준가·관측 기록일 수 있습니다.</p></section>'
      : '';

    var links = bookingLinksOf(p);
    var booking = [];
    if (links.length) {
      booking.push('<section class="modal-section"><h3>예매·안내 링크</h3><ul class="booking-list">');
      for (var i = 0; i < links.length; i++) {
        var b = links[i];
        booking.push('<li>' +
          (b.official
            ? '<a class="btn official" href="' + esc(b.url) + '" target="_blank" rel="noopener">공식 안내 <small class="no-aff">(제휴 아님)</small></a>'
            : '<a class="btn primary aff" href="' + esc(b.url) + '" target="_blank" rel="noopener sponsored">제휴 예매' + (b.priceHint ? " · " + esc(b.priceHint) : "") + '</a>') +
          ' <span class="booking-label">' + esc(b.label || "") + (b.note ? " — " + esc(b.note) : "") + '</span></li>');
      }
      booking.push('</ul></section>');
    }

    var actions = '<div class="modal-actions">' +
      '<a class="btn" href="' + esc(p.mapUrl) + '" target="_blank" rel="noopener">지도</a>' +
      (p.reviewUrl ? '<a class="btn review-link" href="' + esc(p.reviewUrl) + '" target="_blank" rel="noopener">스마트케이맘 후기</a>' : '') +
      (p.reviewPending && !p.reviewUrl ? '<span class="btn disabled" aria-disabled="true">후기 준비중</span>' : '') +
      '<button type="button" class="btn primary share-btn" data-share="' + esc(p.id) + '">친구에게 공유하기</button>' +
      '<button type="button" class="btn copy-btn" data-copy="' + esc(p.id) + '">🔗 링크 복사</button>' +
      '</div>';

    var shareBox = '<div class="share-box"><span class="share-url" id="shareUrl">' + esc(shareUrl) + '</span></div>';

    return '' +
      '<div class="modal-head">' +
        '<div class="badges">' + badgeHtml(p) + '</div>' +
        '<button type="button" class="modal-close" data-close-modal aria-label="닫기">✕</button>' +
      '</div>' +
      '<h2 id="modalTitle">' + esc(p.name) + '</h2>' +
      visit +
      '<p class="modal-summary">' + esc(p.summary) + '</p>' +
      tips +
      desc +
      meta +
      price +
      market +
      booking +
      actions +
      disclosureHtml(p) +
      shareBox;
  }

  function openDetail(id, opts) {
    var p = placeById(id);
    if (!p) return false;
    state.modalId = id;
    var modal = document.getElementById("modal");
    var card = document.getElementById("modalCard");
    if (card) card.innerHTML = detailHtml(p);
    if (modal) modal.classList.remove("hide");
    if (document.body && document.body.classList) document.body.classList.add("modal-open");
    if (!opts || !opts.fromHash) {
      var h = "#p/" + encodeURIComponent(id);
      if (typeof location !== "undefined" && location.hash !== h) {
        try { location.hash = h; } catch (e) {}
      }
    }
    if (card && card.scrollTop !== undefined) card.scrollTop = 0;
    return true;
  }

  function hideDetail(keepHash) {
    state.modalId = null;
    var modal = document.getElementById("modal");
    if (modal) modal.classList.add("hide");
    if (document.body && document.body.classList) document.body.classList.remove("modal-open");
    if (!keepHash && parseHash()) {
      try {
        if (history && history.replaceState) history.replaceState(null, "", location.pathname + location.search);
        else location.hash = "";
      } catch (e) { try { location.hash = ""; } catch (e2) {} }
    }
  }

  function closeDetail() { hideDetail(false); }

  function handleHash() {
    var id = parseHash();
    if (id && placeById(id)) { openDetail(id, { fromHash: true }); return; }
    if (state.modalId) { hideDetail(true); return; }
    if (id) {
      showToast("해당 장소를 찾을 수 없어요");
      try { if (history && history.replaceState) history.replaceState(null, "", location.pathname + location.search); } catch (e) {}
    }
  }

  /* ── 토스트·복사·공유 ───────────────────────────────────────────────── */
  var toastTimer = null;
  function showToast(msg) {
    var el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("show"); }, 2200);
  }

  function legacyCopy(text) {
    try {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "-1000px";
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand && document.execCommand("copy");
      document.body.removeChild(ta);
      return !!ok;
    } catch (e) { return false; }
  }

  function copyText(text) {
    if (navigator && navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }

  function copyLink(p) {
    var url = permalink(p);
    return copyText(url).then(function (ok) {
      showToast(ok ? "링크 복사됨" : "복사하지 못했어요 — 아래 주소를 길게 눌러 복사해 주세요");
      return ok;
    });
  }

  function sharePlace(p) {
    var url = permalink(p);
    var title = p.name + " | 부산·경남 아기랑 나들이 비교 DB";
    var text = (p.visited ? "직접 다녀옴" : "가볼 후보") + " · " + p.name;
    if (navigator && navigator.share) {
      return navigator.share({ title: title, text: text, url: url }).then(function () {
        showToast("공유 창을 열었어요");
        return true;
      }, function (err) {
        if (err && err.name === "AbortError") return false;
        return copyLink(p);
      });
    }
    return copyLink(p);
  }

  /* ── 렌더 ───────────────────────────────────────────────────────────── */
  function renderKpi() {
    var el = document.getElementById("kpi");
    if (!el) return;
    var total = state.places.length;
    var visited = state.places.filter(function (p) { return p.visited; }).length;
    var candidate = total - visited;
    var affCount = state.places.filter(function (p) { return !!verifiedAffiliate(p); }).length;
    el.innerHTML =
      '<div class="cell"><div class="num">' + total + '</div><div class="lbl">총 수록 장소</div></div>' +
      '<div class="cell visited-cell"><div class="num">' + visited + '</div><div class="lbl">✓ 직접 다녀옴</div></div>' +
      '<div class="cell"><div class="num">' + candidate + '</div><div class="lbl">가볼 후보</div></div>' +
      '<div class="cell"><div class="num">' + affCount + '</div><div class="lbl">예매/제휴 연결</div></div>';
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

  function renderVisitedToggle() {
    var el = document.getElementById("visitedToggle");
    if (!el) return;
    var vCount = state.places.filter(function (p) { return p.visited; }).length;
    el.innerHTML =
      '<button type="button" class="chip seg" data-visited="all" aria-pressed="' + (state.visitedOnly ? "false" : "true") + '">전체<span class="n">' + state.places.length + '</span></button>' +
      '<button type="button" class="chip seg visited-chip" data-visited="only" aria-pressed="' + (state.visitedOnly ? "true" : "false") + '">✓ 직접 다녀옴만<span class="n">' + vCount + '</span></button>';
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

    if (count) {
      count.innerHTML = '조건에 맞는 장소 <b>' + list.length + '</b>곳 / 전체 ' + state.places.length + '곳' +
        (state.visitedOnly ? ' <span class="count-filter">· 직접 다녀옴만</span>' : '');
    }

    if (!list.length) {
      if (cardsEl) cardsEl.innerHTML = "";
      if (tbody) tbody.innerHTML = "";
      if (cardsEl && cardsEl.classList) cardsEl.classList.add("hide");
      if (tableWrap && tableWrap.classList) tableWrap.classList.add("hide");
      if (empty && empty.classList) empty.classList.remove("hide");
      return;
    }
    if (empty && empty.classList) empty.classList.add("hide");

    if (state.view === "table") {
      if (cardsEl && cardsEl.classList) cardsEl.classList.add("hide");
      if (tableWrap && tableWrap.classList) tableWrap.classList.remove("hide");
      if (tbody) tbody.innerHTML = list.map(tableRowHtml).join("");
    } else {
      if (tableWrap && tableWrap.classList) tableWrap.classList.add("hide");
      if (cardsEl && cardsEl.classList) cardsEl.classList.remove("hide");
      if (cardsEl) cardsEl.innerHTML = list.map(cardHtml).join("");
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

  function setVisitedOnly(only) {
    state.visitedOnly = !!only;
    renderVisitedToggle();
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
    state.visitedOnly = false;
    var input = document.getElementById("q");
    if (input) input.value = "";
    renderRegionChips();
    renderVisitedToggle();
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

    var visEl = document.getElementById("visitedToggle");
    if (visEl) visEl.addEventListener("click", function (e) {
      var b = e.target.closest("[data-visited]");
      if (!b) return;
      setVisitedOnly(b.getAttribute("data-visited") === "only");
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
      var t = e.target;
      if (!t || !t.closest) return;
      var favBtn = t.closest("[data-fav]");
      if (favBtn) { toggleFav(favBtn.getAttribute("data-fav")); return; }
      var detailBtn = t.closest("[data-detail]");
      if (detailBtn) {
        if (e.preventDefault) e.preventDefault();
        openDetail(detailBtn.getAttribute("data-detail"));
        return;
      }
      var closeBtn = t.closest("[data-close-modal]");
      if (closeBtn) { closeDetail(); return; }
      var shareBtn = t.closest("[data-share]");
      if (shareBtn) { var sp = placeById(shareBtn.getAttribute("data-share")); if (sp) sharePlace(sp); return; }
      var copyBtn = t.closest("[data-copy]");
      if (copyBtn) { var cp = placeById(copyBtn.getAttribute("data-copy")); if (cp) copyLink(cp); return; }
      var modal = document.getElementById("modal");
      if (modal && t === modal) { closeDetail(); }
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && state.modalId) closeDetail();
    });

    if (typeof window !== "undefined" && window.addEventListener) {
      window.addEventListener("hashchange", handleHash);
    }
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
        renderVisitedToggle();
        render();
        handleHash();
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

  // 테스트/디버그용 (읽기 전용 + 모달 조작)
  window.__BKOD = {
    state: state,
    filtered: filtered,
    verifiedAffiliate: verifiedAffiliate,
    bookingLinksOf: bookingLinksOf,
    render: render,
    setView: setView,
    setVisitedOnly: setVisitedOnly,
    cardHtml: cardHtml,
    tableRowHtml: tableRowHtml,
    detailHtml: detailHtml,
    actionHtml: actionHtml,
    openDetail: openDetail,
    closeDetail: closeDetail,
    handleHash: handleHash,
    parseHash: parseHash,
    permalink: permalink,
    copyLink: copyLink,
    sharePlace: sharePlace,
    placeById: placeById,
    showToast: showToast,
    REGION_CHIPS: REGION_CHIPS,
    COND_CHIPS: COND_CHIPS
  };
})();
