/* 육아휴직 건강보험료 · 복직 정산 · 분할납부 계산 엔진
 * 근거 (2026-12-19 기준)
 *  - 국민건강보험공단 「보험료 경감/면제(직장가입자)」 휴직자 경감 연혁
 *      무보수 휴직: 휴직전월 보험료의 50% 경감 / 유보수 휴직: 차액의 50% 경감
 *      육아휴직: 2011.12.1.~ 60% → 2015.4.1.~ 상한 250만 원 → **2019.1.1.~ 차액 전액**
 *  - 「보험료 경감고시」(보건복지부고시 제2025-221호, 2026.1.1. 시행)
 *      §8 단서: 육아휴직자는 휴직 전월 정산 전 보수월액 기준 보험료와
 *        법 §69⑥ 하한 금액을 적용한 보험료와의 차액만큼 경감
 *      §2① 단서: 경감액은 보험료의 50% 한도를 넘을 수 있음(육아휴직)
 *      §2②: 경감 적용 후 보험료가 2,000원 미만이면 2,000원
 *      §10: 소득월액보험료는 휴직자 경감 없음
 *  - 「국민건강보험법 시행규칙」 §50 (보건복지부령 제1202호, 2026.9.28. 시행)
 *      ① 사유 발생일부터 14일 이내 유예 신청 ④ 유예 기간 ⑤ 유예기간 중 보험료율 적용
 *      ⑥ 복직 후 보수가 지급되는 최초의 달 보수에서 공제, 유예분이 월 보험료의 3배 이상이고
 *        원하는 경우 분할납부 신청 ⑦ **12회** 범위, 1회 금액은 월 보험료 이상(2026.9.28. 10→12회)
 *  - 「월별 건강보험료액의 상한과 하한에 관한 고시」(보건복지부고시 제2025-222호, 2026.1.1. 시행)
 *      보수월액보험료 하한 20,160원(본인 10,080원) · 상한 9,183,480원(본인 4,591,740원)
 *  - 보건복지부 「2026년 제5차 장기요양위원회」(2026.10.30.)
 *      2027년 소득 대비 0.9994%, 건강보험료 대비 13.90% (2026년 0.9448%·13.14%)
 *  - 건강보험정책심의위원회(2026.9.8.): 2027년 건강보험료율 7.19% 동결
 *  - 국민연금법 §91(납부예외, 가입기간 불산입)·§92(추납, 10년 미만), 시행규칙 §41(다음 달 15일까지)
 *      보험료율 2026년 9.5%, 2027년 10% (법률 제20903호 부칙 §4, 매년 0.5%p 인상)
 *  - 고용노동부 상담: 고용보험은 보수 없는 달 미부과, 산재보험은 사업주 전액 부담
 * 2026-12-19 작성. 계산은 참고용이며 실제 고지액은 공단 산정·절사·사업장 신고에 따라 달라진다.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    var api = factory();
    root.PLH = api;         // 브라우저 전역(UMD). index.html은 PLH를 쓴다.
    root.PARENTAL = api;    // 별칭 — 이름이 바뀌어도 하나는 남게.
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var C = {
    RATE: 0.0719,               // 2026·2027년 건강보험료율 7.19% (2027년 동결 확정)
    RATE_2027: 0.0719,
    // 장기요양보험료 = 건강보험료 × 이 비율
    LTC_RATIO_2026: 0.1314,     // 2026년 13.14%
    LTC_RATIO_2027: 0.1390,     // 2027년 13.90% (2026.10.30 장기요양위원회 의결)
    // 소득 대비 장기요양보험료율(참고 표기용)
    LTC_RATE_2026: 0.009448,
    LTC_RATE_2027: 0.009994,
    LOWER: 20160,               // 보수월액보험료 하한(노사 합산)
    LOWER_HALF: 10080,          // 본인 몫
    UPPER: 9183480,             // 보수월액보험료 상한(노사 합산)
    UPPER_HALF: 4591740,        // 본인 몫
    EMPLOYEE_SHARE: 0.5,        // 근로자·사업주 50%씩
    MIN_AFTER: 2000,            // 경감 후 보험료 2,000원 미만이면 2,000원 (경감고시 §2②)
    RELIEF_CAP: 0.5,            // 일반 휴직 경감률 50%
    MYTH_KEEP: 0.40,            // '60% 경감' 오해 → 보험료의 40%가 남는다
    MIN_MONTHS: 1,              // 휴직 1개월 이상이어야 경감·유예 대상 (시행규칙 §46 제5호)
    SPLIT_MULT: 3,              // 유예분이 월 보험료의 3배 이상이면 분할납부 신청 가능
    SPLIT_MAX: 12,              // 분할 한도 12회 (2026.9.28. 개정)
    SPLIT_MAX_OLD: 10,          // 개정 전 10회
    NHIS_REPORT_DAYS: 14,       // 유예 신청: 사유 발생일부터 14일 이내
    NP_RATE_2026: 0.095,        // 국민연금 보험료율 9.5% (2026년)
    NP_RATE_2027: 0.10,         // 10% (2027년)
    NP_LOWER_PAY: 410000,       // 기준소득월액 하한 (2026.7~2027.6)
    NP_UPPER_PAY: 6590000,      // 기준소득월액 상한 (2026.7~2027.6)
    NP_BACK_MONTHS: 120,        // 추납 10년(120개월) 미만
    NP_DEADLINE_DAY: 15,        // 사유 발생 달의 다음 달 15일까지
    MAX_PAY: 300000000,         // 입력 상한 3억 원
    MAX_MONTHS: 60              // 입력 상한 60개월(5년)
  };

  function num(v) {
    if (v === null || v === undefined || v === '') return 0;
    var n = Number(String(v).replace(/[,\s원개월%]/g, ''));
    return isFinite(n) ? n : 0;
  }
  function rawNum(v) {
    if (v === null || v === undefined || v === '') return null;
    var n = Number(String(v).replace(/[,\s원개월%]/g, ''));
    return isFinite(n) ? n : NaN;
  }
  function clampMin0(n) { return Math.max(0, num(n)); }
  function round0(n) { return Math.round(n + (n >= 0 ? 1e-9 : -1e-9)); }
  function floor10(n) { return Math.floor((n + 1e-9) / 10) * 10; }

  // =====================================================================
  // ① 정상 월 보험료 — 보수월액 × 7.19%, 하한 20,160원 / 상한 9,183,480원
  // =====================================================================
  function normalPremium(pay) {
    var p = Math.min(clampMin0(pay), C.MAX_PAY);
    var prem = floor10(p * C.RATE);
    var low = false, high = false;
    if (prem < C.LOWER) { prem = C.LOWER; low = true; }
    if (prem > C.UPPER) { prem = C.UPPER; high = true; }
    return { pay: round0(p), premium: prem, half: round0(prem / 2), cappedLow: low, cappedHigh: high };
  }

  // =====================================================================
  // ② 휴직 중 월 보험료 — 휴직 종류별 경감
  //    육아휴직: 하한(20,160원)까지 내려 준다 = 차액 전액 경감
  //    무급휴직: 휴직 전월 보험료의 50% 경감
  //    유보수 휴직: (휴직 전월 보험료 − 휴직 중 보수 기준 보험료)의 50% 경감
  // =====================================================================
  function leaveMonthly(raw) {
    var o = raw || {};
    var nm = normalPremium(o.pay);
    var type = (o.type === 'unpaid' || o.type === 'partial') ? o.type : 'childcare';
    var after, during = null, paidDuring = null;
    if (type === 'childcare') {
      after = C.LOWER;
      if (after > nm.premium) after = nm.premium;
    } else if (type === 'unpaid') {
      after = Math.max(C.MIN_AFTER, nm.premium * (1 - C.RELIEF_CAP));
    } else {
      paidDuring = Math.min(clampMin0(o.paidDuring), C.MAX_PAY);
      var dm = normalPremium(paidDuring);
      during = dm.premium;
      var gap = Math.max(0, nm.premium - during);
      after = nm.premium - gap * C.RELIEF_CAP;
      if (after < C.MIN_AFTER) after = C.MIN_AFTER;
      if (after > nm.premium) after = nm.premium;
    }
    after = round0(after);
    var relief = round0(nm.premium - after);
    return {
      type: type,
      pay: nm.pay,
      normal: nm,
      paidDuring: paidDuring === null ? null : round0(paidDuring),
      duringPremium: during,
      afterPremium: after,
      afterHalf: round0(after / 2),
      relief: relief,
      reliefHalf: round0(relief / 2),
      reliefPct: nm.premium > 0 ? relief / nm.premium : 0
    };
  }

  // =====================================================================
  // ③ 장기요양보험료 — 건강보험료 × 13.14%(2026) / 13.90%(2027)
  //    원 단위 절사, 본인 몫은 절반(절사) → 20,160×13.14%=2,649 → 본인 1,324
  // =====================================================================
  function longTerm(healthPremium, year) {
    var y = String(year) === '2027' ? '2027' : '2026';
    var ratio = y === '2027' ? C.LTC_RATIO_2027 : C.LTC_RATIO_2026;
    var prem = Math.floor(healthPremium * ratio + 1e-9);
    return { year: y, ratio: ratio, premium: prem, half: Math.floor(prem / 2 + 1e-9) };
  }

  // =====================================================================
  // ④ 연도별 합계 (2026년 / 2027년 요율)
  // =====================================================================
  function yearView(raw, year) {
    var o = raw || {};
    var y = String(year) === '2027' ? '2027' : '2026';
    var months = Math.min(C.MAX_MONTHS, Math.round(clampMin0(o.months)));
    var lm = leaveMonthly(o);
    var lt = longTerm(lm.afterPremium, y);
    var healthTotal = round0(lm.afterHalf * months);
    var longTotal = round0(lt.half * months);
    return {
      year: y,
      ratio: lt.ratio,
      months: months,
      healthMonthly: lm.afterHalf,
      healthTotal: healthTotal,
      healthMonthlyPremium: lm.afterPremium,
      longMonthly: lt.half,
      longMonthlyPremium: lt.premium,
      longTotal: longTotal,
      total: round0(healthTotal + longTotal),
      monthlyTotal: round0(lm.afterHalf + lt.half)
    };
  }

  // =====================================================================
  // ⑤ '60% 경감'으로 오해하면 — 정상 보험료의 40%가 남는다
  //    215,700 × 40% = 86,280 → 본인 43,140 → 12개월 517,680 (실제의 4.3배)
  // =====================================================================
  function myth60(raw) {
    var o = raw || {};
    var months = Math.min(C.MAX_MONTHS, Math.round(clampMin0(o.months)));
    var nm = normalPremium(o.pay);
    var prem = floor10(nm.premium * C.MYTH_KEEP);
    var half = round0(prem / 2);
    var total = round0(half * months);
    var lm = leaveMonthly(o);
    var actual = round0(lm.afterHalf * months);
    return {
      premium: prem,
      half: half,
      total: total,
      actualHealthTotal: actual,
      diff: round0(total - actual),
      ratio: actual > 0 ? total / actual : 0
    };
  }

  // =====================================================================
  // ⑥ 복직 후 정산 — 납입고지 유예분과 분할납부
  //    유예분 = 경감 후 월 보험료(노사 합산) × 개월
  //    3배 요건: 유예분 ≥ 3 × 정상 월 보험료
  //    회차 = min(12, floor(유예분 ÷ 월 보험료))  (1회 금액 ≥ 월 보험료)
  // =====================================================================
  function deferView(raw) {
    var o = raw || {};
    var months = Math.min(C.MAX_MONTHS, Math.round(clampMin0(o.months)));
    var lm = leaveMonthly(o);
    var backPay = round0(lm.afterPremium * months);      // 노사 합산
    var backHalf = round0(lm.afterHalf * months);        // 본인 몫
    var ref = lm.normal.premium;
    var multiple = ref > 0 ? backPay / ref : 0;
    var eligible = backPay >= C.SPLIT_MULT * ref - 1e-9;
    var maxInst = eligible ? Math.min(C.SPLIT_MAX, Math.floor(backPay / ref + 1e-9)) : 0;
    var perInst = maxInst > 0 ? Math.ceil(backPay / maxInst / 10) * 10 : null;
    var thresholdPay = Math.floor(backPay / (C.SPLIT_MULT * C.RATE));
    return {
      backPay: backPay,
      backHalf: backHalf,
      refMonthly: ref,
      multiple: multiple,
      eligible: eligible,
      maxInst: maxInst,
      perInst: perInst,
      thresholdPay: thresholdPay,
      splitMax: C.SPLIT_MAX,
      splitMaxOld: C.SPLIT_MAX_OLD
    };
  }

  // =====================================================================
  // ⑦ 국민연금 — 유예가 아니라 납부예외. 추납은 신청일 기준소득월액 × 보험료율 × 개월
  // =====================================================================
  function npView(raw) {
    var o = raw || {};
    var months = Math.min(C.MAX_MONTHS, Math.round(clampMin0(o.months)));
    var pay = Math.min(clampMin0(o.pay), C.MAX_PAY);
    var bp = Math.min(C.NP_UPPER_PAY, Math.max(C.NP_LOWER_PAY, pay));
    var m26 = round0(bp * C.NP_RATE_2026);
    var m27 = round0(bp * C.NP_RATE_2027);
    return {
      pay: round0(pay),
      basePay: round0(bp),
      clampedLow: pay < C.NP_LOWER_PAY,
      clampedHigh: pay > C.NP_UPPER_PAY,
      rate2026: C.NP_RATE_2026,
      rate2027: C.NP_RATE_2027,
      monthly2026: m26,
      total2026: round0(m26 * months),
      monthly2027: m27,
      total2027: round0(m27 * months),
      backMaxMonths: C.NP_BACK_MONTHS
    };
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
    if (o.pay === null || o.pay === undefined || String(o.pay).trim() === '') {
      errs.push('휴직 전 월 보수월액을 넣어 주세요.');
    }
    check('휴직 전 월 보수월액', o.pay, C.MAX_PAY, '3억 원');
    if (o.months === null || o.months === undefined || String(o.months).trim() === '') {
      errs.push('휴직 기간(개월)을 넣어 주세요.');
    }
    check('휴직 기간', o.months, C.MAX_MONTHS, '60개월');
    check('휴직 중 월 보수', o.paidDuring, C.MAX_PAY, '3억 원');
    return errs;
  }

  // =====================================================================
  // 통합 분석 + 확인할 점
  // =====================================================================
  function analyze(raw) {
    var o = raw || {};
    var months = Math.min(C.MAX_MONTHS, Math.round(clampMin0(o.months)));
    var type = (o.type === 'unpaid' || o.type === 'partial') ? o.type : 'childcare';
    var deferOn = String(o.defer) !== 'no';
    var yearSel = String(o.year) === '2027' ? '2027' : '2026';

    var lm = leaveMonthly(o);
    var y2026 = yearView(o, '2026');
    var y2027 = yearView(o, '2027');
    var sel = yearSel === '2027' ? y2027 : y2026;
    var myth = myth60(o);
    var dfr = deferView(o);
    var np = npView(o);

    var warnings = [];
    function w(level, text) { warnings.push({ level: level, text: text }); }

    if (months < C.MIN_MONTHS) {
      w('warn', '휴직 기간이 1개월 미만이면 보험료 경감과 납입고지 유예 대상이 아닙니다(시행규칙 §46 제5호).');
    }
    if (lm.normal.cappedHigh) {
      w('info', '보수월액이 상한(월 9,183,480원 · 보수월액 약 1억 2,773만 원)을 넘어 보수월액보험료 상한을 적용했습니다.');
    }
    if (lm.normal.cappedLow) {
      w('info', '보수월액이 낮아 보수월액보험료 하한 20,160원(본인 10,080원)이 적용됩니다.');
    }

    if (type === 'childcare') {
      w('ok', '육아휴직 경감은 2019년 1월 1일부터 "휴직 전월 보험료 − 하한 기준 보험료"의 차액 전액입니다. '
        + '60% 경감은 2018년까지의 제도라 지금 계산에 쓰면 ' + fmtManWon(myth.total) + '원이 되어 '
        + '실제(' + fmtManWon(y2026.healthTotal) + '원)의 ' + fmtRatio(myth.ratio) + '배가 됩니다.');
    } else if (type === 'unpaid') {
      w('info', '무급휴직은 휴직 전월 보험료의 50%만 경감합니다(육아휴직의 차액 전액 경감과 다릅니다). '
        + '이 조건이면 ' + months + '개월 휴직 시 본인 부담은 ' + fmtManWon(y2026.healthTotal) + '원입니다.');
    } else {
      w('info', '유보수 휴직은 휴직 전월 보험료와 휴직 중 보수 기준 보험료의 차액을 50% 경감합니다.');
    }

    if (deferOn) {
      if (months >= C.MIN_MONTHS) {
        if (dfr.eligible) {
          w('ok', '유예분 ' + won(dfr.backPay) + '은 월 보험료 ' + won(dfr.refMonthly) + '의 ' + fmtRatio(dfr.multiple)
            + '배로 3배 이상입니다. 회사가 유예 해지 신청 때 분할납부를 함께 신청하면 최대 ' + dfr.maxInst
            + '회까지 나눌 수 있습니다(1회 ' + won(dfr.perInst) + ').');
        } else {
          w('warn', '유예분 ' + won(dfr.backPay) + '은 월 보험료 ' + won(dfr.refMonthly) + '의 ' + fmtRatio(dfr.multiple)
            + '배라 분할납부 요건(3배 이상)에 못 미칩니다. 복직 후 보수가 지급되는 첫 달 급여에서 한 번에 공제됩니다(시행규칙 §50⑥).');
        }
        w('info', '유예분이 월 보험료의 3배를 넘는 보수월액은 ' + won(dfr.thresholdPay) + ' 이하입니다(휴직 '
          + months + '개월 기준). 이보다 높으면 유예분이 3배에 못 미쳐 분할납부 대상이 아닙니다.');
        w('info', '분할 한도는 2026년 9월 28일 시행규칙 개정으로 10회에서 12회로 늘었습니다(보건복지부령 제1202호). '
          + '1회 분할금액은 월 보험료 이상이어야 해서 12회를 다 채우지 못하는 경우가 많습니다.');
        w('info', '납입고지 유예는 회사가 휴직 사유가 발생한 날부터 14일 이내에 신청해야 합니다(시행규칙 §50①).');
      }
    } else {
      w('info', '유예를 신청하지 않으면 휴직 중 매달 본인 부담 ' + fmtManWon(sel.monthlyTotal)
        + '원(건강보험료 + 장기요양보험료)을 내고, 복직 뒤 한꺼번에 정산할 금액은 없습니다.');
    }

    w('info', '장기요양보험료는 건강보험료에 2026년 13.14%(소득 대비 0.9448%), 2027년 13.90%(0.9994%)를 곱해 정합니다. '
      + '2026년 기준 ' + months + '개월이면 ' + fmtManWon(y2026.longTotal) + '원, 2027년 기준이면 '
      + fmtManWon(y2027.longTotal) + '원입니다.');
    w('info', '2027년 건강보험료율은 7.19%로 동결 확정(2026.9.8. 건정심)됐고, 2027년 장기요양보험료율 13.90%는 '
      + '2026.10.30. 장기요양위원회 의결값입니다. 2027년 보수월액보험료 하한 고시는 연말 개정 전이라 2026년 하한 '
      + '20,160원을 그대로 적용했습니다.');
    w('info', '국민연금은 유예가 아니라 납부예외입니다. 납부예외 기간은 가입기간에 산입되지 않습니다(국민연금법 §91②). '
      + '추납은 10년(120개월) 미만 범위에서 신청일 기준소득월액 × 보험료율 × 개월로 냅니다(§92).');
    if (np.clampedLow) w('info', '국민연금 기준소득월액 하한 41만 원을 적용했습니다.');
    if (np.clampedHigh) w('info', '국민연금 기준소득월액 상한 659만 원(2026.7~2027.6)을 적용했습니다.');

    return {
      input: {
        pay: lm.pay, months: months, type: type,
        paidDuring: lm.paidDuring, deferOn: deferOn, year: yearSel
      },
      monthly: lm,
      y2026: y2026,
      y2027: y2027,
      selected: sel,
      myth: myth,
      defer: dfr,
      np: np,
      warnings: warnings,
      // 요약 문장(화면용)
      headline: {
        deferOn: deferOn,
        year: yearSel,
        amount: deferOn ? sel.total : sel.monthlyTotal,
        label: deferOn
          ? '복직 첫 급여에서 빠지는 금액 (' + yearSel + '년 요율 · 유예 신청)'
          : '휴직 중 매달 내는 본인 부담 (' + yearSel + '년 요율)'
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
  // 배수 표기: 4.2804 → '4.3배', 3.0 → '3배', 1.1216 → '1.12배'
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
    normalPremium: normalPremium,
    leaveMonthly: leaveMonthly,
    longTerm: longTerm,
    yearView: yearView,
    myth60: myth60,
    deferView: deferView,
    npView: npView,
    validate: validate,
    analyze: analyze,
    fmtManWon: fmtManWon,
    fmtPct: fmtPct,
    fmtRatio: fmtRatio,
    won: won,
    group: group,
    toWon: function (v) { return Math.round(num(v)); },
    pct: function (v) { return fmtPct(v); }
  };
});
