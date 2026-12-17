/* 2027 DSR 소득산정 · 주담대 한도 계산 엔진
 * 근거 (2026-12-16 확인)
 *  - 금융감독원 「은행업감독업무시행세칙 개정 사전예고(안)」(2026.12.11., 의견제출시한 2026-12-31)
 *      별표 18(주택담보대출의 소득 산정 방법) 9.다.(1)
 *        "3년간 증빙자료를 통해 확인된 소득이 20%를 초과하여 증가한 경우 2개년 평균,
 *         30%를 초과한 경우 2개년 평균과 3개년 평균 중 작은 것"
 *        소득이 감소한 경우 1개년
 *        휴직·복직 등 예외는 한국주택금융공사 보금자리론 증빙소득 산정방법 준용
 *      부칙 — 시행일 2027.1.25, 경과조치 3호(2027.1.24까지 전산 접수 완료 등)
 *      ※ 사전예고안이라 확정 전. 시행세칙 확정본과 다를 수 있다.
 *  - 금융위원회 「부동산 시장 안정을 위한 금융 종합대책」(2026.8.13.)
 *      DSR 은행 40% · 2금융 50%, 주택가격별 한도 15억 이하 6억 · 15억~25억 4억 · 25억 초과 2억
 *  - 금융위원회 보도자료(2026.12.10.) 스트레스 DSR
 *      수도권 3.0%(3단계, 100% 반영) / 지방 2027년 상반기 2단계 유지(1.5% × 50% = 0.75%)
 *      스트레스 금리는 매년 12월 말 은행연합회 고시
 *  - 한국주택금융공사 공식 안내 — 휴직 중이면 휴직 직전 2개년 확인 후 휴직 전 최근 연도 소득,
 *      복직 3개월 미만이면 휴직자로 볼 수 있다(보금자리론 증빙소득 산정방법)
 * 2026-12-16 작성. 참고용 계산기.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else { var api = factory(); root.DI = api; root.FL = api; }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var C = {
    DSR_BANK: 0.40,                 // 은행권 DSR 40%
    DSR_NONBANK: 0.50,              // 2금융권 50%
    STRESS_METRO: 3.0,              // 수도권 스트레스 금리(%p, 3단계 100%)
    STRESS_LOCAL: 0.75,             // 지방 2단계 1.5% × 50%
    BASE_RATE_DEFAULT: 4.98,        // 한국은행 2026-10 신규 주담대 평균금리
    BAND_MID: 0.20,                 // 20% 초과 → 2개년 평균
    BAND_HIGH: 0.30,                // 30% 초과 → 2개년·3개년 중 작은 값
    GIFT_CAP_TIERS: [
      { upTo: 1500000000, cap: 600000000, label: '15억 원 이하 → 6억 원' },
      { upTo: 2500000000, cap: 400000000, label: '15억~25억 원 → 4억 원' },
      { upTo: Infinity, cap: 200000000, label: '25억 원 초과 → 2억 원' }
    ],
    START_DATE: '2027-01-25',       // 예고안 시행일
    GRACE_DATE: '2027-01-24',       // 경과조치 접수 마감
    MAX_INCOME: 1000000000,         // 연소득 상한 10억 원(입력 안전장치)
    MAX_PRICE: 10000000000,         // 주택가격 상한 100억 원
    MIN_YEARS: 1,
    MAX_YEARS: 50,
    MIN_RATE: 0,
    MAX_RATE: 20
  };

  function num(v) {
    if (v === null || v === undefined || v === '') return 0;
    var n = Number(String(v).replace(/[,\s원%p]/g, ''));
    return isFinite(n) ? n : 0;
  }
  function manToWon(v) { return num(v) * 10000; }

  function normalize(raw) {
    var o = raw || {};
    var y1 = Math.min(Math.max(0, num(o.y1)), C.MAX_INCOME / 10000);
    var y2 = Math.min(Math.max(0, num(o.y2)), C.MAX_INCOME / 10000);
    var y3 = Math.min(Math.max(0, num(o.y3)), C.MAX_INCOME / 10000);
    var region = o.region === 'local' ? 'local' : (o.region === 'custom' ? 'custom' : 'metro');
    var stress = region === 'metro' ? C.STRESS_METRO : (region === 'local' ? C.STRESS_LOCAL : num(o.stress));
    var dsr = o.dsr === 'nonbank' ? C.DSR_NONBANK : C.DSR_BANK;
    var years = num(o.years);
    if (years <= 0) years = 30;
    years = Math.min(Math.max(years, C.MIN_YEARS), C.MAX_YEARS);
    var baseRate = (o.baseRate === null || o.baseRate === undefined || o.baseRate === '')
      ? C.BASE_RATE_DEFAULT : Math.min(Math.max(num(o.baseRate), C.MIN_RATE), C.MAX_RATE);
    return {
      y1: y1, y2: y2, y3: y3,
      housePrice: Math.min(Math.max(0, manToWon(o.housePrice)), C.MAX_PRICE),
      region: region,
      stress: stress,
      baseRate: baseRate,
      judgeRate: baseRate + stress,
      dsr: dsr,
      years: years,
      existingAnnual: Math.max(0, manToWon(o.existingAnnual)),
      leaveException: !!(o.leaveException === true || o.leaveException === 'yes' || o.leaveException === 'true'),
      leaveIncome: Math.min(Math.max(0, num(o.leaveIncome)), C.MAX_INCOME / 10000),
      applyDate: (o.applyDate || '').toString().trim()
    };
  }

  function validate(raw) {
    var o = raw || {};
    var errs = [];
    function check(label, v, max, maxLabel) {
      if (v === null || v === undefined || v === '') return;
      var n = Number(String(v).replace(/[,\s원%p]/g, ''));
      if (!isFinite(n)) { errs.push(label + '에 숫자를 넣어 주세요.'); return; }
      if (n < 0) errs.push(label + '은 0 이상이어야 합니다.');
      if (max && n > max) errs.push(label + '이 ' + maxLabel + '을 넘습니다. 단위를 확인해 주세요.');
    }
    check('최근 연도 소득', o.y1, 100000, '10억 원');
    check('직전 연도 소득', o.y2, 100000, '10억 원');
    check('재직전 연도 소득', o.y3, 100000, '10억 원');
    check('주택가격', o.housePrice, 1000000, '100억 원');
    check('기준 금리', o.baseRate, C.MAX_RATE, '20%');
    check('만기(년)', o.years, C.MAX_YEARS, '50년');
    check('기존 대출 연간 원리금', o.existingAnnual, 1000000, '100억 원');
    if (!o.y1 || num(o.y1) <= 0) errs.push('최근 연도 소득을 넣어 주세요.');
    return errs;
  }

  // ---------- 소득 산정 (예고안 별표18 9.다.(1)) ----------
  // 비교 기준은 직전 연도 소득(y2). 예고안 문구 "3년간 증빙자료 … 20%를 초과하여 증가한 경우"의
  // 증가율은 직전 연도 대비로 본다(금감원 예고안 규제영향분석서 예시·보도 계산 모두 직전 연도 기준).
  function incomeRule(y1, y2, y3) {
    var have3 = y3 > 0;
    var have2 = y2 > 0;
    var yearsUsed = have3 ? 3 : (have2 ? 2 : 1);
    var base = have2 ? y2 : 0;
    var twoAvg = have2 ? (y1 + y2) / 2 : y1;
    var threeAvg = have3 ? (y1 + y2 + y3) / 3 : (have2 ? (y1 + y2) / 2 : y1);
    var ratio = base > 0 ? (y1 - base) / base : 0;

    var band = 'single';
    var recognized = y1;
    var compare = null;
    if (yearsUsed >= 2 && y1 > base) {
      if (ratio > C.BAND_HIGH) {
        band = 'three';
        recognized = Math.min(twoAvg, threeAvg);
        compare = { twoAvg: twoAvg, threeAvg: threeAvg };
      } else if (ratio > C.BAND_MID) {
        band = 'two';
        recognized = twoAvg;
      }
    }

    var label = {
      single: '최근 연도 1개년',
      two: '2개년 평균',
      three: '2개년·3개년 중 작은 값'
    }[band];

    var reason;
    if (yearsUsed === 1) reason = '증빙할 수 있는 소득이 1개년뿐이라 최근 연도 소득을 씁니다.';
    else if (ratio < 0) reason = '최근 연도 소득이 직전보다 줄어 1개년으로 봅니다(현행은 20% 차이면 평균).';
    else if (ratio === 0) reason = '최근 연도 소득이 직전과 같아 1개년으로 봅니다.';
    else if (band === 'single') reason = '직전 연도보다 ' + fmtPct(ratio * 100, 1) + ' 늘어 20% 이하라 1개년으로 봅니다.';
    else if (band === 'two') reason = '직전 연도보다 ' + fmtPct(ratio * 100, 1) + ' 늘어 20%를 넘었습니다. 2개년 평균을 씁니다.';
    else reason = '직전 연도보다 ' + fmtPct(ratio * 100, 1) + ' 늘어 30%를 넘었습니다. 2개년 평균('
      + fmtManWon(twoAvg * 10000) + ')과 3개년 평균(' + fmtManWon(threeAvg * 10000) + ') 중 작은 값을 씁니다.';

    // 20%·30% 경계값(직전 연도 소득 기준)
    var edges = null;
    if (base > 0) {
      edges = {
        priorAvg: base,
        singleMax: base * (1 + C.BAND_MID),              // 이 금액까지 1개년(20% '초과'가 아님)
        twoMax: base * (1 + C.BAND_HIGH)                 // 이 금액까지 2개년 평균
      };
    }

    return {
      y1: y1, y2: y2, y3: y3,
      yearsUsed: yearsUsed,
      priorAvg: base,
      increaseRate: ratio,
      band: band,
      bandLabel: label,
      recognized: recognized,
      twoYearAvg: twoAvg,
      threeYearAvg: threeAvg,
      compare: compare,
      reason: reason,
      edges: edges,
      isSingle: band === 'single'
    };
  }

  function capOf(housePrice) {
    for (var i = 0; i < C.GIFT_CAP_TIERS.length; i++) {
      if (housePrice <= C.GIFT_CAP_TIERS[i].upTo) return C.GIFT_CAP_TIERS[i];
    }
    return C.GIFT_CAP_TIERS[C.GIFT_CAP_TIERS.length - 1];
  }

  function limitFor(incomeMan, o) {
    var annualCap = incomeMan * 10000 * o.dsr;            // 연간 원리금 상환 가능액
    var monthlyAvail = annualCap / 12 - o.existingAnnual / 12;
    var months = Math.round(o.years * 12);
    var r = o.judgeRate / 100 / 12;
    var factor = r > 0 ? (1 - Math.pow(1 + r, -months)) / r : months;
    if (!isFinite(factor) || factor <= 0) factor = months;
    var dsrLimit = monthlyAvail > 0 ? monthlyAvail * factor : 0;
    var tier = capOf(o.housePrice);
    var final = Math.min(dsrLimit, tier.cap);
    return {
      income: incomeMan,
      annualCap: annualCap,
      monthlyAvail: Math.max(0, monthlyAvail),
      factor: factor,
      months: months,
      dsrLimit: dsrLimit,
      capped: dsrLimit > tier.cap,
      cap: tier.cap,
      capLabel: tier.label,
      limit: final,
      monthlyPayment: factor > 0 ? final / factor : 0
    };
  }

  function analyze(raw) {
    var o = normalize(raw);
    var rule = incomeRule(o.y1, o.y2, o.y3);

    // 휴직·복직 예외(보금자리론 준용) — 켜면 휴직 전 최근 연도 소득을 그대로 인정
    if (o.leaveException && o.leaveIncome > 0) {
      rule = incomeRule(o.leaveIncome, o.y2, o.y3);
      rule.recognized = o.leaveIncome;
      rule.band = 'leave';
      rule.bandLabel = '휴직 전 소득 인정(예외)';
      rule.reason = '휴직·복직 예외를 적용해 휴직 전 최근 연도 소득 ' + fmtManWon(o.leaveIncome * 10000)
        + '을 그대로 인정했습니다. 한국주택금융공사 보금자리론 증빙소득 산정방법을 준용합니다.';
      rule.isSingle = true;
    }

    var revised = limitFor(rule.recognized, o);
    var legacy3 = limitFor(rule.threeYearAvg, o);   // 현행: 3개년 평균
    var legacy1 = limitFor(o.y1, o);                // 현행: 상시소득 1개년(재직증명서)

    var diffVs1 = revised.limit - legacy1.limit;
    var diffVs3 = revised.limit - legacy3.limit;

    // 20% 경계 절벽: 1개년 인정 상한(singleMax)과 1원 초과 시
    var cliff = null;
    if (rule.edges && rule.edges.priorAvg > 0 && o.y2 > 0) {
      var maxEdge = rule.edges.singleMax;                       // 정확히 20% → 1개년
      var overEdge = maxEdge + 0.0001;                          // 1원 초과(만원 단위 0.0001만 원 = 1원)
      var atMax = limitFor(maxEdge, o);
      var atOver = limitFor((overEdge + o.y2) / 2, o);
      cliff = {
        income: maxEdge,
        incomeOver: overEdge,
        limitAt: atMax.limit,
        limitOver: atOver.limit,
        drop: atMax.limit - atOver.limit
      };
    }

    // 접수 시점(경과조치)
    var grace = null;
    if (o.applyDate && /^\d{4}-\d{2}-\d{2}$/.test(o.applyDate)) {
      var d = Date.parse(o.applyDate + 'T00:00:00+09:00');
      var g = Date.parse(C.GRACE_DATE + 'T23:59:59+09:00');
      var s = Date.parse(C.START_DATE + 'T00:00:00+09:00');
      grace = {
        date: o.applyDate,
        beforeStart: d < s,
        inGrace: d <= g,
        daysToGrace: Math.ceil((g - d) / 86400000),
        legacyApplies: d <= g
      };
    }

    var warnings = [];
    if (rule.band === 'two') {
      warnings.push({
        level: 'warn',
        text: '소득이 20%를 넘게 늘어 2개년 평균(' + fmtManWon(rule.twoYearAvg * 10000) + ')으로 낮춰 잡힙니다. 최근 연도 소득 '
          + fmtManWon(o.y1 * 10000) + '으로 계산하면 ' + fmtManWon(legacy1.limit) + '까지 나오지만, 인정소득이 줄어 한도가 '
          + fmtManWon(Math.abs(diffVs1)) + ' 줄어듭니다.'
      });
    }
    if (rule.band === 'three') {
      warnings.push({
        level: 'bad',
        text: '소득이 30%를 넘게 늘어 2개년 평균(' + fmtManWon(rule.twoYearAvg * 10000) + ')과 3개년 평균('
          + fmtManWon(rule.threeYearAvg * 10000) + ') 중 작은 값인 ' + fmtManWon(rule.recognized * 10000)
          + '만 인정됩니다. 성과급이 컸던 해에 대출 한도가 크게 깎이는 구간입니다.'
      });
    }
    if (rule.band === 'single' && rule.increaseRate < 0) {
      warnings.push({
        level: 'warn',
        text: '최근 연도 소득이 줄었습니다. 현행은 직전 소득과 20% 넘게 차이 나면 평균을 썼지만, 개정 뒤에는 최근 연도 1개년만 봅니다. 소득이 줄어든 해에 대출을 받으면 한도가 그만큼 작아집니다.'
      });
    }
    if (cliff) {
      warnings.push({
        level: 'info',
        text: '경계선: 직전 연도 소득이 ' + fmtManWon(rule.edges.priorAvg * 10000) + '일 때 최근 연도 소득이 '
          + fmtManWon(cliff.income * 10000) + '까지면 1개년으로 인정되지만, 1원만 더 벌면 2개년 평균으로 바뀌어 한도가 '
          + fmtManWon(cliff.drop) + ' 줄어듭니다.'
      });
    }
    if (revised.capped) {
      warnings.push({
        level: 'warn',
        text: 'DSR로 계산한 한도(' + fmtManWon(revised.dsrLimit) + ')가 주택가격별 상한(' + fmtManWon(revised.cap)
          + ')을 넘어 상한이 적용됩니다. 소득이 아무리 높아도 이 금액을 넘길 수 없습니다.'
      });
    }
    if (o.existingAnnual > 0) {
      warnings.push({
        level: 'info',
        text: '기존 대출 연간 원리금 ' + fmtManWon(o.existingAnnual) + '을 빼고 계산했습니다. DSR은 새 대출과 기존 대출의 원리금을 모두 합쳐 봅니다.'
      });
    }
    if (o.leaveException && o.leaveIncome > 0) {
      warnings.push({
        level: 'info',
        text: '휴직·복직 예외는 은행이 보금자리론 기준을 준용해 판단합니다. 복직 3개월이 지나면 휴직 전 소득이 아니라 복직 후 소득을 봅니다.'
      });
    }
    warnings.push({
      level: 'info',
      text: '2027-01-24까지 전산 접수까지 끝내면 종전 기준(3개년 평균·상시소득 1개년)으로 심사됩니다. 매매계약과 계약금 납부 증명이 있어야 하고, 은행 창구 접수만으로는 부족합니다.'
    });
    warnings.push({
      level: 'info',
      text: '소득 산정 기준은 2026-12-11 금융감독원 사전예고안입니다. 의견제출이 12-31까지라 확정본에서 문구·비교 기준이 달라질 수 있습니다. 실제 심사 전에 은행에 확정 여부를 확인하세요.'
    });

    return {
      input: o,
      rule: rule,
      revised: revised,
      legacy3: legacy3,
      legacy1: legacy1,
      diffVs1: diffVs1,
      diffVs3: diffVs3,
      cliff: cliff,
      grace: grace,
      warnings: warnings
    };
  }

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

  function fmtManWon(n) {
    n = Math.round(n || 0);
    var sign = n < 0 ? '-' : '';
    var a = Math.abs(n);
    var eok = Math.floor(a / 100000000);
    var man = Math.floor((a % 100000000) / 10000);
    var won = a % 10000;
    var s = '';
    if (eok) s += group(eok) + '억';
    if (man) s += (s ? ' ' : '') + group(man) + '만';
    if (won) s += (s ? ' ' : '') + group(won) + '원';
    if (!s) s = '0원';
    else if (!won) s += '원';
    return sign + s;
  }

  function fmtPct(v, digits) {
    var d = digits === undefined ? 2 : digits;
    var p = Math.pow(10, d);
    return (Math.round(v * p) / p).toFixed(d).replace(/\.?0+$/, '') + '%';
  }

  return {
    LIMITS: C,
    capOf: capOf,
    incomeRule: incomeRule,
    limitFor: limitFor,
    validate: validate,
    analyze: analyze,
    fmtManWon: fmtManWon,
    fmtPct: fmtPct,
    group: group
  };
});
