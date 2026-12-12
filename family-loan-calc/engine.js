/* 가족 간 차용증 적정이자율 · 27.5% 원천징수 · 피부양자 계산 엔진
 * 근거 (2026-12-13 기준 현행 법령)
 *  - 상속세 및 증여세법 §41의4① (금전 무상대출 등에 따른 이익의 증여)
 *      1호(무상): 대출금액 × 적정 이자율
 *      2호(저리): 대출금액 × 적정 이자율 − 실제 지급한 이자 상당액
 *      단서: 그 금액이 대통령령이 정한 기준금액 미만이면 제외 → 시행령 §31의4② 1천만 원
 *    §41의4② 대출기간이 정해지지 않으면 1년으로 보고, 1년 이상이면 1년이 되는 날의
 *               다음 날에 매년 새로 대출받은 것으로 보아 증여재산가액을 다시 계산
 *    §41의4③ 특수관계인이 아닌 자 간 거래는 거래 관행상 정당한 사유가 없을 때만 적용
 *  - 시행령 §31의4① 적정 이자율 = 당좌대출이자율을 고려한 재정경제부령 → 시행규칙 §10의5
 *    → 「법인세법 시행규칙」 §43② 연 1,000분의 46 = 4.6%
 *  - 상증법 §53①1 직계존속 증여재산공제(10년 합산 5,000만 원), §26 증여세율,
 *    §69 신고세액공제 3%
 *  - 소득세법 §16①11호 비영업대금의 이익, §129①1나목 25% 원천징수,
 *    지방세법 §103의13 지방소득세 = 소득세의 10%, 소득세법 §86 소액부징수(1,000원 미만)
 *  - 국민건강보험법 시행규칙 별표 1의2 피부양자 소득·재산 요건
 * 2026-12-13 작성.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.FL = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var C = {
    ADEQUATE_PCT: 4.6,                 // 적정 이자율(%)
    ADEQUATE_RATE: 0.046,              // 연 1,000분의 46
    THRESHOLD: 10000000,               // 기준금액 1천만 원(시행령 §31의4②)
    WITHHOLD_NATIONAL: 0.25,           // 비영업대금의 이익 원천징수 25%
    LOCAL_ON_NATIONAL: 0.10,           // 지방소득세 = 소득세의 10%
    WITHHOLD_EFFECTIVE: 0.275,         // 25% + 2.5%
    GIFT_DEDUCTION: 50000000,          // 직계존속 증여재산공제 10년 5,000만 원
    FILING_CREDIT: 0.03,               // 신고세액공제 3%
    DEP_INCOME_CAP: 20000000,          // 피부양자 소득요건 2,000만 원
    DEP_INCOME_CAP_HIGH_PROPERTY: 10000000, // 재산 5.4억 초과~9억 이하일 때 1,000만 원
    PROPERTY_HIGH: 540000000,          // 재산세 과세표준 5.4억 원
    FIN_THRESHOLD: 20000000,           // 금융소득종합과세 2,000만 원
    SMALL_AMOUNT: 1000,                // 소액부징수 기준(원천징수세액 1,000원 미만)
    MAX_PRINCIPAL: 1500000000,         // 계산 안전 상한 15억 원
    MAX_RATE: 30,
    MAX_YEARS: 30,
    EPSILON: 0.005                     // 원 단위 미만 반올림 오차 허용
  };

  // 증여세율 (상증법 §26①)
  var GIFT_BRACKETS = [
    { upTo: 100000000, rate: 0.10, ded: 0, label: '1억 원 이하 10%' },
    { upTo: 500000000, rate: 0.20, ded: 10000000, label: '5억 원 이하 20%' },
    { upTo: 1000000000, rate: 0.30, ded: 60000000, label: '10억 원 이하 30%' },
    { upTo: 3000000000, rate: 0.40, ded: 160000000, label: '30억 원 이하 40%' },
    { upTo: Infinity, rate: 0.50, ded: 460000000, label: '30억 원 초과 50%' }
  ];

  function num(v) {
    if (v === null || v === undefined || v === '') return 0;
    var n = Number(String(v).replace(/[,\s원%]/g, ''));
    return isFinite(n) ? n : 0;
  }
  function clampMin0(n) { return Math.max(0, num(n)); }

  // 이자율을 100만분의 1% 단위 정수로 바꿔 곱한 뒤 나누면
  // 0.046·0.026 같은 소수의 2진 오차가 1원 단위 경계값을 흔들지 않는다.
  function rateMicro(pct) { return Math.round(num(pct) * 1000000); }
  function interestWon(principal, micro) { return Math.floor(principal * micro / 100000000); }

  function normalize(raw) {
    var o = raw || {};
    var years = (o.years === null || o.years === undefined || o.years === '') ? 1 : clampMin0(o.years);
    return {
      principal: Math.min(clampMin0(o.principal), C.MAX_PRINCIPAL),
      rate: Math.min(clampMin0(o.rate), C.MAX_RATE),
      years: Math.min(years, C.MAX_YEARS),
      giftUsed: Math.min(clampMin0(o.giftUsed), C.GIFT_DEDUCTION),
      parentOtherIncome: clampMin0(o.parentOtherIncome),
      parentPropertyHigh: !!(o.parentPropertyHigh === true || o.parentPropertyHigh === 'yes' || o.parentPropertyHigh === 'true')
    };
  }

  function bracketOf(base) {
    var b = Math.max(0, num(base));
    for (var i = 0; i < GIFT_BRACKETS.length; i++) if (b <= GIFT_BRACKETS[i].upTo) return GIFT_BRACKETS[i];
    return GIFT_BRACKETS[GIFT_BRACKETS.length - 1];
  }

  function validate(raw) {
    var o = raw || {};
    var errs = [];
    function check(label, v, max, unit) {
      if (v === null || v === undefined || v === '') return;
      var n = Number(String(v).replace(/[,\s원%]/g, ''));
      if (!isFinite(n)) { errs.push(label + '에 숫자를 넣어 주세요.'); return; }
      if (n < 0) errs.push(label + '은 0 이상이어야 합니다.');
      if (max && n > max) errs.push(label + '이 ' + (unit || '너무 큽니다') + ' 단위를 확인해 주세요.');
    }
    check('빌리는 금액(원금)', o.principal, C.MAX_PRINCIPAL, '15억 원');
    check('약정 이자율', o.rate, C.MAX_RATE, '30%');
    check('약정 기간', o.years, C.MAX_YEARS, '30년');
    check('이미 쓴 증여재산공제', o.giftUsed, C.GIFT_DEDUCTION, '5,000만 원');
    check('부모님의 다른 소득', o.parentOtherIncome, 10000000000, '1,000억 원');
    return errs;
  }

  function analyze(raw) {
    var o = normalize(raw);
    var p = o.principal;

    // ---------- ① 적정 이자율 4.6% vs 약정 이자율 ----------
    var adequateWon = interestWon(p, rateMicro(C.ADEQUATE_PCT));
    var contractWon = interestWon(p, rateMicro(o.rate));
    var shortfallWon = Math.max(0, adequateWon - contractWon);
    var years = o.years;

    // ---------- ② 기준금액 1,000만 원 미만 여부 ----------
    // 조문은 「미만이면 제외」 → 차액이 정확히 1,000만 원이면 과세 대상.
    var taxable = shortfallWon >= C.THRESHOLD;
    var exempt = !taxable;
    // 무이자로 빌릴 수 있는 최대 원금 = 1,000만 원 ÷ 4.6% (원 단위 버림)
    var interestFreeLimit = Math.floor(C.THRESHOLD / C.ADEQUATE_RATE);

    // ---------- ③ 차액을 999만 원대로 맞추는 최소 약정 이자율 ----------
    var alreadySafe = p > 0 && adequateWon < C.THRESHOLD;
    var minRateRaw = (alreadySafe || p <= 0) ? 0 : Math.max(0, C.ADEQUATE_PCT - (C.THRESHOLD - 1) / p * 100);
    var minRatePct = alreadySafe ? 0 : Math.ceil(minRateRaw * 100) / 100;   // 0.01% 단위 올림
    var interestAtMinRate = interestWon(p, rateMicro(minRatePct));
    var shortfallAtMinRate = Math.max(0, adequateWon - interestAtMinRate);

    // ---------- ④ 약정 이자에 대한 원천징수 27.5% ----------
    var national = Math.round(contractWon * C.WITHHOLD_NATIONAL);
    var local = Math.round(national * C.LOCAL_ON_NATIONAL);
    var withTotal = national + local;
    var withNet = contractWon - withTotal;
    var withRate = contractWon > 0 ? withTotal / contractWon : 0;
    var smallAmountExempt = national > 0 && national < C.SMALL_AMOUNT;

    var withholding = {
      gross: contractWon,
      national: national,
      local: local,
      total: withTotal,
      net: withNet,
      rate: withRate,
      smallAmountExempt: smallAmountExempt,
      grossTotal: contractWon * years,
      totalTotal: withTotal * years,
      netTotal: withNet * years
    };

    // ---------- ⑤ 증여세 · 공제 잔여 ----------
    var deductionRemaining = Math.max(0, C.GIFT_DEDUCTION - o.giftUsed);
    var giftAmount = taxable ? shortfallWon : 0;
    var deductionUsedNow = Math.min(deductionRemaining, giftAmount);
    var taxBase = Math.max(0, giftAmount - deductionRemaining);
    var bracket = bracketOf(taxBase);
    var tax = taxBase > 0 ? Math.max(0, Math.round(taxBase * bracket.rate - bracket.ded)) : 0;
    var filingCredit = Math.round(tax * C.FILING_CREDIT);
    var payable = tax - filingCredit;

    var yearsToExhaust = null;
    if (taxable && shortfallWon > 0) {
      yearsToExhaust = deductionRemaining > 0 ? Math.ceil(deductionRemaining / shortfallWon) : 0;
    }

    var gift = {
      taxable: taxable,
      amount: giftAmount,                 // 연간 증여재산가액
      amountTotal: giftAmount * years,    // 약정 기간 합계(원금 그대로일 때)
      deductionLimit: C.GIFT_DEDUCTION,
      deductionUsed: Math.min(o.giftUsed, C.GIFT_DEDUCTION),
      deductionRemaining: deductionRemaining,
      deductionUsedNow: deductionUsedNow,
      taxBase: taxBase,
      bracket: bracket,
      tax: tax,
      filingCredit: filingCredit,
      payable: payable,
      yearsToExhaust: yearsToExhaust,
      overDeduction: Math.max(0, giftAmount - deductionRemaining)
    };

    // ---------- ⑥ 부모님 건강보험 피부양자 ----------
    // 비영업대금의 이익은 이자소득 → 피부양자 소득요건 합산 대상(전액).
    var depCap = o.parentPropertyHigh ? C.DEP_INCOME_CAP_HIGH_PROPERTY : C.DEP_INCOME_CAP;
    var depIncome = o.parentOtherIncome + contractWon;
    var depOver = depIncome - depCap;
    var dependent = {
      propertyHigh: o.parentPropertyHigh,
      cap: depCap,
      otherIncome: o.parentOtherIncome,
      interestIncome: contractWon,
      incomeSum: depIncome,
      exceeded: depOver > 0,
      over: Math.max(0, depOver),
      headroom: Math.max(0, -depOver),
      finTotal: depIncome,
      comprehensive: depIncome > C.FIN_THRESHOLD
    };

    // ---------- 확인할 점 ----------
    var warnings = [];

    if (taxable) {
      warnings.push({
        level: 'bad',
        text: '연간 이자 차액 ' + fmtManWon(shortfallWon) + '이 기준금액 1,000만 원 이상이라 증여로 봅니다. 초과분만이 아니라 차액 전액이 증여재산가액입니다.'
      });
      if (shortfallWon > deductionRemaining && deductionRemaining > 0) {
        warnings.push({
          level: 'warn',
          text: '남은 증여재산공제 ' + fmtManWon(deductionRemaining) + '을 빼고 ' + fmtManWon(taxBase) + '에 세금이 붙습니다. 공제는 10년 합산이라 이번에 쓰면 10년 안에 다시 받을 때 한도가 그만큼 줄어듭니다.'
        });
      }
      if (deductionRemaining === 0) {
        warnings.push({
          level: 'warn',
          text: '직계존속 증여재산공제 5,000만 원을 이미 다 썼습니다. 차액이 그대로 과세표준이 됩니다.'
        });
      } else if (shortfallWon <= deductionRemaining) {
        warnings.push({
          level: 'info',
          text: '증여재산가액이 남은 공제(' + fmtManWon(deductionRemaining) + ') 안이라 증여세는 0원입니다. 다만 증여세 신고 대상이므로 신고기한(증여받은 달의 말일부터 3개월) 안에 신고해야 가산세를 피할 수 있습니다.'
        });
      }
      warnings.push({
        level: 'info',
        text: '대출기간이 1년 이상이면 1년이 되는 날의 다음 날에 매년 새로 빌린 것으로 보고 해마다 다시 계산합니다(상증법 §41의4②). 원금이 그대로면 같은 금액이 매년 반복됩니다.'
      });
    } else if (p > 0) {
      warnings.push({
        level: 'ok',
        text: '연간 이자 차액 ' + fmtManWon(shortfallWon) + '이 기준금액 1,000만 원 미만이라 증여세 과세 대상이 아닙니다. 무이자로 빌려도 되는 원금은 ' + fmtManWon(interestFreeLimit) + '까지입니다.'
      });
    }

    if (p > 0 && o.rate > 0) {
      warnings.push({
        level: taxable ? 'warn' : 'info',
        text: '약정한 이자를 실제로 보내야 그 금액이 차액에서 빠집니다. 이자율만 정하고 이자를 지급하지 않으면 무이자로 빌린 것으로 계산됩니다.'
      });
    }

    if (withholding.total > 0) {
      warnings.push({
        level: 'info',
        text: '이자를 드릴 때는 주는 쪽(자녀)이 비영업대금의 이익 25%와 지방소득세 2.5%, 합계 27.5%를 원천징수해 다음 달 10일까지 신고·납부합니다. 부모님이 실제로 받는 금액은 ' + fmtManWon(withNet) + '입니다.'
      });
      if (smallAmountExempt) {
        warnings.push({
          level: 'info',
          text: '원천징수할 소득세가 1,000원 미만이면 소액부징수로 떼지 않습니다(소득세법 §86).'
        });
      }
    }

    if (dependent.exceeded) {
      warnings.push({
        level: 'bad',
        text: '부모님 소득 합계 ' + fmtManWon(dependent.incomeSum) + '으로 피부양자 소득요건(' + fmtManWon(depCap) + ')을 ' + fmtManWon(dependent.over) + ' 넘습니다. 이자소득이 잡히는 해에 피부양자 자격이 상실될 수 있습니다.'
      });
    } else if (o.parentOtherIncome > 0 || contractWon > 0) {
      warnings.push({
        level: 'ok',
        text: '부모님 소득 합계 ' + fmtManWon(dependent.incomeSum) + '으로 피부양자 소득요건(' + fmtManWon(depCap) + ')까지 ' + fmtManWon(dependent.headroom) + ' 남습니다.'
      });
    }
    if (o.parentPropertyHigh) {
      warnings.push({
        level: 'info',
        text: '재산세 과세표준이 5.4억 원을 넘어 9억 원 이하인 경우 피부양자 소득요건은 2,000만 원이 아니라 1,000만 원입니다.'
      });
    }
    if (dependent.comprehensive) {
      warnings.push({
        level: 'info',
        text: '부모님의 이자·배당 등 금융소득이 2,000만 원을 넘으면 금융소득종합과세 대상이 되어 다른 소득과 합산해 6~45%로 정산합니다. 27.5% 원천징수는 미리 낸 세금입니다.'
      });
    }
    if (p > 0) {
      warnings.push({
        level: 'info',
        text: '차용증이 있어도 원금을 갚을 능력이 없거나 상환 기록이 없으면 원금 자체를 증여로 볼 수 있습니다. 계좌이체로 빌리고 갚은 기록, 이자 지급 내역을 남겨 두세요.'
      });
      warnings.push({
        level: 'info',
        text: '2026-12-13 기준 현행 법령으로 계산했습니다. 적정 이자율(연 4.6%)은 법인세법 시행규칙이 바뀌면 함께 바뀌므로, 실제 신고 전에는 세무사나 국세청 상담(126)으로 확인하세요.'
      });
    }

    return {
      input: o,
      adequateInterest: adequateWon,
      contractInterest: contractWon,
      shortfall: shortfallWon,
      shortfallTotal: shortfallWon * years,
      adequateTotal: adequateWon * years,
      contractTotal: contractWon * years,
      exempt: exempt,
      taxable: taxable,
      threshold: C.THRESHOLD,
      thresholdGap: C.THRESHOLD - shortfallWon,
      interestFreeLimit: interestFreeLimit,
      overInterestFreeLimit: Math.max(0, p - interestFreeLimit),
      minRate: {
        raw: minRateRaw,
        pct: minRatePct,
        interest: interestAtMinRate,
        shortfall: shortfallAtMinRate,
        alreadySafe: alreadySafe
      },
      withholding: withholding,
      gift: gift,
      dependent: dependent,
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
    GIFT_BRACKETS: GIFT_BRACKETS,
    bracketOf: bracketOf,
    validate: validate,
    analyze: analyze,
    fmtManWon: fmtManWon,
    fmtPct: fmtPct,
    group: group,
    won: function (n) { return Math.round(num(n)); }
  };
});
