/* 실손보험 4·5세대 전환 · 계약전환 할인 손익분기 계산 엔진
 * 근거 (2026-12-18 기준)
 *  - 금융위원회 2026-05-06 보도자료(fsc.go.kr/no010101/86831)
 *      5세대 실손의료보험 출시 — 특약1(급여 중증, 연 한도 5,000만 원·자기부담 30%·
 *      상급종합병원 입원 연 500만 원 상한) / 특약2(비급여, 연 한도 1,000만 원·자기부담 50%·
 *      도수치료·체외충격파·비급여 주사제·미등재 신의료기술은 면책)
 *      급여 통원 자기부담 = Max[건강보험 본인부담률, 20%, 1만 원/2만 원]
 *      보험료는 4세대 대비 약 30% 인하, 기본계약+특약1만 가입하면 약 50% 인하
 *  - 금융위원회 2026-11-19 보도자료(fsc.go.kr/no010101/88173)
 *      구실손(1·2세대) 계약전환 할인 — 대상기간 '26.11.23.~'27.5.22., 3년간 50% 할인
 *      청약철회 최대 6개월(3개월 안에는 조건 없이), 숙려기간 2영업일
 *      전환신청일 전 6개월 이내·할인기간 중 기존계약(실손 외 담보 포함) 해지·감액 시 할인 종료
 *      2026-11-19 발표일 이전 해지는 예외
 *  - 금융감독원 2026-06-04 「2025년 실손의료보험 사업실적(잠정)」
 *      세대별 판매시기(4세대 2021.7~2026.5), 40대 남성 월보험료 1세대 6.6만·2세대 4.9만·
 *      3세대 3.1만·4세대 2.2만 원, 4세대 재가입주기 5년 도래 '26.7~
 *  - 보험업감독업무시행세칙 별표15 표준약관 §23①②③⑤⑥⑦⑧
 *      무심사 재가입 요건, 2회 이상 안내, 미확인 시 직전 조건 연장, 연장 최대 1년(2026.5.6 개정),
 *      90일 내 취소·전액 환급. 5세대 재가입 주기 숫자는 표준약관에 없어 단정하지 않는다.
 * 2026-12-18 작성. 계산은 참고용이며 실제 보험금·보험료는 약관과 개별 특약으로 정해진다.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    var api = factory();
    root.SS = api;          // 브라우저 전역(UMD). index.html은 SS를 쓴다.
    root.SILSON = api;      // 별칭 — 이름이 바뀌어도 하나는 남게.
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var C = {
    // ① 급여 통원
    GEN4_OUT_COPAY: 0.20,          // 4세대 급여 통원 자기부담 20%
    GEN5_MIN_COPAY: 0.20,          // 5세대 자기부담률 하한 20%
    FLOOR_CLINIC: 10000,           // 의원 최소공제 1만 원
    FLOOR_HOSPITAL: 20000,         // 병원·상급종합 최소공제 2만 원
    MAX_VISIT: 200,                // 연간 통원 횟수 상한
    MAX_TOTAL: 100000000,          // 진료비 총액 상한 1억 원
    // ② 비급여(도수치료·비급여주사 등)
    GEN4_PREMIUM: 22000,           // 40대 남 4세대 월보험료(금감원 2025년 사업실적)
    GEN5_CUT: 0.30,                // 5세대 = 4세대 대비 약 30% 인하
    GEN5_CUT_T1: 0.50,             // 기본계약+특약1만 = 약 50% 인하
    GEN4_NON_COVER: 0.70,          // 4세대 비급여 보상 70%(자기부담 30%)
    GEN5_HALF_COVER: 0.50,         // 5세대 특약2 비중증 보상 50%(자기부담 50%)
    GEN5_EXEMPT_COVER: 0,          // 도수·체외충격파·비급여 주사·미등재 신의료기술 면책
    SPEC2_LIMIT: 10000000,         // 특약2 연 한도 1,000만 원
    SPEC1_LIMIT: 50000000,         // 특약1 연 한도 5,000만 원
    MAX_PREMIUM: 1000000,          // 월보험료 입력 상한 100만 원
    MAX_USE: 50000000,             // 연간 비급여 사용액 상한 5,000만 원
    // ③ 구실손 계약전환 할인
    SWITCH_CUT: 0.50,              // 3년간 50% 할인
    SWITCH_MONTHS: 36,             // 할인 36개월
    SWITCH_START: '2026-11-23',
    SWITCH_END: '2027-05-22',
    WITHDRAW_MONTHS: 6,            // 청약철회 6개월
    WITHDRAW_FREE_MONTHS: 3,       // 3개월 안에는 조건 없이
    COOLING_DAYS: 2,               // 숙려기간 2영업일
    MAX_YEARS: 30,                 // 누적 비교 상한 30년
    // ④ 4세대 재가입 주기
    CYCLE_YEARS: 5,
    EXTEND_MONTHS: 12,             // 미확인 시 연장 최대 1년
    CANCEL_DAYS: 90,               // 90일 내 취소·전액 환급
    GEN4_SALE_START: '2021-07',
    GEN4_SALE_END: '2026-05',
    // 공통
    EPSILON: 0.5
  };

  function num(v) {
    if (v === null || v === undefined || v === '') return 0;
    var n = Number(String(v).replace(/[,\s원%만]/g, ''));
    return isFinite(n) ? n : 0;
  }
  function rawNum(v) {
    if (v === null || v === undefined || v === '') return null;
    var n = Number(String(v).replace(/[,\s원%]/g, ''));
    return isFinite(n) ? n : NaN;
  }
  function clampMin0(n) { return Math.max(0, num(n)); }
  function round0(n) { return Math.round(n + (n >= 0 ? 1e-9 : -1e-9)); }

  // ---------- 날짜(문자열만 다룬다. Duktape에서 Date.parse 의존을 피한다) ----------
  function ymd(s) {
    var m = /^(\d{4})-(\d{1,2})(?:-(\d{1,2}))?$/.exec(String(s || '').trim());
    if (!m) return null;
    return { y: Number(m[1]), m: Number(m[2]), d: m[3] ? Number(m[3]) : 1 };
  }
  function utc(o) { return Date.UTC(o.y, o.m - 1, o.d); }
  function dayDiff(from, to) { return Math.round((utc(to) - utc(from)) / 86400000); }
  function addMonths(o, n) {
    var t = o.m - 1 + n;
    return { y: o.y + Math.floor(t / 12), m: (t % 12 + 12) % 12 + 1, d: 1 };
  }
  function ymStr(o) {
    return o.y + '-' + (o.m < 10 ? '0' : '') + o.m;
  }

  // =====================================================================
  // ① 급여 통원 자기부담 — 4세대 vs 5세대
  //   4세대: Max[본인부담금 × 20%, 1만/2만 원]
  //   5세대: Max[본인부담금 × Max(건보 본인부담률, 20%), 1만/2만 원]
  //   (자기부담금이 최소공제금보다 작으면 실제 부담액까지만)
  // =====================================================================
  function outpatient(raw) {
    var o = raw || {};
    var total = Math.min(clampMin0(o.total), C.MAX_TOTAL);
    var rate = clampMin0(o.copayPct) / 100;            // 건보 본인부담률
    if (rate > 1) rate = 1;
    var floor = String(o.tier) === 'hospital' ? C.FLOOR_HOSPITAL : C.FLOOR_CLINIC;
    var visits = (o.visits === null || o.visits === undefined || o.visits === '')
      ? 1 : Math.min(clampMin0(o.visits), C.MAX_VISIT);

    var insured = total * rate;                         // 건보 본인부담금(실손 청구 대상)
    var covered = total - insured;                      // 공단 부담금

    var g4Rate = C.GEN4_OUT_COPAY;
    var g4CopayRaw = Math.max(insured * g4Rate, floor);
    var g4Copay = Math.min(insured, g4CopayRaw);
    var g4Claim = Math.max(0, insured - g4Copay);

    var g5Rate = Math.max(rate, C.GEN5_MIN_COPAY);
    var g5CopayRaw = Math.max(insured * g5Rate, floor);
    var g5Copay = Math.min(insured, g5CopayRaw);
    var g5Claim = Math.max(0, insured - g5Copay);

    var diffCopay = round0(g5Copay - g4Copay);           // +면 5세대가 더 냄
    var diffClaim = round0(g5Claim - g4Claim);           // −면 5세대가 덜 받음
    var floorHit4 = insured > 0 && insured * g4Rate < floor;
    var floorHit5 = insured > 0 && insured * g5Rate < floor;

    return {
      total: round0(total),
      copayPct: round0(rate * 1000) / 10,
      tier: String(o.tier) === 'hospital' ? 'hospital' : 'clinic',
      floor: floor,
      visits: visits,
      insured: round0(insured),
      covered: round0(covered),
      gen4: { rate: g4Rate, copay: round0(g4Copay), claim: round0(g4Claim), floorHit: floorHit4 },
      gen5: { rate: g5Rate, copay: round0(g5Copay), claim: round0(g5Claim), floorHit: floorHit5 },
      diffCopay: diffCopay,
      diffClaim: diffClaim,
      diffCopayYear: round0(diffCopay * visits),
      diffClaimYear: round0(diffClaim * visits),
      g4ClaimYear: round0(g4Claim * visits),
      g5ClaimYear: round0(g5Claim * visits),
      sameResult: diffClaim === 0
    };
  }

  // =====================================================================
  // ② 비급여(도수치료·비급여 주사 등) 손익분기 — 4세대 유지 vs 5세대 전환
  //   연 보험료 절감 = (4세대 월 − 5세대 월) × 12
  //   손익분기 연간 비급여 사용액 = 절감액 ÷ (4세대 보상률 − 5세대 보상률)
  // =====================================================================
  function nonCover(raw) {
    var o = raw || {};
    var g4p = Math.min(clampMin0(o.gen4Premium), C.MAX_PREMIUM);
    var g5p = (o.gen5Premium === null || o.gen5Premium === undefined || o.gen5Premium === '')
      ? round0(g4p * (1 - C.GEN5_CUT)) : Math.min(clampMin0(o.gen5Premium), C.MAX_PREMIUM);
    var mode = o.gen5Mode || 'exempt';
    var g5Cover;
    if (mode === 'half') g5Cover = C.GEN5_HALF_COVER;
    else if (mode === 'custom') g5Cover = Math.min(1, Math.max(0, clampMin0(o.gen5CoverPct) / 100));
    else { mode = 'exempt'; g5Cover = C.GEN5_EXEMPT_COVER; }

    var g4Cover = C.GEN4_NON_COVER;
    var savingYear = round0((g4p - g5p) * 12);
    var savingMonth = round0(g4p - g5p);
    var gap = g4Cover - g5Cover;                        // 자기부담률 차이
    var breakEven = (gap > 0 && savingYear > 0) ? round0(savingYear / gap) : null;
    var use = Math.min(clampMin0(o.annualUse), C.MAX_USE);
    var g4Claim = round0(Math.min(use * g4Cover, C.SPEC2_LIMIT));
    var g5Claim = round0(Math.min(use * g5Cover, C.SPEC2_LIMIT));
    var lostClaim = round0(g4Claim - g5Claim);
    var net = round0(savingYear - lostClaim);            // +면 5세대 유리
    var g4copay = round0(use - g4Claim);
    var g5copay = round0(use - g5Claim);

    return {
      gen4Premium: round0(g4p),
      gen5Premium: round0(g5p),
      gen5Mode: mode,
      gen4Cover: g4Cover,
      gen5Cover: g5Cover,
      gen5CoverPct: round0(g5Cover * 1000) / 10,
      savingMonth: savingMonth,
      savingYear: savingYear,
      savingRate: g4p > 0 ? (g4p - g5p) / g4p : 0,
      breakEven: breakEven,
      breakEvenMonth: breakEven === null ? null : round0(breakEven / 12),
      annualUse: round0(use),
      gen4Claim: g4Claim,
      gen5Claim: g5Claim,
      gen4Copay: g4copay,
      gen5Copay: g5copay,
      lostClaim: lostClaim,
      net: net,
      favoursSwitch: net > 0,
      sameLine: gap === 0,
      spec2Limit: C.SPEC2_LIMIT,
      useOverLimit: use * g4Cover > C.SPEC2_LIMIT
    };
  }

  // =====================================================================
  // ③ 구실손(1·2세대) 계약전환 50% 할인 — 3년 납입 vs 유지 + 4년 차 복귀
  // =====================================================================
  function switchPlan(raw) {
    var o = raw || {};
    var now = Math.min(clampMin0(o.currentPremium), C.MAX_PREMIUM);
    var normal = Math.min(clampMin0(o.gen5Premium), C.MAX_PREMIUM);
    var cut = (o.discountPct === null || o.discountPct === undefined || o.discountPct === '')
      ? C.SWITCH_CUT : Math.min(1, clampMin0(o.discountPct) / 100);
    var months = (o.months === null || o.months === undefined || o.months === '')
      ? C.SWITCH_MONTHS : Math.min(clampMin0(o.months), 120);
    var years = (o.years === null || o.years === undefined || o.years === '')
      ? 10 : Math.min(clampMin0(o.years), C.MAX_YEARS);

    // 할인 보험료는 원 단위 버림(43,241원의 50% = 21,620원, 금융위 예시와 같게)
    var discounted = Math.floor(normal * (1 - cut));
    var discountOff = round0(normal - discounted);

    var pay3 = round0(discounted * months);
    var keep3 = round0(now * months);
    var save3 = round0(keep3 - pay3);
    var normal3 = round0(normal * months);
    var saveCut3 = round0(normal3 - pay3);

    var afterMonthDiff = round0(normal - now);           // +면 4년 차부터 유지보다 비쌈
    var afterYearDiff = round0(afterMonthDiff * 12);
    var afterPayYear = round0(normal * 12);
    var keepPayYear = round0(now * 12);

    // 할인 3년 절감이 4년 차 이후 초과분으로 얼마에 사라지나
    var breakEvenMonth = null, breakEvenYear = null;
    if (afterMonthDiff > 0 && save3 > 0) {
      breakEvenMonth = round0(months + save3 / afterMonthDiff);
      breakEvenYear = Math.round((breakEvenMonth / 12) * 10) / 10;
    }

    // 누적 비교(할인 종료 후 정상 보험료)
    var totalMonths = Math.round(years * 12);
    var paySwitch = round0(discounted * Math.min(months, totalMonths) + normal * Math.max(0, totalMonths - months));
    var payKeep = round0(now * totalMonths);
    var saveTotal = round0(payKeep - paySwitch);

    // 1년 차(discount 기간 포함)와 4년 차(복귀)만 따로
    var y1Switch = round0(discounted * Math.min(12, months) + normal * Math.max(0, 12 - months));
    var y4Switch = round0(normal * 12);

    return {
      currentPremium: round0(now),
      gen5Premium: round0(normal),
      discountPct: round0(cut * 1000) / 10,
      discountedPremium: discounted,
      discountOff: discountOff,
      months: months,
      years: years,
      payDiscounted3: pay3,
      payKeep3: keep3,
      save3: save3,
      payNormal3: normal3,
      saveCut3: saveCut3,
      afterMonthDiff: afterMonthDiff,
      afterYearDiff: afterYearDiff,
      afterPayYear: afterPayYear,
      keepPayYear: keepPayYear,
      breakEvenMonth: breakEvenMonth,
      breakEvenYear: breakEvenYear,
      paySwitchTotal: paySwitch,
      payKeepTotal: payKeep,
      saveTotal: saveTotal,
      y1Switch: y1Switch,
      y4Switch: y4Switch,
      monthlyCutCheck: round0(discounted * 2) === round0(normal) || Math.abs(discounted * 2 - normal) <= 1,
      start: C.SWITCH_START,
      end: C.SWITCH_END
    };
  }

  // =====================================================================
  // ④ 4세대 재가입 주기(5년) 도래 · 계약전환 신청 마감
  // =====================================================================
  function renewal(raw) {
    var o = raw || {};
    var join = ymd(o.joinMonth);
    var today = ymd(o.today) || ymd('2026-12-18');
    var end = ymd(C.SWITCH_END);
    var res = {
      joinMonth: join ? ymStr(join) : null,
      today: ymStr(today) + '-' + (today.d < 10 ? '0' : '') + today.d,
      dueMonth: null,
      daysToDue: null,
      duePassed: null,
      daysToSwitchEnd: dayDiff(today, end),
      switchEnd: C.SWITCH_END,
      cycleYears: C.CYCLE_YEARS,
      extendMonths: C.EXTEND_MONTHS,
      inSaleWindow: null
    };
    if (join) {
      var due = addMonths({ y: join.y, m: join.m, d: 1 }, C.CYCLE_YEARS * 12);
      res.dueMonth = ymStr(due);
      res.daysToDue = dayDiff(today, due);
      res.duePassed = res.daysToDue <= 0;
      res.inSaleWindow = (ymStr(join) >= C.GEN4_SALE_START && ymStr(join) <= C.GEN4_SALE_END);
    }
    return res;
  }

  // =====================================================================
  // 입력 검증
  // =====================================================================
  function validate(raw) {
    var o = raw || {};
    var errs = [];
    function check(label, v, max, maxLabel) {
      if (v === null || v === undefined || v === '') return;
      var n = rawNum(v);
      if (isNaN(n)) { errs.push(label + '에 숫자를 넣어 주세요.'); return; }
      if (n < 0) errs.push(label + '은 0 이상이어야 합니다.');
      if (max && n > max) errs.push(label + '이 ' + maxLabel + '을 넘습니다. 단위를 확인해 주세요.');
    }
    check('진료비 총액', o.total, C.MAX_TOTAL, '1억 원');
    check('건강보험 본인부담률', o.copayPct, 100, '100%');
    check('연간 통원 횟수', o.visits, C.MAX_VISIT, '200회');
    check('4세대 월 보험료', o.gen4Premium, C.MAX_PREMIUM, '100만 원');
    check('5세대 월 보험료', o.gen5Premium, C.MAX_PREMIUM, '100만 원');
    check('연간 비급여 사용액', o.annualUse, C.MAX_USE, '5,000만 원');
    check('5세대 보상률', o.gen5CoverPct, 100, '100%');
    check('현재(구실손) 월 보험료', o.currentPremium, C.MAX_PREMIUM, '100만 원');
    check('전환 후 5세대 정상 월 보험료', o.switchGen5Premium, C.MAX_PREMIUM, '100만 원');
    check('할인율', o.discountPct, 100, '100%');
    check('할인 기간(개월)', o.months, 120, '120개월');
    check('누적 비교 기간(년)', o.years, C.MAX_YEARS, '30년');
    if (o.joinMonth && !ymd(o.joinMonth)) errs.push('4세대 가입 연월을 2021-07 형식으로 넣어 주세요.');
    return errs;
  }

  // =====================================================================
  // 통합 분석 + 확인할 점
  // =====================================================================
  function analyze(raw) {
    var o = raw || {};
    var out = outpatient(o);
    var nc = nonCover(o);
    var sw = switchPlan({
      currentPremium: o.currentPremium,
      gen5Premium: (o.switchGen5Premium === null || o.switchGen5Premium === undefined || o.switchGen5Premium === '')
        ? o.gen5Premium : o.switchGen5Premium,
      discountPct: o.discountPct,
      months: o.months,
      years: o.years
    });
    var rn = renewal({ joinMonth: o.joinMonth, today: o.today });

    // 전환 vs 유지: 급여 통원에서 덜 받는 돈 + 비급여 절감·손실
    var totalNet = round0(nc.net + out.diffClaimYear);
    var warnings = [];

    // --- ① 급여 통원 (diffClaim은 5세대 보험금 − 4세대 보험금이라 음수면 5세대가 덜 받는다)
    if (out.total > 0) {
      if (out.diffClaim < 0) {
        warnings.push({ level: 'warn', text: '같은 진료비라도 5세대는 급여 통원에서 ' + fmtManWon(-out.diffClaim)
          + '을 덜 받습니다. 자기부담률이 건보 본인부담률(' + fmtPct(out.copayPct, 0) + ')까지 올라가기 때문입니다.'
          + (out.visits > 1 ? ' 연 ' + out.visits + '회면 ' + fmtManWon(-out.diffClaimYear) + '입니다.' : '') });
      } else {
        warnings.push({ level: 'ok', text: '이 조건에서는 4세대와 5세대 급여 통원 보험금이 같습니다. '
          + (out.gen4.floorHit ? '최소공제금 ' + fmtManWon(out.floor) + '이 자기부담률보다 커서 양쪽 다 최소공제금만 냅니다.' : '') });
      }
      if (out.gen4.floorHit) {
        warnings.push({ level: 'info', text: '진료비가 작아 최소공제금(' + fmtManWon(out.floor) + ')이 먼저 걸립니다. '
          + '의원 1만 원·병원과 상급종합병원 2만 원이 기준입니다.' });
      }
    }

    // --- ② 비급여
    if (nc.savingYear > 0) {
      warnings.push({ level: 'ok', text: '5세대 보험료가 월 ' + fmtManWon(nc.savingMonth) + ' 싸면 연 '
        + fmtManWon(nc.savingYear) + '을 아낍니다.' + (nc.breakEven !== null
          ? ' 이 돈을 비급여 보험금으로 되찾는 선이 연 ' + fmtManWon(nc.breakEven) + '입니다.'
          : '') });
    } else if (nc.savingYear < 0) {
      warnings.push({ level: 'bad', text: '5세대 예상 보험료가 4세대보다 월 ' + fmtManWon(-nc.savingMonth)
        + ' 비쌉니다. 전환하면 비급여는 더 막히고 보험료도 더 내는 구조입니다.' });
    }
    if (nc.breakEven !== null && nc.breakEven > 0) {
      warnings.push({ level: nc.gen5Mode === 'exempt' ? 'bad' : 'warn',
        text: (nc.gen5Mode === 'exempt'
          ? '5세대 특약2는 도수치료·체외충격파·비급여 주사제·미등재 신의료기술을 면책합니다. '
          : '5세대 특약2는 비중증 비급여 자기부담이 50%입니다. ')
          + '연 비급여 사용액이 ' + fmtManWon(nc.breakEven) + '을 넘으면 전환이 손해로 돌아섭니다.' });
    }
    if (nc.useOverLimit) {
      warnings.push({ level: 'info', text: '5세대 특약2는 연 한도 ' + fmtManWon(nc.spec2Limit)
        + '입니다. 4세대에서도 특약 한도가 따로 있으니 약관의 한도를 함께 보세요.' });
    }
    if (nc.net !== 0) {
      warnings.push({ level: nc.net > 0 ? 'ok' : 'bad', text: '연 비급여 ' + fmtManWon(nc.annualUse)
        + '을 쓰는 조건이면 5세대 전환이 연 ' + fmtManWon(Math.abs(nc.net)) + (nc.net > 0 ? ' 유리합니다' : ' 손해입니다')
        + ' (보험료 절감 ' + fmtManWon(nc.savingYear) + ' − 보험금 감소 ' + fmtManWon(nc.lostClaim) + ').' });
    }
    if (nc.gen5Mode === 'exempt') {
      warnings.push({ level: 'info', text: '도수치료를 거의 쓰지 않으면 특약2 면책은 손해가 아닙니다. 반대로 연 11만 원대만 넘게 쓰면 그해는 4세대가 낫습니다.' });
    }

    // --- ③ 계약전환
    if (sw.currentPremium > 0) {
      warnings.push({ level: 'ok', text: '계약전환 후 3년 동안 ' + fmtManWon(sw.save3) + '을 아낍니다(월 '
        + fmtManWon(sw.currentPremium) + ' → ' + fmtManWon(sw.discountedPremium) + ', 36개월).' });
      if (sw.afterMonthDiff > 0) {
        warnings.push({ level: 'bad', text: '4년 차부터 정상 보험료 ' + fmtManWon(sw.gen5Premium)
          + '으로 돌아가 유지보다 월 ' + fmtManWon(sw.afterMonthDiff) + ' 비쌉니다. 3년 절감분은 '
          + (sw.breakEvenMonth !== null ? sw.breakEvenMonth + '개월(약 ' + sw.breakEvenYear + '년) 만에 사라집니다.' : '곧 사라집니다.') });
      } else if (sw.afterMonthDiff < 0) {
        warnings.push({ level: 'ok', text: '4년 차에 정상 보험료로 돌아가도 ' + fmtManWon(sw.gen5Premium)
          + '이라 지금(' + fmtManWon(sw.currentPremium) + ')보다 월 ' + fmtManWon(-sw.afterMonthDiff) + ' 쌉니다. 할인이 끝나도 손해가 아닙니다.' });
      }
      warnings.push({ level: 'info', text: '할인은 3년이 끝나면 전환 후 보험료의 2배(정상 보험료)로 돌아갑니다. '
        + '지금 내는 보험료가 ' + fmtManWon(sw.currentPremium) + '이니 4년 차 연 납입액은 '
        + fmtManWon(sw.y4Switch) + '입니다.' });
    }

    // --- ④ 재가입 주기
    if (rn.dueMonth) {
      if (rn.duePassed) {
        warnings.push({ level: 'warn', text: '4세대 재가입 주기(5년)가 ' + rn.dueMonth + '에 이미 도래했습니다. '
          + '보험사 통지에 답하지 않으면 5세대로 바뀌는 게 아니라 직전 조건으로 연장되고, 연장은 최대 1년 뒤 해지로 이어집니다(표준약관 §23⑤⑦).' });
      } else {
        warnings.push({ level: 'info', text: '4세대 재가입 주기는 ' + rn.dueMonth + '에 도래합니다(' + Math.abs(rn.daysToDue) + '일 뒤). '
          + '통지는 2회 이상 오고, 답하지 않으면 직전 조건 연장 → 최대 1년 → 해지 순서입니다.' });
      }
    }
    if (rn.daysToSwitchEnd > 0) {
      warnings.push({ level: 'info', text: '구실손 계약전환 할인 신청은 ' + C.SWITCH_END + '까지입니다(' + rn.daysToSwitchEnd + '일 남음). 이후 연장은 확정되지 않았습니다.' });
    } else if (rn.daysToSwitchEnd <= 0) {
      warnings.push({ level: 'bad', text: '구실손 계약전환 할인 대상기간(' + C.SWITCH_START + '~' + C.SWITCH_END + ')이 지났습니다. 연장 여부는 공지로 확인해야 합니다.' });
    }
    warnings.push({ level: 'info', text: '청약철회는 6개월까지 가능하고 3개월 안에는 조건 없이 철회할 수 있습니다. 숙려기간은 2영업일입니다.' });
    warnings.push({ level: 'info', text: '전환 신청일 전 6개월 안에, 또는 할인기간 중 실손 외 담보까지 해지·감액하면 할인이 끝납니다(2026-11-19 이전 해지는 예외).' });

    return {
      input: {
        total: out.total, copayPct: out.copayPct, tier: out.tier, visits: out.visits,
        gen4Premium: nc.gen4Premium, gen5Premium: nc.gen5Premium, gen5Mode: nc.gen5Mode,
        annualUse: nc.annualUse, currentPremium: sw.currentPremium, switchGen5Premium: sw.gen5Premium,
        discountPct: sw.discountPct, months: sw.months, years: sw.years, joinMonth: rn.joinMonth, today: rn.today
      },
      outpatient: out,
      noncover: nc,
      switch: sw,
      renewal: rn,
      totalNet: totalNet,
      totalNetLabel: totalNet === 0 ? '차이 없음'
        : (totalNet > 0 ? '5세대 전환이 연 ' + fmtManWon(totalNet) + ' 유리' : '4세대 유지가 연 ' + fmtManWon(-totalNet) + ' 유리'),
      warnings: warnings
    };
  }

  // ---------- 표기 ----------
  function group(n) {
    var neg = n < 0;
    var s = String(Math.round(Math.abs(n || 0)));
    var out = '';
    for (var i = 0; i < s.length; i++) {
      var left = s.length - i;
      out += s.charAt(i);
      if (left > 1 && (left - 1) % 3 === 0) out += ',';
    }
    return (neg ? '-' : '') + out;
  }
  function won(n) { return group(n) + '원'; }
  function fmtManWon(n) {
    n = Math.round(n || 0);
    var sign = n < 0 ? '-' : '';
    var a = Math.abs(n);
    var eok = Math.floor(a / 100000000);
    var man = Math.floor((a % 100000000) / 10000);
    var wonPart = a % 10000;
    var s = '';
    if (eok) s += group(eok) + '억';
    if (man) s += (s ? ' ' : '') + group(man) + '만';
    if (wonPart) s += (s ? ' ' : '') + group(wonPart) + '원';
    if (!s) s = '0원';
    else if (!wonPart) s += '원';
    return sign + s;
  }
  function fmtPct(v, digits) {
    var d = digits === undefined ? 1 : digits;
    var p = Math.pow(10, d);
    var s = (Math.round(num(v) * p) / p).toFixed(d);
    if (d > 0) s = s.replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
    return s + '%';
  }
  function fmtPctPoint(v, digits) {
    var d = digits === undefined ? 1 : digits;
    var p = Math.pow(10, d);
    return (Math.round(num(v) * p) / p).toFixed(d) + '%';
  }

  return {
    LIMITS: C,
    outpatient: outpatient,
    nonCover: nonCover,
    switchPlan: switchPlan,
    renewal: renewal,
    validate: validate,
    analyze: analyze,
    fmtManWon: fmtManWon,
    fmtPct: fmtPct,
    fmtPctPoint: fmtPctPoint,
    won: won,
    group: group,
    toWon: function (v) { return Math.round(num(v)); },
    pct: function (v) { return fmtPct(v); }
  };
});
