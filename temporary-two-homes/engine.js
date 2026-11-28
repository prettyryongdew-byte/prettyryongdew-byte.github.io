/* 일시적 2주택 양도세·처분기한 계산 엔진
 * 기준: 소득세법 §89①3호, §95②, §104, 소득세법 시행령 §154①, §155①·⑱, §160①
 *        (시행령 대통령령 제36737호, 2026-10-01 시행 반영)
 * 2026-11-28 작성. 아래 상수는 2026년 현행 법령 기준입니다.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Y2H = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var HIGH_PRICE = 1200000000;        // 고가주택 기준 12억 원
  var BASIC_DEDUCTION = 2500000;      // 양도소득 기본공제(연 1회, 개인별)
  var ADJUST_CUT_DATE = '2026-08-04'; // 2년 기한 적용 신규취득일 기준일

  // 2026년 기본세율(소득세법 §55①) [상한, 세율, 누진공제]
  var BRACKETS = [
    [14000000, 0.06, 0],
    [50000000, 0.15, 1260000],
    [88000000, 0.24, 5760000],
    [150000000, 0.35, 15440000],
    [300000000, 0.38, 19940000],
    [500000000, 0.40, 25940000],
    [1000000000, 0.42, 35940000],
    [Infinity, 0.45, 65940000]
  ];

  function parseDate(s) {
    if (!s || typeof s !== 'string') return null;
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s.trim());
    if (!m) return null;
    var d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    if (d.getUTCFullYear() !== +m[1] || d.getUTCMonth() !== +m[2] - 1 || d.getUTCDate() !== +m[3]) return null;
    return d;
  }

  function iso(d) {
    if (!d) return '';
    return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate());
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function addYears(d, years) {
    var y = d.getUTCFullYear() + years;
    var m = d.getUTCMonth();
    var day = d.getUTCDate();
    var last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    if (day > last) day = last;   // 2월 29일 → 해당 연도 말일
    return new Date(Date.UTC(y, m, day));
  }

  function daysBetween(a, b) {  // b - a (일)
    return Math.round((b.getTime() - a.getTime()) / 86400000);
  }

  // 만 나이식 경과 연수(정수)
  function fullYears(from, to) {
    var y = to.getUTCFullYear() - from.getUTCFullYear();
    var anniversary = addYears(from, y);
    if (anniversary.getTime() > to.getTime()) y -= 1;
    return Math.max(0, y);
  }

  // 개월 수(정수, 일 단위는 버림)
  function fullMonths(from, to) {
    var m = (to.getUTCFullYear() - from.getUTCFullYear()) * 12 + (to.getUTCMonth() - from.getUTCMonth());
    if (to.getUTCDate() < from.getUTCDate()) m -= 1;
    return Math.max(0, m);
  }

  // 표1(일반) 보유기간 공제율: 3년 6% ~ 15년 이상 30%
  function table1Rate(years) {
    if (years < 3) return 0;
    return Math.min(years, 15) * 0.02;
  }
  // 표2(1세대 1주택) : 보유 연 4%(최대 40%) + 거주 연 4%(최대 40%), 보유 3년·거주 2년 요건
  function table2Rate(holdYears, resYears) {
    if (holdYears < 3 || resYears < 2) return null;
    return Math.min(holdYears, 10) * 0.04 + Math.min(resYears, 10) * 0.04;
  }

  function bracket(base, extraRate) {
    var add = extraRate || 0;
    for (var i = 0; i < BRACKETS.length; i++) {
      if (base <= BRACKETS[i][0]) {
        var rate = BRACKETS[i][1] + add;
        var tax = base * rate - BRACKETS[i][2];
        return {
          rate: rate,
          progressive: BRACKETS[i][2],
          tax: Math.max(0, Math.round(tax))
        };
      }
    }
    return { rate: 0, progressive: 0, tax: 0 };
  }

  /**
   * @param {Object} input
   *  oldAcqDate, oldSaleDate, newAcqDate : 'YYYY-MM-DD'
   *  oldAcqPrice, oldSalePrice : 원 단위 숫자
   *  oldInAdjustWhenBought : 취득 당시 종전주택이 조정대상지역이었는지
   *  residenceMonths : 종전주택 보유기간 중 거주 개월 수
   *  bothAdjust : 신규 취득일 현재 종전·신규 주택이 모두 조정대상지역인지
   *  contractBeforeCut : 조정대상지역 공고일 이전 계약+계약금 지급 증명(3년 유지)
   *  today : 'YYYY-MM-DD' (D-day 계산 기준, 기본 오늘)
   */
  function compute(input) {
    var errors = [];
    var oldAcq = parseDate(input.oldAcqDate);
    var oldSale = parseDate(input.oldSaleDate);
    var newAcq = parseDate(input.newAcqDate);
    var today = parseDate(input.today) || new Date();

    if (!oldAcq) errors.push('종전주택 취득일을 입력해 주세요.');
    if (!oldSale) errors.push('종전주택 양도 예정일을 입력해 주세요.');
    if (!newAcq) errors.push('신규주택 취득일을 입력해 주세요.');
    var acqPrice = Number(input.oldAcqPrice) || 0;
    var salePrice = Number(input.oldSalePrice) || 0;
    if (acqPrice <= 0) errors.push('종전주택 취득가액을 입력해 주세요.');
    if (salePrice <= 0) errors.push('종전주택 양도 예정가액을 입력해 주세요.');
    if (oldAcq && newAcq && newAcq.getTime() < oldAcq.getTime()) errors.push('신규주택 취득일이 종전주택 취득일보다 빠릅니다.');
    if (oldAcq && oldSale && oldSale.getTime() < oldAcq.getTime()) errors.push('양도 예정일이 취득일보다 빠릅니다.');
    if (errors.length) return { ok: false, errors: errors };

    var residenceMonths = Math.max(0, Number(input.residenceMonths) || 0);
    var bothAdjust = !!input.bothAdjust;
    var contractBeforeCut = !!input.contractBeforeCut;

    // ---- 처분기한: 2년 / 3년 ----
    var isAdjustBracket = bothAdjust
      && newAcq.getTime() >= parseDate(ADJUST_CUT_DATE).getTime()
      && oldSale.getTime() >= parseDate('2026-10-01').getTime()   // 2년은 2026.10.1 이후 양도분부터
      && !contractBeforeCut;
    var periodYears = isAdjustBracket ? 2 : 3;
    var deadline = addYears(newAcq, periodYears);

    // ---- 요건 판정 ----
    var oneYearDate = addYears(oldAcq, 1);
    var req1 = {
      key: 'gap',
      title: '종전주택 취득 후 1년 이상 지난 뒤 신규주택 취득',
      ok: newAcq.getTime() >= oneYearDate.getTime(),
      detail: '1년이 되는 날 ' + iso(oneYearDate) + ' · 신규 취득일 ' + iso(newAcq)
    };

    var req2 = {
      key: 'deadline',
      title: '신규 취득일부터 ' + periodYears + '년 이내 종전주택 양도',
      ok: oldSale.getTime() <= deadline.getTime(),
      detail: '처분 마감일 ' + iso(deadline)
    };

    var twoYearsDate = addYears(oldAcq, 2);
    var req3 = {
      key: 'hold',
      title: '종전주택 2년 이상 보유',
      ok: oldSale.getTime() >= twoYearsDate.getTime(),
      detail: '보유 2년 충족일 ' + iso(twoYearsDate)
    };

    var needResidence = !!input.oldInAdjustWhenBought;
    var req4 = {
      key: 'residence',
      title: needResidence ? '취득 당시 조정대상지역 → 보유 중 2년 이상 거주' : '거주 요건 없음(취득 당시 비조정대상지역)',
      ok: needResidence ? residenceMonths >= 24 : true,
      detail: needResidence
        ? '입력 거주기간 ' + residenceMonths + '개월 / 24개월 필요'
        : '취득 당시 조정대상지역이 아니면 보유 2년만으로 비과세 요건 충족'
    };

    var requirementsMet = req1.ok && req2.ok && req3.ok && req4.ok;
    var isHighValue = salePrice > HIGH_PRICE;
    var exempt = requirementsMet && !isHighValue;

    // ---- 기간 ----
    var holdYears = fullYears(oldAcq, oldSale);
    var holdMonths = fullMonths(oldAcq, oldSale);
    var resYears = Math.floor(residenceMonths / 12);

    // ---- 세액 ----
    var gain = salePrice - acqPrice;   // 필요경비는 반영하지 않은 간이 계산
    var tax = {
      kind: 'exempt',                  // exempt | high | taxable
      totalGain: gain,
      taxableGain: 0,
      ltRate: 0,
      ltAmount: 0,
      incomeAmount: 0,
      base: 0,
      rate: 0,
      progressive: 0,
      tax: 0,
      localTax: 0,
      total: 0,
      midRateTax: null,                // 중과 가정 시 참고 세액
      note: ''
    };

    if (gain <= 0) {
      tax.kind = requirementsMet && !isHighValue ? 'exempt' : 'loss';
      tax.note = gain < 0
        ? '양도가액이 취득가액보다 낮아 양도차익이 없습니다. 이 경우 양도소득세는 0원으로 계산했습니다(필요경비·다른 양도 건은 반영하지 않음).'
        : '양도차익이 0원으로 계산되어 양도소득세가 없습니다.';
    } else if (exempt) {
      tax.kind = 'exempt';
      tax.note = '비과세 요건을 모두 충족하고 양도가액이 12억 원 이하입니다. 양도소득세 0원.';
    } else if (requirementsMet && isHighValue) {
      tax.kind = 'high';
      var ratio = (salePrice - HIGH_PRICE) / salePrice;
      tax.taxableRatio = ratio;
      tax.taxableGain = gain * ratio;
      var t2 = table2Rate(holdYears, resYears);
      tax.ltRate = t2 === null ? table1Rate(holdYears) : t2;
      tax.ltTable = t2 === null ? '표1' : '표2';
      tax.ltAmount = tax.taxableGain * tax.ltRate;
      tax.incomeAmount = Math.max(0, tax.taxableGain - tax.ltAmount);
      tax.base = Math.max(0, tax.incomeAmount - BASIC_DEDUCTION);
      var b = bracket(tax.base, 0);
      tax.rate = b.rate; tax.progressive = b.progressive; tax.tax = b.tax;
      tax.localTax = Math.round(tax.tax * 0.1);
      tax.total = tax.tax + tax.localTax;
      tax.note = '12억 원 초과분만 과세되는 고가주택입니다. 양도차익과 장기보유특별공제액에 같은 비율((양도가액-12억)÷양도가액)을 적용했습니다.';
    } else {
      tax.kind = 'taxable';
      tax.taxableGain = gain;
      var ltRate = holdYears < 3 ? 0 : table1Rate(holdYears);
      tax.ltRate = ltRate;
      tax.ltTable = holdYears < 3 ? '보유 3년 미만 · 공제 없음' : '표1';
      tax.ltAmount = tax.taxableGain * ltRate;
      tax.incomeAmount = Math.max(0, tax.taxableGain - tax.ltAmount);
      tax.base = Math.max(0, tax.incomeAmount - BASIC_DEDUCTION);

      if (holdMonths < 12) {
        tax.rate = 0.70; tax.progressive = 0; tax.tax = Math.round(tax.base * 0.7);
        tax.note = '보유 1년 미만 주택은 70% 단일세율이 적용됩니다.';
      } else if (holdMonths < 24) {
        tax.rate = 0.60; tax.progressive = 0; tax.tax = Math.round(tax.base * 0.6);
        tax.note = '보유 1년 이상 2년 미만 주택은 60% 단일세율이 적용됩니다.';
      } else {
        var b2 = bracket(tax.base, 0);
        tax.rate = b2.rate; tax.progressive = b2.progressive; tax.tax = b2.tax;
        tax.note = '일시적 2주택 특례를 받지 못해 2주택자로 과세되는 경우입니다(기본세율 기준).';
      }
      tax.localTax = Math.round(tax.tax * 0.1);
      tax.total = tax.tax + tax.localTax;

      if (holdMonths >= 24 && bothAdjust) {
        var b3 = bracket(tax.base, 0.20);
        var midTax = b3.tax;
        tax.midRateTax = { tax: midTax, localTax: Math.round(midTax * 0.1), total: midTax + Math.round(midTax * 0.1), rate: b3.rate };
      }
    }

    // ---- D-day ----
    var dday = daysBetween(today, deadline);
    var deadlinePassed = dday < 0;

    // ---- 안내 문구 ----
    var warnings = [];
    if (isAdjustBracket) {
      warnings.push('두 주택이 모두 조정대상지역이고 신규주택을 2026년 8월 4일 이후 취득했습니다. 2026년 10월 1일 시행된 소득세법 시행령(대통령령 제36737호)에 따라 처분기한이 2년입니다.');
    } else if (bothAdjust && contractBeforeCut) {
      warnings.push('두 주택이 모두 조정대상지역이지만, 조정대상지역 공고일 전(또는 2026년 8월 3일 이전) 매매계약과 계약금 지급을 증명할 수 있어 종전 규정인 3년을 적용했습니다. 계약서와 계약금 이체 내역을 보관하세요.');
    } else if (bothAdjust) {
      warnings.push('신규주택을 2026년 8월 3일 이전에 취득해 종전 규정인 3년이 적용됩니다. 2년 기한은 2026년 8월 4일 이후 취득분부터입니다.');
    }
    if (deadlinePassed) warnings.push('처분 마감일이 이미 지났습니다. 기한을 넘기면 원칙적으로 1세대 1주택 비과세를 받을 수 없습니다.');
    else if (dday <= 180) warnings.push('처분 마감일까지 ' + dday + '일 남았습니다. 잔금일이 기한을 넘기면 기한 내 양도로 보지 않습니다.');
    if (isHighValue) warnings.push('12억 원 초과 여부는 주택과 부수 토지의 양도 당시 실지거래가액 합계로 판단합니다.');
    warnings.push('취득일·양도일은 원칙적으로 잔금 청산일(잔금 전 등기 시 등기접수일)입니다. 계약일이 기준이 아닙니다.');
    if (tax.kind === 'taxable' && tax.midRateTax) {
      warnings.push('조정대상지역 다주택 중과를 2027년 +5%p, 2028년 +10%p로 낮추는 2026년 세제개편안이 국회 심의 중입니다. 확정되면 중과 세액이 줄어들 수 있습니다.');
    }
    warnings.push('장기보유특별공제를 보유→거주 중심으로 바꾸는 2026년 세제개편안은 국회 심의 중입니다(2028년 이후 양도분 적용 예정). 확정되면 2028년 이후 양도 세액이 달라질 수 있습니다.');
    warnings.push('정확한 세액은 필요경비·공동명의 지분·그해 다른 양도 건에 따라 달라집니다. 신고 전 국세청 상담(126)이나 세무사 확인을 권합니다.');

    return {
      ok: true,
      periodYears: periodYears,
      isAdjustBracket: isAdjustBracket,
      deadline: iso(deadline),
      dday: dday,
      deadlinePassed: deadlinePassed,
      holdYears: holdYears,
      holdMonths: holdMonths,
      residenceMonths: residenceMonths,
      requirements: [req1, req2, req3, req4],
      requirementsMet: requirementsMet,
      isHighValue: isHighValue,
      exempt: exempt,
      highValuePartial: requirementsMet && isHighValue,
      tax: tax,
      warnings: warnings
    };
  }

  return {
    compute: compute,
    _util: { parseDate: parseDate, addYears: addYears, iso: iso, fullYears: fullYears, fullMonths: fullMonths, table1Rate: table1Rate, table2Rate: table2Rate, bracket: bracket },
    CONST: { HIGH_PRICE: HIGH_PRICE, BASIC_DEDUCTION: BASIC_DEDUCTION, ADJUST_CUT_DATE: ADJUST_CUT_DATE, BRACKETS: BRACKETS }
  };
});
