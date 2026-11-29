/* BDC 전용계좌(9.9%) vs 생산적금융 ISA(0%) 배당 실수령 비교 엔진
 * 근거 (2026-11-29 확인)
 *  - 「조세특례제한법 일부개정법률안」(정부, 의안번호 2221039) §91의29(생산적금융 ISA 신설)·§91의30(BDC 과세특례 신설)
 *    → 2026.9.1. 국무회의 확정 정부안 기준. 2026-11-29 현재 국회 소관위 심사 단계로 법이 아님(미확정).
 *    · BDC 전용계좌: 배당소득 9% 분리과세(지방소득세 포함 9.9%), 납입한도 1억원, '29.12.31.까지 배당분, 금융소득종합과세 이력자 제외
 *    · 생산적금융 ISA: 이자·배당소득 전액 비과세, 연 2,000만원·총 2억원, 최소 3년, 금융소득종합과세 이력자 제외
 *  - 소득세법 §14③(금융소득 2,000만원 초과 시 종합과세), §55①(종합소득세율), §129(원천징수)
 *  - 현행 ISA는 조특법 §91의18: 일반형 200만원·서민형 400만원 비과세, 초과분 9%(지방세 포함 9.9%)
 * 2026-11-29 작성.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.BI = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var C = {
    LOCAL: 0.10,              // 지방소득세 = 소득세의 10%
    BDC_NATIONAL: 0.09,       // BDC 전용계좌 배당 분리과세 9%
    BDC_EFFECTIVE: 0.099,     // 9% + 지방소득세 0.9%
    GENERAL_NATIONAL: 0.14,   // 일반 배당 원천징수 14%
    GENERAL_EFFECTIVE: 0.154, // 14% + 지방소득세 1.4%
    FIN_THRESHOLD: 20000000,  // 금융소득종합과세 기준 (이자+배당 2,000만원)
    BDC_LIMIT: 100000000,     // BDC 전용계좌 납입한도 1억원
    PISA_ANNUAL: 20000000,    // 생산적금융 ISA 연 납입한도 2,000만원
    PISA_TOTAL: 200000000,    // 생산적금융 ISA 총 납입한도 2억원
    ISA_ANNUAL: 20000000,     // 현행 ISA 연 납입한도 2,000만원
    ISA_NORMAL_FREE: 2000000, // 현행 ISA 일반형 비과세 200만원
    ISA_SEOMIN_FREE: 4000000, // 현행 ISA 서민·농어민형 비과세 400만원
    ISA_OVER_RATE: 0.099      // 현행 ISA 비과세 초과분 9% + 지방세
  };

  // 종합소득세율 (소득세법 §55①, 2023년 이후)
  var BRACKETS = [
    { upTo: 14000000, rate: 0.06, ded: 0 },
    { upTo: 50000000, rate: 0.15, ded: 1260000 },
    { upTo: 88000000, rate: 0.24, ded: 5760000 },
    { upTo: 150000000, rate: 0.35, ded: 15440000 },
    { upTo: 300000000, rate: 0.38, ded: 19940000 },
    { upTo: 500000000, rate: 0.40, ded: 25940000 },
    { upTo: 1000000000, rate: 0.42, ded: 35940000 },
    { upTo: Infinity, rate: 0.45, ded: 65940000 }
  ];

  function num(v) {
    if (v === null || v === undefined || v === '') return 0;
    var n = Number(String(v).replace(/[,\s원만%]/g, ''));
    return isFinite(n) ? n : 0;
  }
  function clampMin0(n) { return Math.max(0, num(n)); }

  function bracket(base) {
    var b = base < 0 ? 0 : base;
    for (var i = 0; i < BRACKETS.length; i++) if (b <= BRACKETS[i].upTo) return BRACKETS[i];
    return BRACKETS[BRACKETS.length - 1];
  }
  function progressiveTax(base) {
    if (!(base > 0)) return 0;
    var b = bracket(base);
    return Math.max(0, Math.round(base * b.rate - b.ded));
  }
  function marginalRate(base) { return bracket(Math.max(0, num(base))).rate; }

  function normalize(raw) {
    var o = raw || {};
    var isaType = o.isaType === 'seomin' ? 'seomin' : 'normal';
    return {
      mode: o.mode === 'amount' ? 'amount' : 'yield',
      principal: clampMin0(o.principal),
      yieldRate: clampMin0(o.yieldRate),
      dividendInput: clampMin0(o.dividend),
      bdcRoom: o.bdcRoom === null || o.bdcRoom === undefined || o.bdcRoom === '' ? C.BDC_LIMIT : clampMin0(o.bdcRoom),
      isaRoom: o.isaRoom === null || o.isaRoom === undefined || o.isaRoom === '' ? C.PISA_ANNUAL : clampMin0(o.isaRoom),
      otherFinancial: clampMin0(o.otherFinancial),
      otherIncome: (o.otherIncome === null || o.otherIncome === undefined || o.otherIncome === '') ? null : clampMin0(o.otherIncome),
      isaType: isaType
    };
  }

  function dividendOf(o) {
    if (o.mode === 'amount') return Math.round(o.dividendInput);
    return Math.round(o.principal * (o.yieldRate / 100));
  }

  /* 일반 계좌 배당에 붙는 세금.
   * 금융소득(배당+다른 이자·배당)이 2,000만원을 넘으면 다른 종합소득과 합산해 누진세율을 적용하고,
   * 이 배당 때문에 늘어난 세액만 이 배당의 세금으로 본다(지방소득세 10% 포함).
   * 소득공제·세액공제는 반영하지 않으므로 실제보다 다소 높게 나올 수 있다. */
  function generalTax(dividend, otherFinancial, otherIncome) {
    var div = Math.max(0, num(dividend));
    var finTotal = div + Math.max(0, num(otherFinancial));
    if (finTotal <= C.FIN_THRESHOLD) {
      var nat = Math.round(div * C.GENERAL_NATIONAL);
      var loc = Math.round(nat * C.LOCAL);
      return {
        tax: nat + loc, national: nat, local: loc,
        rate: div > 0 ? (nat + loc) / div : 0,
        comprehensive: false, finTotal: finTotal, marginalRate: C.GENERAL_NATIONAL,
        baseWith: null, baseWithout: null
      };
    }
    var oi = otherIncome === null || otherIncome === undefined ? 0 : Math.max(0, num(otherIncome));
    var withDiv = progressiveTax(oi + finTotal);
    var withoutDiv = progressiveTax(oi + Math.max(0, num(otherFinancial)));
    var natM = Math.max(0, withDiv - withoutDiv);
    var locM = Math.round(natM * C.LOCAL);
    return {
      tax: natM + locM, national: natM, local: locM,
      rate: div > 0 ? (natM + locM) / div : 0,
      comprehensive: true, finTotal: finTotal,
      marginalRate: marginalRate(oi + finTotal),
      baseWith: oi + finTotal, baseWithout: oi + Math.max(0, num(otherFinancial))
    };
  }

  // 원금 중 계좌에 담기는 비율만큼 배당을 나눈다.
  function split(dividend, principal, room) {
    var d = Math.max(0, num(dividend)), p = Math.max(0, num(principal)), r = Math.max(0, num(room));
    if (d <= 0 || p <= 0 || r <= 0) return { covered: 0, excess: d, share: 0 };
    var share = Math.min(1, r / p);
    var covered = Math.min(d, Math.round(d * share));
    return { covered: covered, excess: d - covered, share: share };
  }

  function validate(raw) {
    var o = raw || {};
    var errs = [];
    function check(label, v, max, unit) {
      if (v === null || v === undefined || v === '') return;
      var n = Number(String(v).replace(/[,\s원만%]/g, ''));
      if (!isFinite(n)) { errs.push(label + '에 숫자를 넣어 주세요.'); return; }
      if (n < 0) errs.push(label + '은 0 이상이어야 합니다.');
      if (max && n > max) errs.push(label + '이 ' + (unit || '너무 큽니다') + ' 단위를 확인해 주세요.');
    }
    check('투자원금', o.principal, 1000000000000, '1조원');
    check('연 배당수익률', o.yieldRate, 30, '30%');
    check('배당소득', o.dividend, 1000000000000, '1조원');
    check('BDC 납입 여력', o.bdcRoom, 1000000000, '10억원');
    check('생산적금융 ISA 납입 여력', o.isaRoom, 1000000000, '10억원');
    check('다른 이자·배당소득', o.otherFinancial, 10000000000, '1,000억원');
    check('배당 외 종합소득', o.otherIncome, 10000000000, '1,000억원');
    return errs;
  }

  function analyze(raw) {
    var o = normalize(raw);
    var dividend = dividendOf(o);
    var finTotal = dividend + o.otherFinancial;
    var comprehensive = finTotal > C.FIN_THRESHOLD;
    var general = generalTax(dividend, o.otherFinancial, o.otherIncome);

    // 1) BDC 전용계좌
    var bdcSplit = split(dividend, o.principal, o.bdcRoom);
    var bdcAvailable = !comprehensive;
    var bdcTax = 0, bdcCovered = 0, bdcExcess = dividend;
    if (bdcAvailable) {
      bdcCovered = bdcSplit.covered;
      bdcExcess = bdcSplit.excess;
      bdcTax = Math.round(bdcCovered * C.BDC_EFFECTIVE) + Math.round(bdcExcess * C.GENERAL_EFFECTIVE);
    } else {
      bdcTax = general.tax; // 계좌를 못 쓰면 일반과세와 같다
    }
    var bdc = {
      key: 'bdc', name: 'BDC 전용계좌', rateLabel: '9.9% 분리과세',
      available: bdcAvailable,
      covered: bdcCovered, excess: bdcExcess,
      tax: bdcTax, net: dividend - bdcTax,
      rate: dividend > 0 ? bdcTax / dividend : 0,
      limit: o.bdcRoom,
      note: '2029년 배당분까지'
    };
    if (bdcAvailable && bdcExcess > 0) bdc.rateLabel = '9.9% + 한도 밖 15.4%';

    // 2) 생산적금융 ISA (전액 비과세)
    var pisaRoom = Math.min(o.isaRoom, C.PISA_TOTAL);
    var pisaSplit = split(dividend, o.principal, pisaRoom);
    var pisaAvailable = !comprehensive;
    var pisaTax = 0, pisaCovered = 0, pisaExcess = dividend;
    if (pisaAvailable) {
      pisaCovered = pisaSplit.covered;
      pisaExcess = pisaSplit.excess;
      pisaTax = Math.round(pisaExcess * C.GENERAL_EFFECTIVE);
    } else {
      pisaTax = general.tax;
    }
    var pisa = {
      key: 'pisa', name: '생산적금융 ISA', rateLabel: '0% 비과세',
      available: pisaAvailable,
      covered: pisaCovered, excess: pisaExcess,
      tax: pisaTax, net: dividend - pisaTax,
      rate: dividend > 0 ? pisaTax / dividend : 0,
      limit: pisaRoom,
      note: '연 2,000만원·총 2억원'
    };
    if (pisaAvailable && pisaExcess > 0) pisa.rateLabel = '비과세 + 한도 밖 15.4%';

    // 3) 현행 ISA (참고)
    var freeLimit = o.isaType === 'seomin' ? C.ISA_SEOMIN_FREE : C.ISA_NORMAL_FREE;
    var curSplit = split(dividend, o.principal, C.ISA_ANNUAL);
    var curAvailable = !comprehensive;
    var curTax = 0;
    if (curAvailable) {
      var overFree = Math.max(0, curSplit.covered - freeLimit);
      curTax = Math.round(overFree * C.ISA_OVER_RATE) + Math.round(curSplit.excess * C.GENERAL_EFFECTIVE);
    } else {
      curTax = general.tax;
    }
    var curIsa = {
      key: 'curIsa', name: '현행 ISA', rateLabel: (o.isaType === 'seomin' ? '400만원' : '200만원') + ' 비과세',
      available: curAvailable,
      covered: curAvailable ? curSplit.covered : 0,
      excess: curAvailable ? curSplit.excess : dividend,
      tax: curTax, net: dividend - curTax,
      rate: dividend > 0 ? curTax / dividend : 0,
      freeLimit: freeLimit,
      note: '지금 가입 가능'
    };
    if (curAvailable && curTax > 0) curIsa.rateLabel = curIsa.rateLabel + ' + 초과분 9.9%';
    if (!curAvailable) curIsa.note = '금융소득 2,000만원 초과';

    var generalRow = {
      key: 'general', name: '일반 위탁계좌', rateLabel: general.comprehensive ? '종합과세' : '15.4% 원천징수',
      available: true, covered: 0, excess: dividend,
      tax: general.tax, net: dividend - general.tax,
      rate: dividend > 0 ? general.tax / dividend : 0,
      note: general.comprehensive ? '금융소득 2,000만원 초과' : '추가 절차 없음'
    };

    // 4) 가장 유리한 계좌
    var rows = [generalRow, bdc, pisa, curIsa];
    var best = rows.filter(function (r) { return r.available; }).reduce(function (a, b) {
      return b.net > a.net ? b : a;
    }, generalRow);

    // 5) 한도 배분: 생산적금융 ISA → 현행 ISA → BDC → 일반
    var plan = { tranches: [], tax: 0, net: 0, saving: 0 };
    if (o.principal > 0) {
      if (comprehensive) {
        plan.tranches.push({ key: 'general', name: '일반 위탁계좌', principal: o.principal, dividend: dividend, tax: general.tax });
      } else {
        var leftP = o.principal;
        var planShare = function (amount) { return Math.round(dividend * (amount / o.principal)); };
        var steps = [
          { key: 'pisa', name: '생산적금융 ISA', room: pisaRoom, taxFn: function () { return 0; } },
          { key: 'curIsa', name: '현행 ISA', room: C.ISA_ANNUAL, taxFn: function (d) { return Math.round(Math.max(0, d - freeLimit) * C.ISA_OVER_RATE); } },
          { key: 'bdc', name: 'BDC 전용계좌', room: o.bdcRoom, taxFn: function (d) { return Math.round(d * C.BDC_EFFECTIVE); } }
        ];
        for (var i = 0; i < steps.length; i++) {
          if (leftP <= 0) break;
          var take = Math.min(leftP, steps[i].room);
          if (take <= 0) continue;
          var dPart = planShare(take);
          leftP -= take;
          plan.tranches.push({ key: steps[i].key, name: steps[i].name, principal: take, dividend: dPart, tax: steps[i].taxFn(dPart) });
        }
        if (leftP > 0) {
          var dRest = dividend - plan.tranches.reduce(function (s, t) { return s + t.dividend; }, 0);
          plan.tranches.push({ key: 'general', name: '일반 위탁계좌', principal: leftP, dividend: dRest, tax: Math.round(dRest * C.GENERAL_EFFECTIVE) });
        }
        plan.tranches.forEach(function (t) { plan.tax += t.tax; });
      }
      plan.tax = Math.round(plan.tax);
      plan.net = dividend - plan.tax;
      plan.saving = generalRow.tax - plan.tax;
    }

    // 6) 확인할 점
    var warnings = [];
    if (comprehensive) {
      warnings.push({
        level: 'bad',
        text: '금융소득(이자+배당) 합계 ' + fmtManWon(finTotal) + '으로 2,000만원을 넘습니다. 일반 계좌는 종합과세로 넘어가고, BDC 전용계좌·생산적금융 ISA는 직전 3개 과세기간 중 금융소득종합과세 대상자였던 사람은 가입할 수 없습니다.'
      });
      if (o.otherIncome === null) {
        warnings.push({
          level: 'warn',
          text: '배당 외 종합소득을 넣지 않아 0원으로 계산했습니다. 근로소득금액(총급여 − 근로소득공제)을 넣으면 종합과세 세금이 실제에 가까워집니다.'
        });
      }
    }
    if (dividend > 0 && bdcAvailable && bdcExcess > 0) {
      warnings.push({
        level: 'warn',
        text: 'BDC 전용계좌 납입한도(1억원)를 넘는 원금에서 나오는 배당 ' + fmtManWon(bdcExcess) + '은 일반과세(15.4%)로 계산했습니다. 한도 안 금액을 먼저 채우세요.'
      });
    }
    if (dividend > 0 && pisaAvailable && pisaExcess > 0) {
      warnings.push({
        level: 'warn',
        text: '생산적금융 ISA 연 납입한도(' + fmtManWon(C.PISA_ANNUAL) + ')를 넘는 원금의 배당 ' + fmtManWon(pisaExcess) + '은 일반과세로 계산했습니다. 한도는 못 채운 만큼 다음 해로 넘어갑니다.'
      });
    }
    if (o.principal > C.PISA_TOTAL) {
      warnings.push({
        level: 'info',
        text: '생산적금융 ISA는 총 2억원까지만 쌓을 수 있습니다. 2억원을 넘는 원금은 세제 혜택 밖에서 운용됩니다.'
      });
    }
    warnings.push({
      level: 'info',
      text: 'BDC 전용계좌와 생산적금융 ISA는 모두 2026년 9월 1일 정부안입니다. 2026-11-29 현재 조세특례제한법 개정안(의안번호 2221039)이 국회 소관위 심사 중이라 통과·공포 전에는 가입할 수 없고, 한도·세율·시행일도 바뀔 수 있습니다.'
    });
    warnings.push({
      level: 'info',
      text: 'BDC 전용계좌의 9% 분리과세는 2029년 12월 31일까지 발생한 배당분에만 적용됩니다. 그 뒤에도 들고 있으면 2030년 배당부터 일반과세(15.4% 또는 종합과세)로 돌아갑니다.'
    });
    warnings.push({
      level: 'info',
      text: '생산적금융 ISA는 최소 3년이고, 3년 안에 원금을 넘겨 인출하면 해지로 보고 비과세받은 세금을 추징합니다. 국내 상장 해외 ETF와 예·적금은 담을 수 없습니다.'
    });
    warnings.push({
      level: 'info',
      text: 'BDC는 자산 60% 이상을 비상장 벤처·혁신기업에 넣는 폐쇄형 공모펀드입니다. 세금이 줄어도 비상장 자산 평가·유동성 리스크는 일반 배당 ETF보다 큽니다.'
    });

    return {
      input: o,
      dividend: dividend,
      finTotal: finTotal,
      comprehensive: comprehensive,
      general: generalRow,
      generalDetail: general,
      bdc: bdc,
      pisa: pisa,
      curIsa: curIsa,
      best: best,
      plan: plan,
      warnings: warnings
    };
  }

  function group(n) {
    var s = String(Math.round(Math.abs(n || 0)));
    var out = '';
    for (var i = 0; i < s.length; i++) {
      var left = s.length - i;
      out += s.charAt(i);
      if (left > 1 && (left - 1) % 3 === 0) out += ',';
    }
    return (n < 0 ? '-' : '') + out;
  }

  function fmtManWon(n) {
    n = Math.round(n || 0);
    var eok = Math.floor(n / 100000000);
    var man = Math.floor((n % 100000000) / 10000);
    var s = '';
    if (eok) s += group(eok) + '억';
    if (man) s += (s ? ' ' : '') + group(man) + '만';
    if (!s) s = group(n);
    return s + '원';
  }

  return {
    LIMITS: C,
    BRACKETS: BRACKETS,
    progressiveTax: progressiveTax,
    marginalRate: marginalRate,
    generalTax: generalTax,
    split: split,
    validate: validate,
    analyze: analyze,
    fmtManWon: fmtManWon,
    group: group,
    won: function (n) { return Math.round(num(n)); }
  };
});
