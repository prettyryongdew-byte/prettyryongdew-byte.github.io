/* 자동차세 연납·분납 할인 계산 엔진 (2026·2027년)
 * 근거(2026-12-25 기준, 1차 출처 확인)
 *  - 지방세법 [시행 2026.7.1.] [법률 제21308호, 2025.12.31. 일부개정]
 *    §127①1호: 승용자동차 세율 — 비영업용 1,000cc 이하 cc당 80원, 1,600cc 이하 140원, 1,600cc 초과 200원
 *    §127①2호: 비영업용 승용자동차(제1호) 중 차령 3년 이상 —
 *               각 기분세액 = A/2 − (A/2 × 5%) × (n − 2), A = 제1호 연세액, n = 차령(12년 초과는 12년)
 *    §127①3호: 그 밖의 승용자동차(전기·태양열·알코올 — 시행령 §123 2호) — 비영업용 연세액 100,000원
 *    §127③: 지방자치단체장은 조례로 표준세율의 50%까지 초과하여 정할 수 있음
 *    §128①: 1기분(1~6월) 6월 16~31일 납기, 2기분(7~12월) 12월 16~31일 납기
 *             단서: 분납 신청 — 제1기분의 1/2은 3월 16~31일, 제2기분의 1/2은 9월 16~30일
 *    §128③: 연납(한꺼번에 납부) — 아래 각 기간에 대통령령으로 정하는 이자율(시행령 §125⑥ 5%)을
 *             과세기간 경과분을 차감한 연세액에 곱해 공제(법정 상한 10%)
 *             1월 16~31일: 연세액 × (납부기한 다음 날~12월 31일 일수 ÷ 365(윤년 366)) × 이자율
 *             3월 16~31일: 같은 계산식(4월 1일~12월 31일)
 *             6월 16~30일: 제2기분 세액 × 이자율
 *             9월 16~30일: 제2기분 세액 × (납부기한 다음 날~12월 31일 일수 ÷ 184) × 이자율
 *    §128④: 연세액이 10만원 이하인 자동차세는 제1기분 부과 시 전액 부과·징수할 수 있고,
 *             이 경우 제2기분 세액 × 이자율을 공제한 금액을 연세액으로 함
 *    §129·§130: 소유권 이전등록·말소등록 시 소유기간에 따라 일할계산, 2천원 미만은 징수하지 않음
 *  - 지방세법 시행령 [시행 2026.12.3.] [대통령령 제36878호]
 *    §122②: 차령 계산 — 기산일(자동차관리법 시행령 §3, 최초 신규등록일)이 1~6월이면
 *            과세연도 − 기산일 연도 + 1 / 7~12월이면 1기분은 과세연도 − 기산일 연도, 2기분은 +1
 *    §123 2호: 그 밖의 승용자동차 = 승용자동차 중 전기·태양열·알코올을 이용하는 자동차
 *    §125②: 연납한 사람에게 다음 연도 1월 중 연세액 납부서를 송달할 수 있음
 *    §125③: "납부기한의 다음 날부터 12월 31일까지의 기간에 해당하는 세액"의 의미
 *    §125④: 연납 후 자동차 소재지가 바뀌어도 새 소재지에서 다시 부과하지 않음
 *    §125⑥: 법 §128③·④ 계산식의 이자율 = 100분의 5 (2024.12.31. 개정, 일몰 없음)
 *    §126: 일할계산 — 연세액 × 과세대상기간 일수 ÷ 연 총일수
 *          단서: 사용연수 3년 이상 비영업용 승용자동차는 해당 기분 세액 × 일수 ÷ 기분 총일수
 *  - 지방세법 §150 7호·§151①7호: 비영업용 승용자동차(§127①1호·3호) 자동차세액의 30%가 지방교육세
 *    (연납 공제 후 "납부하여야 할 자동차세액"의 30% → 자동차세가 줄면 지방교육세도 같이 줄어듦)
 *    §151②: 지방교육세율도 조례로 100분의 50 범위에서 가감 가능
 *  - 지방세기본법 §24: 기한이 토요일·일요일·공휴일이면 다음 날
 *  - 지방세기본법 §59 · 국고금 관리법 §47①: 10원 미만 끝수는 계산하지 않음
 *  - 지방세기본법 §60: 환급세액 결정·환급 / §60에 따른 환급가산금 별도
 *  - 2026년 1월 연납: 1월 31일(토) 연장·위택스 시스템 작업으로 2월 4일까지 (행안부 2026.1.29. 보도자료)
 *  - 2027년 1월 연납: 1월 16일(토)~1월 31일(일), 31일이 일요일이라 2월 1일(월)까지 (지방세기본법 §24)
 *  - 2027년 연납 공제 이자율: 현행 시행령 §125⑥ 5% 유지 전제(2026.12.24. 기준 별도 확정 공고 없음)
 *  - 경차: 자동차세 감면 규정 없음(1,000cc 이하 80원 구간이 저율). 경형 취득세 75만 원 감면은
 *          지방세특례제한법 §67(자동차세 아님)
 *  - 전기차: 차령 경감(§127①2호)은 "제1호에 따른 비영업용 승용자동차"에만 적용 → 전기차(제3호)는 경감 없음
 * 2026-12-25 작성. 참고용 계산이며 실제 세액은 위택스·지자체 고지서가 기준이다.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    var api = factory();
    root.CT = api;          // 브라우저 전역(UMD). index.html은 CT를 쓴다.
    root.CARTAX = api;      // 별칭
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var C = {
    RATE_LOW: 80,            // §127①1 — 1,000cc 이하
    RATE_MID: 140,           // §127①1 — 1,600cc 이하
    RATE_HIGH: 200,          // §127①1 — 1,600cc 초과
    CC_LOW: 1000,
    CC_MID: 1600,
    EV_ANNUAL: 100000,       // §127①3 — 그 밖의 승용자동차(전기·태양열·알코올) 비영업용
    EDU_RATE: 30,            // §151①7 — 자동차세액의 30%
    DISCOUNT_RATE: 5,        // 시행령 §125⑥ — 연납 이자율 5%
    DISCOUNT_CAP: 10,        // §128③ — 법정 상한 10%
    SMALL_LIMIT: 100000,     // §128④ — 연세액 10만원 이하
    AGE_START: 3,            // §127①2 — 차령 3년부터
    AGE_MAX: 12,             // §127①2 — 12년 초과는 12년(최대 50%)
    AGE_STEP: 5,             // §127①2 — 1년마다 5%
    MIN_YEAR: 1980,
    MAX_CC: 10000,
    MAX_YEAR: 2027
  };

  var TYPE_LABEL = {
    gas: '비영업용 승용차 (가솔린·디젤·하이브리드)',
    compact: '경차 (1,000cc 이하)',
    ev: '전기차·그 밖의 승용차 (연 10만 원 정액)'
  };
  var TYPE_SHORT = { gas: '비영업용 승용차', compact: '경차', ev: '전기차' };

  // 연납·정기분 신청·납부 기간(지방세법 §128, 시행령 §125③, 지방세기본법 §24)
  var WINDOWS = {
    2026: {
      jan: '1월 16일~31일', janNote: '2026년은 1월 31일이 토요일이던 데다 위택스 작업으로 2월 4일까지 연장(행안부 2026.1.29.)',
      mar: '3월 16일~31일', jun: '6월 16일~30일', sep: '9월 16일~30일',
      reg1: '6월 16일~30일', reg2: '12월 16일~31일',
      janDeadline: '2026-02-04'
    },
    2027: {
      jan: '1월 16일(토)~31일(일)', janNote: '1월 31일이 일요일이라 지방세기본법 §24에 따라 2월 1일(월)까지',
      mar: '3월 16일(화)~31일(수)', jun: '6월 16일(수)~30일(수)', sep: '9월 16일(목)~30일(목)',
      reg1: '6월 16일(수)~30일(수)', reg2: '12월 16일(목)~31일(금)',
      janDeadline: '2027-02-01'
    }
  };

  // ---------- 숫자·날짜 유틸 ----------
  function num(v) {
    if (v === null || v === undefined || v === '') return 0;
    var n = Number(String(v).replace(/[,\s원cc년일%]/g, ''));
    return isFinite(n) ? n : 0;
  }
  function rawNum(v) {
    if (v === null || v === undefined || v === '') return null;
    var s = String(v).replace(/[,\s원cc년일%]/g, '');
    if (s === '') return null;
    var n = Number(s);
    return isFinite(n) ? n : NaN;
  }
  function floor10(x) { return Math.floor(x / 10 + 1e-9) * 10; }
  // 원 미만 버림이 아니라 10원 미만 버림: amount = num / den (정수 나눗셈)
  function floor10Ratio(numr, den) {
    if (!isFinite(numr) || !isFinite(den) || den <= 0) return 0;
    return Math.floor(numr / (den * 10)) * 10;
  }
  function group(n) {
    n = Math.round(Number(n) || 0);
    var neg = n < 0;
    var s = String(Math.abs(n));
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
    var d = digits === undefined ? 2 : digits;
    var p = Math.pow(10, d);
    var s = (Math.round(num(v) * p) / p).toFixed(d);
    if (d > 0) s = s.replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
    return s + '%';
  }
  function fmtPct2(v) {
    var s = (Math.round(num(v) * 100) / 100).toFixed(2);
    return s + '%';
  }

  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function isLeap(y) { return (y % 4 === 0 && y % 100 !== 0) || (y % 400 === 0); }
  function daysInYear(y) { return isLeap(y) ? 366 : 365; }
  function daysInMonth(y, m) { return new Date(Date.UTC(y, m, 0)).getUTCDate(); }
  function toDays(ymd) { return Math.round(Date.UTC(ymd.y, ymd.m - 1, ymd.d) / 86400000); }
  function parseYmd(s) {
    if (s === null || s === undefined) return null;
    var m = /^(\d{4})[-.\/](\d{1,2})[-.\/](\d{1,2})$/.exec(String(s).trim());
    if (!m) return null;
    var y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
    if (mo < 1 || mo > 12 || d < 1 || d > daysInMonth(y, mo)) return null;
    return { y: y, m: mo, d: d };
  }
  function fmtYmd(ymd) { return ymd.y + '-' + pad2(ymd.m) + '-' + pad2(ymd.d); }
  function fmtDate(ymd) { return ymd.y + '년 ' + ymd.m + '월 ' + ymd.d + '일'; }
  function dayOfYear(ymd) { return toDays(ymd) - toDays({ y: ymd.y, m: 1, d: 1 }) + 1; }

  // ---------- 연도별 규칙 ----------
  function buildRules(year) {
    var feb = isLeap(year) ? 29 : 28;
    var diy = daysInYear(year);
    return {
      year: year,
      isLeap: isLeap(year),
      daysInYear: diy,
      janDays: diy - 31,                       // 2월 1일 ~ 12월 31일
      marDays: diy - (31 + feb + 31),          // 4월 1일 ~ 12월 31일
      half1Days: 31 + feb + 31 + 30 + 31 + 30, // 1월 1일 ~ 6월 30일
      half2Days: 184,                          // 7월 1일 ~ 12월 31일
      sepDays: 92,                             // 10월 1일 ~ 12월 31일
      windows: WINDOWS[year] || WINDOWS[2027]
    };
  }
  var RULES = { 2026: buildRules(2026), 2027: buildRules(2027) };
  function rulesFor(year) { return RULES[year === 2026 ? 2026 : 2027]; }

  // ---------- 세율·차령 경감 ----------
  function rateFor(cc) {
    if (cc <= C.CC_LOW) return C.RATE_LOW;
    if (cc <= C.CC_MID) return C.RATE_MID;
    return C.RATE_HIGH;
  }
  // 각 기분 세액 = A/2 − (A/2 × 5%) × (n − 2), n은 3 미만이면 경감 없음, 12 초과는 12
  function installmentOf(base, n) {
    var h = base / 2;
    if (n < C.AGE_START) return h;
    var m = Math.min(n, C.AGE_MAX) - 2;
    return Math.floor((h * (100 - C.AGE_STEP * m) + 50) / 100);
  }
  function agesFor(year, regYear, half, type) {
    if (type === 'ev') return { n1: 0, n2: 0 };
    if (half === 'h2') return { n1: Math.max(1, year - regYear), n2: Math.max(1, year - regYear + 1) };
    var n = Math.max(1, year - regYear + 1);
    return { n1: n, n2: n };
  }
  function ageTextOf(n) {
    if (n < C.AGE_START) return '경감 없음';
    var m = Math.min(n, C.AGE_MAX) - 2;
    return (C.AGE_STEP * m) + '% 경감';
  }

  // ---------- 검증 ----------
  function validate(raw) {
    var o = raw || {};
    var errs = [];
    var year = Number(o.year);
    if (year !== 2026 && year !== 2027) errs.push('납부 기준연도는 2026년 또는 2027년 중에 골라 주세요.');
    var type = o.carType;
    if (type !== 'gas' && type !== 'compact' && type !== 'ev') errs.push('차종을 골라 주세요.');
    if (type !== 'ev') {
      var cc = rawNum(o.cc);
      if (cc === null) errs.push('배기량(cc)을 넣어 주세요.');
      else if (isNaN(cc)) errs.push('배기량은 숫자로 넣어 주세요.');
      else if (cc < 1 || cc > C.MAX_CC) errs.push('배기량은 1~10,000cc 사이로 넣어 주세요.');
      else if (type === 'compact' && cc > C.CC_LOW) errs.push('경차는 배기량 1,000cc 이하만 해당합니다. 1,000cc를 넘으면 차종을 "비영업용 승용차"로 골라 주세요.');
    }
    var ry = rawNum(o.regYear);
    if (ry === null) errs.push('최초 등록연도를 넣어 주세요.');
    else if (isNaN(ry)) errs.push('최초 등록연도는 숫자로 넣어 주세요.');
    else if (ry < C.MIN_YEAR || ry > (year === 2026 || year === 2027 ? year : C.MAX_YEAR)) errs.push('최초 등록연도는 1980년~' + (year === 2026 || year === 2027 ? year : C.MAX_YEAR) + '년 사이로 넣어 주세요.');
    if (o.regHalf !== 'h1' && o.regHalf !== 'h2') errs.push('최초 등록 시기를 골라 주세요.');
    if (o.disposeDate !== undefined && o.disposeDate !== null && String(o.disposeDate).trim() !== '') {
      var d = parseYmd(o.disposeDate);
      if (!d) errs.push('매도·폐차일은 날짜(YYYY-MM-DD)로 넣어 주세요.');
      else if (d.y !== (year === 2026 || year === 2027 ? year : 2027)) errs.push('매도·폐차일은 납부 기준연도(' + (year === 2026 || year === 2027 ? year : 2027) + '년) 안의 날짜로 넣어 주세요.');
    }
    return errs;
  }

  // ---------- 분석 ----------
  function analyze(raw) {
    var o = raw || {};
    var year = Number(o.year) === 2026 ? 2026 : 2027;
    var type = (o.carType === 'compact' || o.carType === 'ev') ? o.carType : 'gas';
    var ccRaw = rawNum(o.cc);
    var cc = (ccRaw === null || isNaN(ccRaw)) ? 0 : Math.max(0, Math.min(C.MAX_CC, Math.round(ccRaw)));
    if (type === 'ev') cc = 0;
    var rate = type === 'ev' ? 0 : rateFor(cc);
    var base = type === 'ev' ? C.EV_ANNUAL : cc * rate;

    var ryRaw = rawNum(o.regYear);
    var regYear = (ryRaw === null || isNaN(ryRaw)) ? year : Math.round(ryRaw);
    var half = o.regHalf === 'h2' ? 'h2' : 'h1';
    var R = rulesFor(year);

    var ages = agesFor(year, regYear, half, type);
    var n1 = ages.n1, n2 = ages.n2;
    var inst1, inst2;
    if (type === 'ev') {
      inst1 = C.EV_ANNUAL / 2;
      inst2 = C.EV_ANNUAL - inst1;
    } else {
      inst1 = installmentOf(base, n1);
      inst2 = installmentOf(base, n2);
    }
    var annualTax = inst1 + inst2;
    var education = floor10Ratio(annualTax * C.EDU_RATE, 100);
    var regularSplit = annualTax + education;
    var isSmall = annualTax <= C.SMALL_LIMIT;

    // 공제액 — 자동차세 본세에서 10원 미만 버림
    var dedJan = floor10Ratio(annualTax * R.janDays * C.DISCOUNT_RATE, R.daysInYear * 100);
    var dedMar = floor10Ratio(annualTax * R.marDays * C.DISCOUNT_RATE, R.daysInYear * 100);
    var dedJun = floor10Ratio(inst2 * C.DISCOUNT_RATE, 100);
    var dedSep = floor10Ratio(inst2 * R.sepDays * C.DISCOUNT_RATE, R.half2Days * 100);

    // 정기분 기준(10만원 이하는 6월 일괄 고지 — §128④ 제2기분 세액×5% 자동 공제)
    var regularDed = isSmall ? dedJun : 0;
    var regularAuto = annualTax - regularDed;
    var regularEdu = floor10Ratio(regularAuto * C.EDU_RATE, 100);
    var regularTotal = regularAuto + regularEdu;   // 실제로 연납하지 않을 때 내는 금액
    var baseline = regularTotal;

    function makeOpt(key, name, when, formula, ded, avail) {
      if (!avail) {
        return { key: key, name: name, when: when, formula: formula, available: false,
                 deduction: 0, autoPay: 0, edu: 0, total: 0, saving: 0, savingPct: 0 };
      }
      var autoPay = annualTax - ded;
      var edu = floor10Ratio(autoPay * C.EDU_RATE, 100);
      var total = autoPay + edu;
      var saving = baseline - total;
      return {
        key: key, name: name, when: when, formula: formula, available: true,
        deduction: ded, autoPay: autoPay, edu: edu, total: total,
        saving: saving,
        savingPct: baseline > 0 ? (saving / baseline) * 100 : 0,
        dedPct: annualTax > 0 ? (ded / annualTax) * 100 : 0
      };
    }

    var W = R.windows;
    var opts = {
      jan: makeOpt('jan', '1월 연납', W.jan, '연세액 × ' + R.janDays + '/' + R.daysInYear + ' × 5%', dedJan, true),
      mar: makeOpt('mar', '3월 연납', W.mar, '연세액 × ' + R.marDays + '/' + R.daysInYear + ' × 5%', dedMar, true),
      jun: makeOpt('jun', '6월 연납', W.jun, '제2기분 세액 × 5%', dedJun, !isSmall),
      sep: makeOpt('sep', '9월 연납', W.sep, '제2기분 세액 × ' + R.sepDays + '/' + R.half2Days + ' × 5%', dedSep, !isSmall),
      regular: isSmall
        ? makeOpt('regular', '정기분 (6월 일괄 고지)', W.reg1, '제2기분 세액 × 5% 자동 공제 (제128조④)', dedJun, true)
        : makeOpt('regular', '정기분 (6월 + 12월)', W.reg1 + ' · ' + W.reg2, '공제 없음', 0, true)
    };
    if (opts.regular.available) opts.regular.saving = 0;
    opts.regular.savingPct = 0;
    // 연세액 대비 공제율(연납 이론값 — 10원 절사 전)
    opts.jan.ratePct = (R.janDays * C.DISCOUNT_RATE) / R.daysInYear;
    opts.mar.ratePct = (R.marDays * C.DISCOUNT_RATE) / R.daysInYear;
    opts.jun.ratePct = annualTax > 0 ? (inst2 * C.DISCOUNT_RATE) / annualTax : 0;
    opts.sep.ratePct = annualTax > 0 ? (inst2 * R.sepDays * C.DISCOUNT_RATE) / (R.half2Days * annualTax) : 0;
    opts.regular.ratePct = (isSmall && annualTax > 0) ? (inst2 * C.DISCOUNT_RATE) / annualTax : 0;

    // 1월이 가장 유리(작은 차량도 1월 연납 > 3월 > 6월 일괄)
    opts.jan.isBest = opts.jan.available && opts.jan.saving >= opts.mar.saving && opts.jan.saving >= opts.regular.saving;

    var a = {
      year: year, type: type, typeLabel: TYPE_LABEL[type], typeShort: TYPE_SHORT[type],
      cc: cc, rate: rate, base: base,
      regYear: regYear, regHalf: half, n1: n1, n2: n2,
      installment1: inst1, installment2: inst2,
      annualTax: annualTax, education: education, regularSplit: regularSplit,
      isSmall: isSmall,
      rules: R, windows: W,
      options: opts,
      best: opts.jan,
      ageLabel: half === 'h2' ? (n1 + '년 / ' + n2 + '년') : (String(n1) + '년'),
      ageNote: type === 'ev' ? '전기차 — 차령 경감 없음' : (half === 'h2'
        ? '1기분 차령 ' + n1 + '년(' + ageTextOf(n1) + ') · 2기분 차령 ' + n2 + '년(' + ageTextOf(n2) + ')'
        : '차령 ' + n1 + '년 — ' + ageTextOf(n1)),
      deductionCap: floor10Ratio(annualTax * C.DISCOUNT_CAP, 100)
    };
    a.refund = refundOf(a, o.disposeDate || fmtYmd({ y: year, m: 7, d: 1 }));
    a.warnings = buildWarnings(a);
    return a;
  }

  // ---------- 중도 매도·폐차 일할 환급 (1월 연납 차량 기준) ----------
  function refundOf(a, disposeDate) {
    if (!a) return null;
    var d = parseYmd(disposeDate);
    if (!d || d.y !== a.year) return { valid: false };
    var doy = dayOfYear(d);
    var ownedDays = doy - 1;   // 소유권 이전일·말소일 당일은 새 소유자(말소 후) 기준 → 전날까지 보유
    var R = a.rules;
    var branch1 = ownedDays <= R.half1Days;
    var useClause;
    var due;
    if (a.type === 'ev') {
      useClause = false;
      due = floor10Ratio(a.annualTax * ownedDays, R.daysInYear);
    } else if (branch1) {
      useClause = a.n1 >= C.AGE_START;
      due = useClause
        ? floor10Ratio(a.installment1 * ownedDays, R.half1Days)
        : floor10Ratio(a.annualTax * ownedDays, R.daysInYear);
    } else {
      useClause = a.n2 >= C.AGE_START;
      due = useClause
        ? (a.installment1 + floor10Ratio(a.installment2 * (ownedDays - R.half1Days), R.half2Days))
        : floor10Ratio(a.annualTax * ownedDays, R.daysInYear);
    }
    var paidAuto = a.options.jan.autoPay;
    var refundAuto = Math.max(0, paidAuto - due);
    refundAuto = floor10(refundAuto);
    var refundEdu = floor10Ratio(refundAuto * C.EDU_RATE, 100);
    var useDays = useClause ? (branch1 ? R.half1Days : R.half2Days) : R.daysInYear;
    return {
      valid: true,
      date: d, dateText: fmtDate(d), doy: doy,
      ownedDays: ownedDays, daysInYear: R.daysInYear,
      useClause: useClause, basisDays: useDays,
      basis: useClause
        ? ('해당 기분 세액 × ' + ownedDays + '일 ÷ ' + useDays + '일 (시행령 §126 단서)')
        : ('연세액 × ' + ownedDays + '일 ÷ ' + R.daysInYear + '일 (시행령 §126 본문)'),
      due: due, paidAuto: paidAuto,
      refundAuto: refundAuto, refundEdu: refundEdu, refundTotal: refundAuto + refundEdu,
      shortfall: due > paidAuto, shortfallAmt: Math.max(0, due - paidAuto)
    };
  }

  // ---------- 확인할 점 ----------
  function buildWarnings(a) {
    var w = [];
    var jan = a.options.jan;
    // 공제율 (2027년 확정 공고 없음)
    if (a.year === 2027) {
      w.push({ level: 'info', text: '2027년 연납 공제 이자율은 현행 지방세법 시행령 §125⑥의 5%(일몰 없음)를 그대로 적용했습니다. 2026-12-24 기준 행정안전부가 2027년 1월분 공제율을 따로 확정한 공고는 확인되지 않았으니, 신청 직전 위택스·지자체 공지와 납부 화면의 공제 금액을 확인하세요.' });
    } else {
      w.push({ level: 'info', text: '2026년 연납 공제 이자율은 5%였고, ' + a.windows.janNote + '.' });
    }
    w.push({ level: 'info', text: '“5% 할인”이 아니라 연세액의 약 ' + fmtPct2(jan.ratePct) + '입니다. 5%는 1월분을 뺀 2월 1일~12월 31일(' + a.rules.janDays + '일)분에만 붙습니다(시행령 §125③·⑥).' });
    w.push({ level: 'info', text: '연납은 자동이체가 되지 않습니다. ' + a.windows.jan + ' 기간에 위택스·스마트위택스·시군구청에서 직접 신고·납부해야 하며, 신청만 하고 기한 안에 내지 않으면 효력이 사라져 6월·12월 정기분으로 돌아갑니다.' });
    if (a.isSmall) {
      w.push({ level: 'warn', text: '연세액 ' + won(a.annualTax) + '이 10만 원 이하라 6월 제1기분 부과 때 전액 일괄 고지됩니다(§128④ — 제2기분 세액의 5% 자동 공제). 이 차는 1월·3월 연납만 신청할 수 있고 6월·9월 연납은 대상이 아닙니다.' });
    }
    if (a.type === 'ev') {
      w.push({ level: 'info', text: '전기차는 “그 밖의 승용자동차”로 연 10만 원 정액입니다(§127①3). 차령 경감(§127①2)은 제1호 승용자동차에만 적용되어 전기차는 몇 년을 타도 그대로입니다.' });
    }
    if (a.type === 'compact') {
      w.push({ level: 'info', text: '경차 자동차세 감면은 따로 없습니다. 1,000cc 이하 구간(cc당 80원)이 저율이고, 경형 취득세 75만 원 감면(지방세특례제한법 §67)만 별도로 있습니다.' });
    }
    if (a.type !== 'ev' && (a.n1 >= C.AGE_START || a.n2 >= C.AGE_START)) {
      w.push({ level: 'info', text: '차령 경감 — 차령 3년부터 1년마다 기분 세액의 5%씩, 12년 이상은 50%까지(§127①2). ' + a.ageNote + '. 경감 전 연세액 ' + won(a.base) + ' → ' + won(a.annualTax) + '입니다.' });
    }
    if (a.type !== 'ev' && a.regHalf === 'h2' && a.n1 !== a.n2) {
      w.push({ level: 'info', text: '7~12월에 처음 등록한 차는 제1기분 차령과 제2기분 차령이 다릅니다(시행령 §122②): 1기분 ' + a.n1 + '년(' + ageTextOf(a.n1) + ') · 2기분 ' + a.n2 + '년(' + ageTextOf(a.n2) + ').' });
    }
    w.push({ level: 'info', text: '지방교육세는 연납 공제 후 자동차세액의 30%로 다시 계산합니다(§151①7 “납부하여야 할 자동차세액”). 자치단체 조례로 자동차세는 표준세율의 50%까지 올리고 지방교육세도 50% 범위에서 가감할 수 있어(§127③·§151②) 고지서 금액과 다를 수 있습니다.' });
    w.push({ level: 'info', text: '장애인·국가유공자 감면, 승합·화물·영업용 차량, 신차 등록 첫해의 일할계산은 반영하지 않았습니다. 10원 미만은 버립니다(지방세기본법 §59 · 국고금 관리법 §47①).' });
    return w;
  }

  // ---------- 선택 목록 ----------
  function optionList(a) {
    var keys = ['jan', 'mar', 'jun', 'sep', 'regular'];
    var arr = [];
    for (var i = 0; i < keys.length; i++) arr.push(a.options[keys[i]]);
    return arr;
  }

  return {
    LIMITS: C,
    TYPE_LABEL: TYPE_LABEL,
    TYPE_SHORT: TYPE_SHORT,
    WINDOWS: WINDOWS,
    RULES: RULES,
    rulesFor: rulesFor,
    rateFor: rateFor,
    installmentOf: installmentOf,
    agesFor: agesFor,
    ageTextOf: ageTextOf,
    validate: validate,
    analyze: analyze,
    refundOf: refundOf,
    optionList: optionList,
    fmtPct: fmtPct,
    fmtPct2: fmtPct2,
    fmtManWon: fmtManWon,
    won: won,
    group: group,
    floor10: floor10,
    floor10Ratio: floor10Ratio,
    parseYmd: parseYmd,
    fmtYmd: fmtYmd,
    fmtDate: fmtDate,
    dayOfYear: dayOfYear,
    isLeap: isLeap,
    daysInYear: daysInYear
  };
});
