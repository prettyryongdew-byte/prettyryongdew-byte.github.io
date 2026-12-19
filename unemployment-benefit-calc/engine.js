/* 2026 실업급여(구직급여) 수급기간·실수령액·조기재취업수당 계산 엔진
 * 근거(2026-12-20 기준, 1차 출처 확인)
 *  - 고용보험법 §40① (수급 요건: 기준기간 피보험단위기간 180일 이상, 근로 의사·능력, 수급자격 제한 사유 아님, 적극적 재취업 활동)
 *    §40② (기준기간: 원칙 이직일 이전 18개월 / 질병·부상·휴직 등 30일 이상 보수 없음 → 가산, 최대 3년 / 초단시간 24개월)
 *  - §45 (기초일액 = 이직 당시 평균임금 = 이직일 이전 3개월 임금총액 ÷ 총일수,
 *          ④ 기초일액 < 최저기초일액(이직일 최저임금 × 1일 소정근로시간)이면 최저기초일액,
 *          ⑤ 기초일액 > 대통령령 상한(113,500원)이면 그 금액)
 *  - §46 (구직급여일액 = 기초일액 × 60%, ② 60% 금액이 최저구직급여일액보다 낮으면 최저구직급여일액
 *          최저구직급여일액 = 최저기초일액 × 80%)
 *  - §48① (수급기간: 이직일 다음 날부터 12개월), §49① (대기기간 7일), §50①·별표 1 (소정급여일수 120~270일)
 *  - 고용보험법 시행령 §68① (기초일액 상한 113,500원 — 대통령령 제35934호, 2025.12.23. 개정, 2026.1.1. 시행.
 *          시행 전 이직자는 종전 110,000원 → 1일 66,000원)
 *  - 2026년 최저임금 고시(제2025-47호): 시간급 10,320원 → 하한 8시간 66,048원
 *          (1H 8,256 · 2H 16,512 · 3H 24,768 · 4H 33,024 · 5H 41,280 · 6H 49,536 · 7H 57,792 · 8H 66,048)
 *  - 2025년 최저임금 10,030원 → 하한 8시간 64,192원 / 2027년 최저임금 고시(제2026-60호) 10,700원 → 하한 8시간 68,480원
 *  - 2027년 상한: 현행 시행령 68,100원(하한 68,480원보다 낮아 §46②에 따라 하한 지급).
 *          상한을 하한의 103%로 연동하는 개정안(고용노동부 공고 제2026-446호, 2026.9.22. 입법예고, 2027.1.1. 시행 예정)은
 *          기준일 현재 공포 전 → 68,480 × 103% ≈ 70,534원(참고 추정).
 *  - 조기재취업수당: §64, 시행령 §84① (실업 신고일부터 14일 지난 후 재취업 — 2024.1.1. 이후 수급자격 신청자,
 *          재취업한 날의 전날 기준 소정급여일수 1/2 이상 남고, 12개월 이상 계속 고용 또는 사업 영위;
 *          이직일 당시 65세 이상 자격유지자는 6개월 이상),
 *          §85 (구직급여일액 × 미지급일수 × 1/2), §86② (재취업일부터 12개월 뒤 청구), §84② (2년 내 수령 이력 제외),
 *          §84①1호 라목·고용노동부 고시 제2024-60호 (월 임금 5,740,000원 이상 지급 제외, 2025.1.1.~2027.12.31.)
 *  - 소득세법 §12③마목 (실업급여 비과세 → 표시 금액 = 실수령액)
 *  - 2026.9.1. 고용보험 제도개편 방안(발표안): 구직급여 주 7일 → 주 6일 지급(총 지급액·일수 동일),
 *          상한액 하한의 103% 연동, 조기재취업수당 지급 제외 기준 월 574만 → 300만 원
 *          — 법률·시행령 개정 전이라 계산에 반영하지 않음
 *  - 2028.1.1. 시행 고용보험법 개정(법률 제21473호, 2026.3.17.): 구직급여 산정 기초를 이직 전 1년간 보수로 변경
 *          (2028.1.1. 전 이직자는 종전 규정)
 * 2026-12-20 작성. 계산은 참고용이며 실제 수급자격·금액·일수는 고용센터 심사·실업인정에 따라 달라진다.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    var api = factory();
    root.UB = api;               // 브라우저 전역(UMD). index.html은 UB를 쓴다.
    root.UNEMPLOYMENT = api;     // 별칭 — 이름이 바뀌어도 하나는 남게.
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var C = {
    BENEFIT_RATE: 0.6,            // 구직급여일액 = 기초일액 × 60% (§46①1)
    FLOOR_RATE: 0.8,              // 최저구직급여일액 = 최저기초일액 × 80% (§46①2)
    MIN_WAGE_2025: 10030,         // 2025년 최저임금 시급
    CAP_BASE_2025: 110000,        // 2025.12.31. 이전 이직자 기초일액 상한
    CAP_DAILY_2025: 66000,        // 110,000 × 60%
    MIN_WAGE_2026: 10320,         // 고용노동부 고시 제2025-47호
    CAP_BASE_2026: 113500,        // 시행령 §68 (대통령령 제35934호, 2026.1.1. 시행)
    CAP_DAILY_2026: 68100,        // 113,500 × 60%
    MIN_WAGE_2027: 10700,         // 고용노동부 고시 제2026-60호 (2026.8.5.)
    CAP_BASE_2027_LEGACY: 113500, // 현행 시행령 유지 시 (개정 전)
    CAP_DAILY_2027_LEGACY: 68100,
    CAP_LINK_RATE: 1.03,          // 개정안: 상한 = 하한 × 103%
    CAP_LINK_EST_2027: 70534,     // 68,480 × 103% ≈ 70,534원 (입법예고안 추정, 확정 전)
    WAITING_DAYS: 7,              // §49① 대기기간
    SUPPORT_MONTHS: 12,           // §48① 수급기간 12개월
    SUPPORT_MAX_MONTHS: 48,       // §48② 임신·출산·육아 등 수급기간 연장 상한 4년
    INSURED_MIN_DAYS: 180,        // §40①1 피보험단위기간 180일 이상
    BASE_PERIOD_MONTHS: 18,       // §40② 원칙 기준기간
    BASE_PERIOD_MAX_MONTHS: 36,   // §40②1 가산 상한 3년
    EARLY_MIN_AFTER_DAYS: 14,     // 시행령 §84① 실업 신고일부터 14일 지난 후 재취업 (2024.1.1. 이후 신청자)
    EARLY_MIN_AFTER_DAYS_OLD: 7,  // 2023.12.31. 이전 신청자
    EARLY_KEEP_MONTHS: 12,        // 시행령 §84①1호 12개월 이상 계속 고용
    EARLY_OLD_AGE: 65,            // 이직일 당시 65세 이상(자격 유지자)
    EARLY_OLD_KEEP_MONTHS: 6,     // 65세 이상 6개월 이상 고용 인정
    EARLY_HALF: 0.5,              // 시행령 §85 구직급여일액 × 미지급일수 × 1/2
    EARLY_WAGE_CAP: 5740000,      // 고시 제2024-60호 월 임금 기준 (2025.1.1.~2027.12.31.)
    EARLY_BAN_YEARS: 2,           // 시행령 §84② 2년 내 수령 이력 제외
    MAX_SALARY3M: 3000000000,     // 입력 상한 30억 원
    MAX_USED_DAYS: 270,           // 소정급여일수 최대 270일
    MAX_INSURED_DAYS: 1200,       // 기준기간 최대 3년(약 1,095일)
    MIN_HOURS: 1,
    MAX_HOURS: 8,
    MIN_YEAR: 2020,
    MAX_YEAR: 2027
  };

  // 고용보험법 §50① [별표 1] 소정급여일수 (2019.10.1. 이후 이직자)
  var DAYS_TABLE = {
    under50: { lt1: 120, '1to3': 150, '3to5': 180, '5to10': 210, ge10: 240 },
    over50:  { lt1: 120, '1to3': 180, '3to5': 210, '5to10': 240, ge10: 270 }
  };
  var INSURED_LABEL = {
    lt1: '1년 미만', '1to3': '1년 이상 ~ 3년 미만', '3to5': '3년 이상 ~ 5년 미만',
    '5to10': '5년 이상 ~ 10년 미만', ge10: '10년 이상'
  };
  var AGE_LABEL = { under50: '만 50세 미만', over50: '만 50세 이상 또는 장애인' };
  var SEP_LABEL = { involuntary: '비자발적 이직', justcause: '자진퇴사 · 정당한 사유 주장', voluntary: '단순 자진퇴사' };
  var BASE_LABEL = {
    '18': '이직일 이전 18개월',
    '24': '이직일 이전 24개월 (주 15시간 미만·주 2일 이하)',
    'ext': '18개월 + 보수 없는 기간(질병·휴직 등 30일 이상, 최대 3년)'
  };

  function num(v) {
    if (v === null || v === undefined || v === '') return 0;
    var n = Number(String(v).replace(/[,\s원일시간세개월%]/g, ''));
    return isFinite(n) ? n : 0;
  }
  function rawNum(v) {
    if (v === null || v === undefined || v === '') return null;
    var s = String(v).replace(/[,\s원일시간세개월%]/g, '');
    if (s === '') return null;
    var n = Number(s);
    return isFinite(n) ? n : NaN;
  }
  function clamp(n, lo, hi) { return Math.min(hi, Math.max(lo, n)); }
  function round0(n) { return Math.round(n + (n >= 0 ? 1e-9 : -1e-9)); }
  function floor0(n) { return Math.floor(n + 1e-9); }

  // ---------- 날짜(UTC 기준, 시간대 영향 없음) ----------
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function daysInMonth(y, m) { return new Date(Date.UTC(y, m, 0)).getUTCDate(); }
  function toDays(ymd) { return Math.round(Date.UTC(ymd.y, ymd.m - 1, ymd.d) / 86400000); }
  function fromDays(z) {
    var dt = new Date(z * 86400000);
    return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate() };
  }
  function parseYmd(s) {
    if (s === null || s === undefined) return null;
    var m = /^(\d{4})[-.\/](\d{1,2})[-.\/](\d{1,2})$/.exec(String(s).trim());
    if (!m) return null;
    var y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
    if (mo < 1 || mo > 12 || d < 1 || d > daysInMonth(y, mo)) return null;
    return { y: y, m: mo, d: d };
  }
  function addMonths(ymd, n) {
    var total = ymd.y * 12 + (ymd.m - 1) + n;
    var yy = Math.floor(total / 12);
    var mm = total - yy * 12 + 1;
    var dd = Math.min(ymd.d, daysInMonth(yy, mm));
    return { y: yy, m: mm, d: dd };
  }
  function daysBetween(a, b) { return toDays(b) - toDays(a); }
  function fmtYmd(ymd) { return ymd.y + '-' + pad2(ymd.m) + '-' + pad2(ymd.d); }
  function fmtDate(ymd) { return ymd.y + '년 ' + ymd.m + '월 ' + ymd.d + '일'; }

  // ---------- 이직일 연도별 상·하한 규칙 ----------
  function rulesFor(leave) {
    var y = leave ? leave.y : 2026;
    if (y <= 2025) {
      return {
        year: 2025, minWage: C.MIN_WAGE_2025, capBase: C.CAP_BASE_2025, capDaily: C.CAP_DAILY_2025,
        floor8: floor0(C.MIN_WAGE_2025 * C.FLOOR_RATE * 8), undetermined: false, legacy: true,
        capLinkedEst: null,
        capNote: '2025.12.31. 이전 이직자 · 기초일액 상한 110,000원'
      };
    }
    if (y === 2026) {
      return {
        year: 2026, minWage: C.MIN_WAGE_2026, capBase: C.CAP_BASE_2026, capDaily: C.CAP_DAILY_2026,
        floor8: floor0(C.MIN_WAGE_2026 * C.FLOOR_RATE * 8), undetermined: false, legacy: false,
        capLinkedEst: null,
        capNote: '2026.1.1. 이후 이직자 · 기초일액 상한 113,500원'
      };
    }
    return {
      year: 2027, minWage: C.MIN_WAGE_2027, capBase: C.CAP_BASE_2027_LEGACY, capDaily: C.CAP_DAILY_2027_LEGACY,
      floor8: floor0(C.MIN_WAGE_2027 * C.FLOOR_RATE * 8), undetermined: true, legacy: true,
      capLinkedEst: C.CAP_LINK_EST_2027,
      capNote: '2027.1.1. 이후 이직자 · 하한 68,480원 확정, 상한 시행령 개정 전(현행 68,100원)'
    };
  }

  // 평균임금 산정기간: 이직일 3개월 전 같은 날 ~ 이직일 전날
  function avgPeriod(leave) {
    var start = addMonths(leave, -3);
    var end = fromDays(toDays(leave) - 1);
    return { start: start, end: end, days: daysBetween(start, leave) };
  }

  function minBenefitFor(hours, leave) {
    var rule = rulesFor(leave);
    var h = Math.round(clamp(num(hours) || 8, C.MIN_HOURS, C.MAX_HOURS));
    return floor0(rule.minWage * h * C.FLOOR_RATE);
  }

  // =====================================================================
  // ① 1일 구직급여액 — 고용보험법 §45·§46, 시행령 §68
  // =====================================================================
  function dailyBenefit(raw) {
    var o = raw || {};
    var leave = parseYmd(o.leaveDate) || { y: 2026, m: 11, d: 30 };
    var per = avgPeriod(leave);
    var rule = rulesFor(leave);
    var salary = clamp(num(o.salary3m), 0, C.MAX_SALARY3M);
    var hours = Math.round(clamp(num(o.hours) || 8, C.MIN_HOURS, C.MAX_HOURS));
    var avg = per.days > 0 ? floor0(salary / per.days) : 0;

    var minBase = rule.minWage * hours;                 // 최저기초일액 = 이직일 최저임금 × 1일 소정근로시간
    var minBenefit = floor0(minBase * C.FLOOR_RATE);    // 최저구직급여일액 = 최저기초일액 × 80%
    var capBase = rule.capBase;
    var capDaily = rule.capDaily;

    var base = avg;
    var capped = false, floorApplied = false, floor62 = false;
    if (base > capBase) { base = capBase; capped = true; }      // §45⑤
    if (base < minBase) { base = minBase; floorApplied = true; } // §45④

    var raw60 = floor0(base * C.BENEFIT_RATE);          // §46①1
    var benefit = raw60;
    if (floorApplied) {
      benefit = floor0(base * C.FLOOR_RATE);            // §46①2 (최저기초일액 × 80%)
    } else if (benefit < minBenefit) {
      benefit = minBenefit;                             // §46②
      floor62 = true;
    }

    var band = 'normal', bandLabel = '평균임금 60%';
    if (floorApplied || floor62) {
      band = 'floor';
      bandLabel = (floor62 && capped) ? '하한액 (상한 역전)' : '하한액';
    } else if (capped) {
      band = 'cap';
      bandLabel = '상한액';
    }

    return {
      leave: leave, period: per, rule: rule, salary: round0(salary), hours: hours,
      avg: avg, minBase: minBase, minBenefit: minBenefit, capBase: capBase, capDaily: capDaily,
      base: base, raw60: raw60, benefit: benefit,
      capped: capped, floorApplied: floorApplied, floor62: floor62,
      band: band, bandLabel: bandLabel,
      monthly30: benefit * 30
    };
  }

  // ---------- 소정급여일수 (별표 1) ----------
  function severanceDays(ageGroup, insured) {
    var a = ageGroup === 'over50' ? 'over50' : 'under50';
    var k = DAYS_TABLE.under50.hasOwnProperty(insured) ? insured : '1to3';
    return DAYS_TABLE[a][k];
  }

  // =====================================================================
  // ② 소정급여일수 · 총 예상 수급액 · 수급기간
  // =====================================================================
  function totalView(raw) {
    var o = raw || {};
    var d = dailyBenefit(o);
    var age = o.age === 'over50' ? 'over50' : 'under50';
    var insured = DAYS_TABLE.under50.hasOwnProperty(o.insured) ? o.insured : '1to3';
    var days = DAYS_TABLE[age][insured];
    var other = age === 'over50' ? 'under50' : 'over50';
    var otherDays = DAYS_TABLE[other][insured];
    var start = fromDays(toDays(d.leave) + 1);
    var end = addMonths(d.leave, C.SUPPORT_MONTHS);
    return {
      daily: d,
      age: age, ageLabel: AGE_LABEL[age], insured: insured, insuredLabel: INSURED_LABEL[insured],
      days: days, total: days * d.benefit,
      otherAge: other, otherAgeLabel: AGE_LABEL[other], otherDays: otherDays,
      otherTotal: otherDays * d.benefit, diffDays: otherDays - days,
      diffTotal: (otherDays - days) * d.benefit,
      start: start, end: end, startText: fmtYmd(start), endText: fmtYmd(end),
      endDateText: fmtDate(end), monthly30: d.benefit * 30
    };
  }

  // =====================================================================
  // ③ 수급자격 체크 — 고용보험법 §40
  // =====================================================================
  function eligibilityView(raw) {
    var o = raw || {};
    var daysRaw = rawNum(o.insuredDays);
    var days = (daysRaw === null || isNaN(daysRaw)) ? 0 : Math.max(0, Math.round(daysRaw));
    var sep = (o.separation === 'justcause' || o.separation === 'voluntary') ? o.separation : 'involuntary';
    var base = (o.basePeriod === '24' || o.basePeriod === 'ext') ? o.basePeriod : '18';
    var ok180 = days >= C.INSURED_MIN_DAYS;
    var gap = ok180 ? 0 : C.INSURED_MIN_DAYS - days;

    var sepState, sepDetail;
    if (sep === 'involuntary') {
      sepState = 'ok';
      sepDetail = '권고사직·계약만료·정리해고·폐업·정년 등 비자발적 이직';
    } else if (sep === 'justcause') {
      sepState = 'check';
      sepDetail = '자진퇴사지만 정당한 사유(임금체불·직장 내 괴롭힘·통근 3시간 이상 등 시행규칙 별표 2)에 해당하면 인정 — 증빙·심사';
    } else {
      sepState = 'no';
      sepDetail = '단순 자진퇴사는 원칙적으로 수급자격 제한(고용보험법 §58)';
    }

    var status;
    if (!ok180) status = 'no';
    else if (sepState === 'no') status = 'no';
    else if (sepState === 'check') status = 'check';
    else status = 'ok';

    var items = [
      {
        key: 'days', label: '피보험단위기간 180일 이상', state: ok180 ? 'ok' : 'no',
        detail: ok180
          ? ('입력 ' + group(days) + '일 — ' + BASE_LABEL[base] + ' 기준 180일 이상')
          : ('입력 ' + group(days) + '일 — 180일까지 ' + group(gap) + '일 부족')
      },
      { key: 'sep', label: '비자발적 이직(또는 정당한 사유)', state: sepState, detail: sepDetail },
      { key: 'will', label: '근로 의사·능력 (실업 상태)', state: 'check', detail: '취업할 의사와 능력이 있으면서 취업하지 못한 상태 — 본인 확인' },
      { key: 'effort', label: '적극적인 재취업 활동', state: 'check', detail: '실업인정 기간에 재취업 활동(구직활동·면접 등)을 적극적으로 해야 지급' }
    ];

    var summary, summaryDetail;
    if (status === 'ok') {
      summary = '수급 가능성 높음';
      summaryDetail = '피보험단위기간 180일 이상 · 비자발적 이직으로 수급 요건을 갖췄습니다. 근로 의사·능력과 적극적인 재취업 활동은 고용센터 실업인정에서 확인합니다.';
    } else if (status === 'check') {
      summary = '확인 필요';
      summaryDetail = '피보험단위기간은 충족하지만 이직 사유가 정당한 사유로 인정되는지 고용센터 심사가 필요합니다(시행규칙 별표 2).';
    } else if (!ok180 && sepState === 'no') {
      summary = '수급 곤란';
      summaryDetail = '피보험단위기간 180일 미달이고 단순 자진퇴사라 수급자격이 제한됩니다.';
    } else if (!ok180) {
      summary = '수급 곤란';
      summaryDetail = '피보험단위기간이 180일 미달(입력 ' + group(days) + '일)이라 수급 요건을 갖추지 못합니다.';
    } else {
      summary = '수급 곤란';
      summaryDetail = '단순 자진퇴사는 원칙적으로 수급자격이 제한됩니다(고용보험법 §58). 시행규칙 별표 2의 정당한 이직 사유(임금체불·직장 내 괴롭힘 등)에 해당하면 인정됩니다.';
    }

    return {
      days: days, gap: gap, ok180: ok180, sep: sep, sepLabel: SEP_LABEL[sep], sepState: sepState,
      basePeriod: base, baseLabel: BASE_LABEL[base], status: status, items: items,
      summary: summary, summaryDetail: summaryDetail
    };
  }

  // =====================================================================
  // ④ 조기재취업수당 시뮬레이션 — 고용보험법 §64, 시행령 §84~§86
  //    실업 신고일부터 14일 지난 후 재취업 + 재취업일 전날 기준 잔여 소정급여일수 1/2 이상
  //    + 12개월 이상 계속 고용(또는 사업 영위) → 구직급여일액 × 미지급일수 × 1/2
  // =====================================================================
  function earlyView(raw, tv) {
    var o = raw || {};
    var days = tv ? tv.days : 0;
    var benefit = tv ? tv.daily.benefit : 0;
    var usedRaw = rawNum(o.usedDays);
    var used = (usedRaw === null || isNaN(usedRaw)) ? 0 : clamp(Math.round(usedRaw), 0, C.MAX_USED_DAYS);
    var usedClamped = used > days;
    if (used > days) used = days;
    var remaining = days - used;
    var minRemain = Math.ceil(days / 2);
    var ratio = days > 0 ? remaining / days : 0;
    var halfOk = days > 0 && remaining > 0 && remaining * 2 >= days;
    var afterOk = String(o.after14) !== 'no';
    var keepOk = String(o.keep12) !== 'no';
    var excludedOk = String(o.excluded) !== 'yes';
    var wageRaw = rawNum(o.newWage);
    var wage = (wageRaw === null || isNaN(wageRaw)) ? 0 : Math.max(0, Math.round(wageRaw));
    var wageOk = wage < C.EARLY_WAGE_CAP;

    var eligible = halfOk && afterOk && keepOk && excludedOk && wageOk;
    var amount = eligible ? floor0(remaining * benefit * C.EARLY_HALF) : 0;
    var remainBenefit = remaining * benefit;
    var diff = remainBenefit - amount;
    var maxUsed = days - minRemain;

    var reasons = [];
    if (!afterOk) reasons.push('실업 신고일부터 14일 이내 재취업');
    if (!halfOk) reasons.push('잔여 소정급여일수 ' + group(remaining) + '일이 1/2(' + group(minRemain) + '일) 미만');
    if (!keepOk) reasons.push('12개월 이상 계속 고용(또는 사업 영위) 못 함');
    if (!excludedOk) reasons.push('지급 제외 사유 있음(전 직장 재고용·채용 약속·공무원·2년 내 수령 등)');
    if (!wageOk) reasons.push('새 직장 월 급여 ' + group(wage) + '원이 기준(574만 원) 이상');

    return {
      used: used, usedClamped: usedClamped, remaining: remaining, minRemain: minRemain, maxUsed: maxUsed,
      ratio: ratio, halfOk: halfOk, afterOk: afterOk, keepOk: keepOk, excludedOk: excludedOk,
      wageOk: wageOk, wage: wage, eligible: eligible, amount: amount,
      remainBenefit: remainBenefit, diff: diff, reasons: reasons
    };
  }

  // =====================================================================
  // 입력 검증
  // =====================================================================
  function validate(raw) {
    var o = raw || {};
    var errs = [];

    var salaryRaw = o.salary3m;
    if (salaryRaw === null || salaryRaw === undefined || String(salaryRaw).trim() === '') {
      errs.push('퇴직 전 3개월 임금총액을 넣어 주세요.');
    } else {
      var s = rawNum(salaryRaw);
      if (isNaN(s)) errs.push('퇴직 전 3개월 임금총액에 숫자를 넣어 주세요.');
      else if (s <= 0) errs.push('퇴직 전 3개월 임금총액은 0보다 커야 합니다.');
      else if (s > C.MAX_SALARY3M) errs.push('퇴직 전 3개월 임금총액이 30억 원을 넘습니다. 단위를 확인해 주세요.');
    }

    var lv = parseYmd(o.leaveDate);
    if (!lv) errs.push('이직일을 YYYY-MM-DD 형식으로 넣어 주세요.');
    else if (lv.y < C.MIN_YEAR) errs.push('이직일은 2020년 이후 날짜여야 합니다.');
    else if (lv.y > C.MAX_YEAR) errs.push('이직일이 2027년을 넘습니다. 2028년부터는 이직 전 1년간 보수로 기초일액을 계산해 이 계산기 범위가 아닙니다.');

    var h = rawNum(o.hours);
    if (h !== null && !isNaN(h) && (h < C.MIN_HOURS || h > C.MAX_HOURS)) {
      errs.push('1일 소정근로시간은 1~8시간 사이여야 합니다.');
    }

    var idv = o.insuredDays;
    if (idv === null || idv === undefined || String(idv).trim() === '') {
      errs.push('피보험단위기간(일)을 넣어 주세요.');
    } else {
      var id = rawNum(idv);
      if (isNaN(id)) errs.push('피보험단위기간에 숫자를 넣어 주세요.');
      else if (id < 0) errs.push('피보험단위기간은 0 이상이어야 합니다.');
      else if (id > C.MAX_INSURED_DAYS) errs.push('피보험단위기간이 1,200일을 넘습니다. 기준기간(최대 3년)을 확인해 주세요.');
    }

    var udv = o.usedDays;
    if (udv !== null && udv !== undefined && String(udv).trim() !== '') {
      var ud = rawNum(udv);
      if (isNaN(ud)) errs.push('이미 받은 일수에 숫자를 넣어 주세요.');
      else if (ud < 0) errs.push('이미 받은 일수는 0 이상이어야 합니다.');
      else if (ud > C.MAX_USED_DAYS) errs.push('이미 받은 일수는 소정급여일수 최대 270일을 넘을 수 없습니다.');
    }

    var nwv = o.newWage;
    if (nwv !== null && nwv !== undefined && String(nwv).trim() !== '') {
      var nw = rawNum(nwv);
      if (isNaN(nw)) errs.push('새 직장 월 급여에 숫자를 넣어 주세요.');
      else if (nw < 0) errs.push('새 직장 월 급여는 0 이상이어야 합니다.');
      else if (nw > 100000000) errs.push('새 직장 월 급여가 1억 원을 넘습니다. 단위를 확인해 주세요.');
    }

    return errs;
  }

  // =====================================================================
  // 통합 분석 + 확인할 점
  // =====================================================================
  function analyze(raw) {
    var o = raw || {};
    var tv = totalView(o);
    var d = tv.daily;
    var el = eligibilityView(o);
    var ea = earlyView(o, tv);
    var rule = d.rule;
    var leaveYear = d.leave.y;
    var warnings = [];
    function w(level, text) { warnings.push({ level: level, text: text }); }

    // --- 1일 구직급여액
    if (d.band === 'cap') {
      w('info', rule.year + '년 이직자 상한액 ' + won(d.benefit) + '을 적용했습니다 — 기초일액 상한 '
        + won(d.capBase) + '의 60%. 1일 평균임금 ' + won(d.avg) + '의 60%는 ' + won(floor0(d.avg * C.BENEFIT_RATE))
        + '이지만 상한에서 잘렸습니다.');
    } else if (d.floorApplied) {
      w('info', '1일 평균임금 ' + won(d.avg) + '이 최저기초일액(' + d.hours + '시간 × ' + won(rule.minWage) + ' = '
        + won(d.minBase) + ')보다 낮아, 최저기초일액의 80%인 하한액 ' + won(d.benefit) + '을 적용했습니다.');
    } else if (d.floor62) {
      w('info', '기초일액 ' + won(d.base) + '의 60%(' + won(d.raw60) + ')가 최저구직급여일액 ' + won(d.minBenefit)
        + '보다 낮아 하한액 ' + won(d.benefit) + '을 적용했습니다(고용보험법 §46②).');
    } else {
      w('ok', '1일 평균임금 ' + won(d.avg) + '의 60%인 ' + won(d.benefit) + '을 적용했습니다(상한 ' + won(d.capDaily)
        + '·하한 ' + won(d.minBenefit) + ' 사이).');
    }
    if (d.hours < 8) {
      w('info', '1일 소정근로시간이 ' + d.hours + '시간이면 하한액은 최저임금 ' + won(rule.minWage) + ' × 80% × '
        + d.hours + '시간 = ' + won(d.minBenefit) + '입니다. 상한액은 근로시간과 관계없이 ' + won(d.capDaily) + '입니다.');
    }
    if (leaveYear === 2025) {
      w('info', '이직일이 2025년이면 상한 66,000원(기초일액 110,000원 × 60%)·하한 8시간 64,192원(최저임금 10,030원 × 80% × 8시간)을 적용합니다. 2026.1.1. 이후 이직자부터 상한 68,100원·하한 66,048원입니다.');
    } else if (leaveYear < 2025) {
      w('warn', '2024년 이전 이직자는 최저임금이 달라 하한액이 다릅니다. 이 계산기는 2025년 값으로 계산했습니다.');
    }
    if (leaveYear === 2027) {
      w('warn', '2027.1.1. 이후 이직자는 하한액 68,480원(최저임금 10,700원 × 80% × 8시간)이 확정됐지만 상한액은 시행령 개정 전입니다. 현행 시행령(기초일액 113,500원 → 68,100원)대로면 하한보다 낮아 §46②에 따라 하한액이 지급되고, 상한을 하한의 103%로 연동하는 개정안(2026.9.22. 입법예고, 고용노동부 공고 제2026-446호)이 시행되면 상한은 약 70,534원이 됩니다. 아래 금액은 현행 시행령 기준 참고치입니다.');
    }

    // --- 수급자격
    if (!el.ok180) {
      w('bad', '피보험단위기간이 ' + group(el.days) + '일로 180일에 ' + group(el.gap)
        + '일 부족합니다. 180일 이상이어야 구직급여 수급자격이 생깁니다(고용보험법 §40①1).');
    }
    if (el.sep === 'voluntary') {
      w('bad', '단순 자진퇴사는 원칙적으로 수급자격이 제한됩니다(고용보험법 §58). 임금체불(1년 내 2개월 이상), 최저임금 미달, 직장 내 괴롭힘·성희롱, 통근 3시간 이상, 도산·폐업, 정년·계약만료 등 시행규칙 별표 2의 정당한 이직 사유에 해당하면 인정됩니다.');
    } else if (el.sep === 'justcause') {
      w('warn', '자진퇴사라도 시행규칙 별표 2의 정당한 이직 사유(임금체불·최저임금 미달·직장 내 괴롭힘·성희롱·통근 3시간 이상·질병·육아휴직 불허 등)로 인정되면 수급자격이 주어집니다. 사유와 증빙을 고용센터에 제출해야 합니다.');
    } else if (el.ok180) {
      w('ok', '피보험단위기간 ' + group(el.days) + '일(180일 이상)과 비자발적 이직 요건을 충족했습니다. 근로 의사·능력과 적극적 재취업 활동은 고용센터 실업인정에서 확인합니다.');
    }

    // --- 소정급여일수·총액
    w('info', '소정급여일수 ' + tv.days + '일 × 1일 ' + won(d.benefit) + ' = ' + fmtManWon(tv.total)
      + '입니다. 이직일 다음 날(' + tv.startText + ')부터 12개월인 ' + tv.endText
      + ' 안에 실업인정을 받은 날에 대해 지급합니다. 대기기간은 실업 신고일부터 7일로 이 기간은 지급하지 않습니다(§49①).');
    if (tv.age === 'under50') {
      w('info', '이직일 당시 만 50세 이상(또는 장애인)이었다면 같은 피보험기간에 소정급여일수가 ' + tv.otherDays + '일(+'
        + tv.diffDays + '일)로 ' + fmtManWon(tv.diffTotal) + ' 더 받습니다.');
    } else {
      w('info', '만 50세 미만이었다면 소정급여일수가 ' + tv.otherDays + '일로 ' + Math.abs(tv.diffDays)
        + '일 적습니다(50세 이상·장애인은 1년 이상 구간부터 30일 많음).');
    }
    w('info', '구직급여는 비과세 소득이라(소득세법 §12③마목) 세금을 떼지 않습니다. 화면 금액이 그대로 실수령액입니다.');
    w('info', '피보험기간은 이직일 이전 3년 이내 전 직장 기간을 합산하되 그 전 직장에서 구직급여를 받은 기간은 뺍니다(§50④). 기준기간은 원칙 18개월이며, 질병·부상·임신·출산·육아휴직 등으로 30일 이상 보수를 받지 못한 기간은 최대 3년까지 가산합니다(§40②1).');
    w('info', '평균임금이 통상임금보다 적으면 통상임금을 기초일액으로 합니다(§45②). 상여·연차수당 등 임금총액에 들어가는 항목을 빠뜨리면 1일액이 낮아집니다.');

    // --- 조기재취업수당
    if (ea.eligible) {
      w('ok', '조기재취업수당 대상입니다 — 실업 신고일부터 14일이 지난 뒤 재취업(2024.1.1. 이후 수급자격 신청자)했고, 재취업일 전날 기준 잔여 '
        + ea.remaining + '일(소정 ' + tv.days + '일의 ' + fmtPct(ea.ratio * 100, 1) + ')이 1/2(' + ea.minRemain
        + '일) 이상입니다. 조기재취업수당은 잔여 ' + ea.remaining + '일 × ' + won(d.benefit) + ' × 1/2 = '
        + fmtManWon(ea.amount) + '이고, 계속 수급하면 남은 구직급여는 ' + fmtManWon(ea.remainBenefit) + '입니다.');
    } else {
      w('warn', '조기재취업수당 대상이 아닙니다 — ' + ea.reasons.join(' · ') + '.');
      if (!ea.halfOk) {
        w('warn', '잔여 소정급여일수가 1/2 이상이어야 합니다. 소정 ' + tv.days + '일이면 ' + ea.minRemain
          + '일 이상이 남아야 하고, 재취업 전 ' + ea.maxUsed + '일까지만 받을 수 있습니다(지금 입력 ' + ea.used
          + '일 → 잔여 ' + ea.remaining + '일).');
      }
      if (!ea.afterOk) {
        w('warn', '조기재취업수당은 실업 신고일(수급자격 인정 신청일)부터 14일이 지난 뒤 재취업해야 받을 수 있습니다(2024.1.1. 이후 수급자격 신청자, 시행령 §84①). 7일이 아닙니다.');
      }
    }
    if (ea.usedClamped) w('warn', '이미 받은 일수가 소정급여일수보다 많아 소정급여일수로 맞췄습니다.');
    if (ea.wage >= C.EARLY_WAGE_CAP) {
      w('warn', '새 직장 월 급여 ' + won(ea.wage) + '이 조기재취업수당 지급 제외 기준 574만 원 이상입니다(고시 제2024-60호).');
    } else if (ea.wage > 0) {
      w('info', '새 직장 월 급여 ' + won(ea.wage) + '은 지급 제외 기준(574만 원) 미만입니다. 2026.9.1. 제도개편 방안은 이 기준을 월 300만 원으로 낮추는 안을 발표했지만 하위법령 개정 전이라 아직 그대로입니다.');
    }
    w('info', '조기재취업수당은 재취업일부터 12개월 이상 계속 고용(사업 영위)한 뒤 청구서를 내야 받습니다(시행령 §86②). 12개월 안에 퇴사·폐업하면 받지 못합니다. 이직일 당시 65세 이상(자격 유지자)은 6개월 이상 고용·사업으로 인정되면 지급하고 바로 청구할 수 있습니다.');
    w('info', '지급 제외 사유 — 최후 이직 사업주·관련 사업주 재고용, 실업 신고일 이전 채용 약속, 공무원 채용(별정직·임기제 제외), 월 임금 574만 원 이상(고시 제2024-60호, 2025.1.1.~2027.12.31.), 2년 내 조기재취업수당 수령, 자영업자·예술인·노무제공자로 수급자격을 인정받은 경우. 자영업·프리랜서는 수급 중 해당 사업의 준비활동으로 실업인정을 1회 이상 받은 뒤 시작해야 합니다.');

    // --- 제도 변경 안내
    w('info', '2026.9.1. 고용보험 제도개편 방안(구직급여 주 7일 → 주 6일 지급, 상한액 하한의 103% 연동, 조기재취업수당 지급 제외 기준 월 574만 → 300만 원)은 법률·시행령 개정 전인 발표안이라 계산에 반영하지 않았습니다. 주 6일 지급으로 바뀌어도 총 지급액과 지급일수(120~270일)는 그대로입니다.');
    w('info', '2028.1.1. 시행 고용보험법 개정(법률 제21473호)부터는 구직급여 산정 기초가 이직 전 3개월 평균임금에서 이직 전 1년간 보수로 바뀝니다. 2028.1.1. 전에 이직한 사람은 종전 규정을 따릅니다.');

    return {
      input: {
        salary3m: d.salary, leaveDate: fmtYmd(d.leave), hours: d.hours, age: tv.age, insured: tv.insured,
        insuredDays: el.days, basePeriod: el.basePeriod, separation: el.sep, usedDays: ea.used,
        after14: String(o.after14) !== 'no', keep12: String(o.keep12) !== 'no',
        excluded: String(o.excluded) === 'yes', newWage: ea.wage
      },
      daily: d,
      total: tv,
      eligibility: el,
      early: ea,
      warnings: warnings,
      headline: {
        status: el.status,
        statusLabel: el.summary,
        dailyBenefit: d.benefit,
        band: d.band,
        bandLabel: d.bandLabel,
        days: tv.days,
        total: tv.total,
        endText: tv.endText,
        earlyEligible: ea.eligible,
        earlyAmount: ea.amount
      }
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
  function fmtRatio(r) {
    if (!isFinite(r)) return '-';
    if (r >= 2) {
      var v = Math.round(r * 10) / 10;
      return v.toFixed(1).replace(/\.0$/, '') + '배';
    }
    return (Math.round(r * 100) / 100).toFixed(2) + '배';
  }

  return {
    LIMITS: C,
    DAYS_TABLE: DAYS_TABLE,
    AGE_LABEL: AGE_LABEL,
    INSURED_LABEL: INSURED_LABEL,
    SEP_LABEL: SEP_LABEL,
    BASE_LABEL: BASE_LABEL,
    rulesFor: rulesFor,
    avgPeriod: avgPeriod,
    minBenefitFor: minBenefitFor,
    dailyBenefit: dailyBenefit,
    severanceDays: severanceDays,
    totalView: totalView,
    eligibilityView: eligibilityView,
    earlyView: earlyView,
    validate: validate,
    analyze: analyze,
    fmtManWon: fmtManWon,
    fmtPct: fmtPct,
    fmtRatio: fmtRatio,
    won: won,
    group: group,
    fmtYmd: fmtYmd,
    fmtDate: fmtDate,
    parseYmd: parseYmd,
    addMonths: addMonths,
    daysBetween: daysBetween,
    daysInMonth: daysInMonth,
    toWon: function (v) { return Math.round(num(v)); }
  };
});
