/* 맞벌이 연말정산 공제 배분 계산 엔진 (2026년 귀속)
 * 근거: 소득세법 §47(근로소득공제), §50·§51·§52(인적공제), §55(기본세율),
 *       §59(근로소득세액공제), §59의2(자녀세액공제), §59의4②(의료비 세액공제), §61(공제 한도),
 *       조세특례제한법 §126의2(신용카드 등 소득공제, 2025.12.23. 개정 = 2026년 사용분부터)
 * 2026-11-29 작성. 아래 상수는 2026년 현행 법령 기준입니다.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.YD = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ---- 상수 (원 단위) ----
  var PERSONAL_BASE = 1500000;     // 기본공제 1인당 150만원
  var SENIOR_EXTRA = 1000000;      // 65세 이상 추가공제 100만원
  var DISABLED_EXTRA = 2000000;    // 장애인 추가공제 200만원
  var PENSION_RATE = 0.045;        // 국민연금 근로자 부담 4.5%
  var PENSION_CAP = 3558600;       // 2026년 기준소득월액 상한 659만원 × 12 × 4.5%
  var MED_GENERAL_CAP = 7000000;   // 일반 의료비 공제대상금액 연 700만원 한도
  var SPOUSE_INCOME_LIMIT = 1000000; // 배우자 기본공제 소득금액 100만원 이하
  var CARD_THRESHOLD_RATE = 0.25;  // 신용카드 등 최저사용금액 = 총급여 25%
  var CARD_ADD_LIMIT = { low: 3000000, high: 2000000 }; // 추가공제 한도(7천만원 이하/초과)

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

  function num(v) {
    var n = Number(v);
    return isFinite(n) ? n : 0;
  }
  function won(n) { return Math.round(num(n)); }

  // ---- 근로소득공제 (소득세법 §47①, 한도 2,000만원) ----
  function laborIncomeDeduction(gross) {
    gross = num(gross);
    if (gross <= 0) return 0;
    var d;
    if (gross <= 5000000) d = gross * 0.70;
    else if (gross <= 15000000) d = 3500000 + (gross - 5000000) * 0.40;
    else if (gross <= 45000000) d = 7500000 + (gross - 15000000) * 0.15;
    else if (gross <= 100000000) d = 12000000 + (gross - 45000000) * 0.05;
    else d = 14750000 + (gross - 100000000) * 0.02;
    d = Math.min(d, 20000000, gross);
    return Math.round(d);
  }

  // ---- 근로소득금액 (총급여 − 근로소득공제) ----
  function earnedIncome(gross) {
    gross = num(gross);
    return Math.max(0, Math.round(gross - laborIncomeDeduction(gross)));
  }

  // ---- 기본세율 ----
  function taxFromBase(base) {
    base = Math.max(0, num(base));
    for (var i = 0; i < BRACKETS.length; i++) {
      if (base <= BRACKETS[i][0]) {
        return {
          rate: BRACKETS[i][1],
          progressive: BRACKETS[i][2],
          tax: Math.max(0, Math.round(base * BRACKETS[i][1] - BRACKETS[i][2]))
        };
      }
    }
    return { rate: 0, progressive: 0, tax: 0 };
  }

  // ---- 근로소득세액공제 (소득세법 §59) ----
  function laborTaxCredit(gross, calculatedTax) {
    gross = num(gross);
    calculatedTax = Math.max(0, num(calculatedTax));
    var credit = calculatedTax <= 1300000
      ? calculatedTax * 0.55
      : 715000 + (calculatedTax - 1300000) * 0.30;
    var limit;
    if (gross <= 33000000) limit = 740000;
    else if (gross <= 70000000) limit = Math.max(660000, 740000 - (gross - 33000000) * 0.008);
    else if (gross <= 120000000) limit = Math.max(500000, 660000 - (gross - 70000000) * 0.5);
    else limit = Math.max(200000, 500000 - (gross - 120000000) * 0.5);
    return Math.min(Math.round(credit), Math.round(limit), calculatedTax);
  }

  // ---- 자녀세액공제 (소득세법 §59의2①, 2026년 귀속은 9세 이상) ----
  function childCredit(aged9Count) {
    var n = Math.max(0, Math.floor(num(aged9Count)));
    if (n <= 0) return 0;
    if (n === 1) return 250000;
    if (n === 2) return 550000;
    return 550000 + (n - 2) * 400000;
  }

  // ---- 출산·입양 세액공제 (소득세법 §59의2③) ----
  var BIRTH_CREDIT = { none: 0, first: 300000, second: 500000, third: 700000 };
  function birthCreditAmount(key) {
    return BIRTH_CREDIT[key] || 0;
  }

  // ---- 의료비 세액공제 (소득세법 §59의4②) ----
  // general: 일반 기본공제대상자 의료비(15%, 700만 한도)
  // unlimited: 본인·6세 이하·65세 이상·장애인·중증 등(15%, 한도 없음)
  // premature: 미숙아·선천성이상아(20%, 한도 없음)
  // infertility: 난임시술비(30%, 한도 없음)
  function medicalCredit(gross, med) {
    gross = Math.max(0, num(gross));
    med = med || {};
    var general = Math.max(0, won(med.general));
    var unlimited = Math.max(0, won(med.unlimited));
    var premature = Math.max(0, won(med.premature));
    var infertility = Math.max(0, won(med.infertility));

    var threshold = Math.round(gross * 0.03);
    var g = 0;                      // ① 공제대상금액
    var u = unlimited, p = premature, inc = infertility;
    var shortfall = 0;

    if (general > threshold) {
      g = Math.min(general - threshold, MED_GENERAL_CAP);
    } else {
      shortfall = threshold - general;
      var takeU = Math.min(shortfall, u); u -= takeU; shortfall -= takeU;
      var takeP = Math.min(shortfall, p); p -= takeP; shortfall -= takeP;
      var takeI = Math.min(shortfall, inc); inc -= takeI; shortfall -= takeI;
    }

    var credit = g * 0.15 + u * 0.15 + p * 0.20 + inc * 0.30;
    return {
      threshold: threshold,
      general: general,
      generalDeductible: g,
      generalCapped: general > threshold && (general - threshold) > MED_GENERAL_CAP,
      unlimitedDeductible: u,
      prematureDeductible: p,
      infertilityDeductible: inc,
      remainingThreshold: shortfall,
      credit: Math.round(credit)
    };
  }

  // ---- 신용카드 등 소득공제 (조세특례제한법 §126의2) ----
  // cards: { credit, debit, market } (신용 / 체크·현금영수증 / 전통시장·대중교통)
  // children: 자녀 등 부양가족 수(한도 가산 대상) — 2026년 사용분부터 적용
  function cardDeduction(gross, cards, children) {
    gross = Math.max(0, num(gross));
    cards = cards || {};
    var c = Math.max(0, won(cards.credit));
    var d = Math.max(0, won(cards.debit));
    var m = Math.max(0, won(cards.market));
    var used = c + d + m;
    var threshold = Math.round(gross * CARD_THRESHOLD_RATE);

    var raw = 0;
    if (gross <= 0 || used <= threshold) {
      raw = 0;
    } else if (c >= threshold) {
      raw = (c - threshold) * 0.15 + d * 0.30 + m * 0.40;
    } else if (c + d >= threshold) {
      raw = (c + d - threshold) * 0.30 + m * 0.40;
    } else {
      raw = (c + d + m - threshold) * 0.40;
    }
    raw = Math.round(raw);

    var kids = Math.max(0, Math.floor(num(children)));
    var tier = kids >= 2 ? 2 : kids === 1 ? 1 : 0;
    var low = gross <= 70000000;
    var baseCap = low
      ? [3000000, 3500000, 4000000][tier]
      : [2500000, 2750000, 3000000][tier];
    var addLimit = low ? CARD_ADD_LIMIT.low : CARD_ADD_LIMIT.high;
    var marketPart = Math.round(m * 0.40);
    var overBase = Math.max(0, raw - baseCap);
    var additional = Math.min(overBase, marketPart, addLimit);
    var deduction = Math.min(raw, baseCap + additional);

    return {
      used: used,
      threshold: threshold,
      gap: Math.max(0, threshold - used),
      raw: raw,
      baseCap: baseCap,
      addLimit: addLimit,
      additional: additional,
      deduction: Math.round(deduction),
      cappedByBase: raw > baseCap,
      cappedTotal: raw > baseCap + additional
    };
  }

  // ---- 한 사람의 세금 ----
  function profile(o) {
    var gross = Math.max(0, num(o.salary));
    if (gross <= 0) {
      return {
        active: false, gross: 0, earnedIncome: 0, laborDeduction: 0,
        personal: 0, pension: 0, cardDeduction: 0, totalDeduction: 0,
        taxBase: 0, marginalRate: 0, calculatedTax: 0, laborCredit: 0,
        specialNominal: 0, specialUsed: 0, specialWasted: 0, finalTax: 0
      };
    }
    var laborDed = laborIncomeDeduction(gross);
    var li = gross - laborDed;
    var personal = PERSONAL_BASE * (1 + num(o.children) + num(o.deps))
      + SENIOR_EXTRA * num(o.seniors)
      + DISABLED_EXTRA * num(o.disabled);
    var pension = Math.min(Math.round(gross * PENSION_RATE), PENSION_CAP);
    var card = Math.max(0, won(o.cardDeduction));
    var totalDeduction = personal + pension + card;
    var taxBase = Math.max(0, li - totalDeduction);
    var br = taxFromBase(taxBase);
    var lc = laborTaxCredit(gross, br.tax);
    var afterLabor = Math.max(0, br.tax - lc);
    var special = Math.max(0, won(o.credits));
    var used = Math.min(special, afterLabor);
    return {
      active: true,
      gross: gross,
      laborDeduction: laborDed,
      earnedIncome: li,
      personal: personal,
      pension: pension,
      cardDeduction: card,
      totalDeduction: totalDeduction,
      taxBase: taxBase,
      marginalRate: br.rate,
      calculatedTax: br.tax,
      laborCredit: lc,
      specialNominal: special,
      specialUsed: used,
      specialWasted: special - used,
      finalTax: afterLabor - used
    };
  }

  function checkInput(input) {
    var errors = [];
    input = input || {};
    var a = input.a || {}, b = input.b || {};
    if (num(a.salary) <= 0 && num(b.salary) <= 0) errors.push('두 사람의 총급여가 모두 0원입니다. 최소 한 명의 총급여(세전 연봉)를 입력해 주세요.');
    if (num(a.salary) < 0 || num(b.salary) < 0) errors.push('총급여는 0원 이상이어야 합니다.');
    var ch = input.children || {};
    if (num(ch.aged9) > num(ch.total)) errors.push('9세 이상 자녀 수가 전체 자녀 수보다 많습니다.');
    var dep = input.deps || {};
    if (num(dep.seniors) > num(dep.total)) errors.push('65세 이상 부양가족 수가 부양가족 수보다 많습니다.');
    if (num(dep.disabled) > num(dep.total)) errors.push('장애인 부양가족 수가 부양가족 수보다 많습니다.');
    return errors;
  }

  /**
   * input = {
   *   a: { salary, cards:{credit,debit,market} },
   *   b: { salary, cards:{credit,debit,market} },
   *   children: { total, aged9, birth: 'none'|'first'|'second'|'third' },
   *   deps: { total, seniors, disabled },
   *   medical: { general, unlimited, premature, infertility }
   * }
   */
  function compute(input) {
    var errors = checkInput(input);
    if (errors.length) return { ok: false, errors: errors };

    var a = input.a || {}, b = input.b || {};
    var ch = input.children || {};
    var dep = input.deps || {};
    var med = input.medical || {};

    var nTotal = Math.max(0, Math.floor(num(ch.total)));
    var nAged = Math.max(0, Math.min(nTotal, Math.floor(num(ch.aged9))));
    var nYoung = nTotal - nAged;
    var nDeps = Math.max(0, Math.floor(num(dep.total)));
    var nSen = Math.max(0, Math.min(nDeps, Math.floor(num(dep.seniors))));
    var nDis = Math.max(0, Math.min(nDeps, Math.floor(num(dep.disabled))));
    var birthAmount = birthCreditAmount(ch.birth);

    // 배우자 기본공제: 소득금액 100만원 이하인 쪽만. 양쪽 다 해당하면 소득이 큰 쪽이 받는다.
    var aSpouseEligible = earnedIncome(a.salary) <= SPOUSE_INCOME_LIMIT;
    var bSpouseEligible = earnedIncome(b.salary) <= SPOUSE_INCOME_LIMIT;
    var aSpouseDep = 0, bSpouseDep = 0;
    if (bSpouseEligible && !aSpouseEligible) {
      aSpouseDep = 1;               // A가 B를 배우자 공제
    } else if (aSpouseEligible && !bSpouseEligible) {
      bSpouseDep = 1;               // B가 A를 배우자 공제
    } else if (aSpouseEligible && bSpouseEligible) {
      if (num(a.salary) >= num(b.salary)) aSpouseDep = 1; else bSpouseDep = 1;
    }

    var medA = medicalCredit(a.salary, med);
    var medB = medicalCredit(b.salary, med);

    var cacheA = {}, cacheB = {};

    function evalCombo(c) {
      var aChildren = c.kA + c.jA;
      var bChildren = nTotal - aChildren;
      var cardA = cardDeduction(a.salary, a.cards, aChildren);
      var cardB = cardDeduction(b.salary, b.cards, bChildren);
      var credA = childCredit(c.kA)
        + (c.birthTo === 'a' ? birthAmount : 0)
        + (c.medTo === 'a' ? medA.credit : 0);
      var credB = childCredit(nAged - c.kA)
        + (c.birthTo === 'b' ? birthAmount : 0)
        + (c.medTo === 'b' ? medB.credit : 0);

      var pa = profile({
        salary: a.salary,
        children: aChildren,
        deps: c.dA + aSpouseDep,
        seniors: c.sA,
        disabled: c.zA,
        cardDeduction: cardA.deduction,
        credits: credA
      });
      var pb = profile({
        salary: b.salary,
        children: bChildren,
        deps: (nDeps - c.dA) + bSpouseDep,
        seniors: nSen - c.sA,
        disabled: nDis - c.zA,
        cardDeduction: cardB.deduction,
        credits: credB
      });
      return {
        combo: c,
        a: pa, b: pb,
        total: pa.finalTax + pb.finalTax,
        cardA: cardA, cardB: cardB, credA: credA, credB: credB,
        aChildren: aChildren, bChildren: bChildren
      };
    }

    var best = null;
    var allA = null, allB = null;

    for (var kA = 0; kA <= nAged; kA++) {
      for (var jA = 0; jA <= nYoung; jA++) {
        for (var dA = 0; dA <= nDeps; dA++) {
          for (var sA = 0; sA <= Math.min(nSen, dA); sA++) {
            for (var zA = 0; zA <= Math.min(nDis, dA); zA++) {
              for (var bi = 0; bi < 2; bi++) {
                for (var mi = 0; mi < 2; mi++) {
                  var c = {
                    kA: kA, jA: jA, dA: dA, sA: sA, zA: zA,
                    birthTo: bi === 0 ? 'a' : 'b',
                    medTo: mi === 0 ? 'a' : 'b'
                  };
                  var r = evalCombo(c);
                  if (!best || r.total < best.total) best = r;
                }
              }
            }
          }
        }
      }
    }

    allA = evalCombo({ kA: nAged, jA: nYoung, dA: nDeps, sA: nSen, zA: nDis, birthTo: 'a', medTo: 'a' });
    allB = evalCombo({ kA: 0, jA: 0, dA: 0, sA: 0, zA: 0, birthTo: 'b', medTo: 'b' });

    // ---- 항목별 대안: 최적 배분에서 그 항목만 반대쪽으로 넘겼을 때 ----
    var bc = best.combo;
    function swapChildren() {
      var toA = (bc.kA + bc.jA) === 0;   // 지금 B가 모두 가져갔으면 A로
      var r = evalCombo({
        kA: toA ? nAged : 0, jA: toA ? nYoung : 0,
        dA: bc.dA, sA: bc.sA, zA: bc.zA,
        birthTo: toA ? 'a' : 'b', medTo: bc.medTo
      });
      return { side: toA ? 'a' : 'b', delta: r.total - best.total, result: r };
    }
    function swapDeps() {
      var toA = bc.dA === 0;
      var r = evalCombo({
        kA: bc.kA, jA: bc.jA,
        dA: toA ? nDeps : 0, sA: toA ? nSen : 0, zA: toA ? nDis : 0,
        birthTo: bc.birthTo, medTo: bc.medTo
      });
      return { side: toA ? 'a' : 'b', delta: r.total - best.total, result: r };
    }
    function swapMedical() {
      var toA = bc.medTo !== 'a';
      var r = evalCombo({
        kA: bc.kA, jA: bc.jA, dA: bc.dA, sA: bc.sA, zA: bc.zA,
        birthTo: bc.birthTo, medTo: toA ? 'a' : 'b'
      });
      return { side: toA ? 'a' : 'b', delta: r.total - best.total, result: r };
    }
    var childAlt = swapChildren();
    var depAlt = swapDeps();
    var medAlt = swapMedical();

    // ---- 카드: 각자 문턱·한도·다음 1만원의 가치 ----
    function cardAdvice(salary, cards, children, knownRate) {
      var info = cardDeduction(salary, cards, children);
      var rate = num(salary) <= 0 ? 0 : (knownRate || 0);

      function valueOf(extra, type) {
        var cc = {
          credit: num(cards.credit) + (type === 'credit' ? extra : 0),
          debit: num(cards.debit) + (type === 'debit' ? extra : 0),
          market: num(cards.market) + (type === 'market' ? extra : 0)
        };
        var d2 = cardDeduction(salary, cc, children).deduction;
        return Math.round(Math.max(0, d2 - info.deduction) * rate);
      }
      var bestType = 'credit', bestVal = -1, types = ['credit', 'debit', 'market'];
      for (var i = 0; i < types.length; i++) {
        var v = valueOf(100000, types[i]);
        if (v > bestVal) { bestVal = v; bestType = types[i]; }
      }
      var crossValue = 0, crossType = 'debit';
      if (info.gap > 0) {
        var cand = -1;
        for (var t = 0; t < types.length; t++) {
          var cv = valueOf(info.gap, types[t]);
          if (cv > cand) { cand = cv; crossType = types[t]; }
        }
        crossValue = cand;
      }
      return {
        salary: num(salary),
        threshold: info.threshold,
        used: info.used,
        gap: info.gap,
        deduction: info.deduction,
        baseCap: info.baseCap,
        additional: info.additional,
        cappedTotal: info.cappedTotal,
        marginalRate: rate,
        nextValue: bestVal,
        nextType: bestType,
        crossValue: crossValue,
        crossType: crossType
      };
    }

    var cardA = cardAdvice(a.salary, a.cards, best.aChildren, best.a.marginalRate);
    var cardB = cardAdvice(b.salary, b.cards, best.bChildren, best.b.marginalRate);

    // ---- 절세 차액 (최적 vs 몰아주기) ----
    var compare = {
      best: best.total,
      allA: allA.total,
      allB: allB.total,
      vsAllA: allA.total - best.total,
      vsAllB: allB.total - best.total
    };

    // 카드 조언: 다음 1만원의 가치가 큰 쪽
    var cardWinner = null;
    if (cardA.nextValue > cardB.nextValue) cardWinner = 'a';
    else if (cardB.nextValue > cardA.nextValue) cardWinner = 'b';
    else if (cardA.nextValue === cardB.nextValue) cardWinner = 'same';

    var warnings = [];
    if (best.a.specialWasted > 0) warnings.push('A의 세액공제 ' + Math.round(best.a.specialWasted).toLocaleString('ko-KR') + '원은 산출세액을 넘어 실제로 돌려받지 못합니다. 자녀·의료비 공제를 B에게 옮기는 편이 낫습니다.');
    if (best.b.specialWasted > 0) warnings.push('B의 세액공제 ' + Math.round(best.b.specialWasted).toLocaleString('ko-KR') + '원은 산출세액을 넘어 실제로 돌려받지 못합니다. 자녀·의료비 공제를 A에게 옮기는 편이 낫습니다.');
    if (nYoung > 0) warnings.push('9세 미만 자녀 ' + nYoung + '명은 인적공제 150만원만 되고 자녀세액공제는 없습니다(2026년 귀속 기준 9세 이상).');
    if (num(med.general) > 0 && medA.generalCapped) warnings.push('일반 의료비는 700만원까지만 공제됩니다. 초과분은 공제되지 않습니다.');
    if ((num(med.general) + num(med.unlimited) + num(med.premature) + num(med.infertility)) > 0) warnings.push('의료비는 각자 총급여의 3%(A ' + Math.round(medA.threshold).toLocaleString('ko-KR') + '원, B ' + Math.round(medB.threshold).toLocaleString('ko-KR') + '원)을 넘는 금액부터 공제됩니다.');
    if (cardA.cappedTotal) warnings.push('A는 카드 소득공제 한도를 모두 채웠습니다. 남은 12월 지출은 전통시장·대중교통에서만 추가 공제됩니다.');
    if (cardB.cappedTotal) warnings.push('B는 카드 소득공제 한도를 모두 채웠습니다. 남은 12월 지출은 전통시장·대중교통에서만 추가 공제됩니다.');
    warnings.push('카드 사용액은 원칙적으로 쓴 사람의 공제로 들어갑니다. 배우자 총급여가 500만원 이하(소득금액 100만원 이하)면 배우자 카드 사용분을 한쪽으로 합칠 수 있습니다.');
    warnings.push('연금저축·IRP·보장성보험료·월세 세액공제를 받고 있다면 결정세액이 줄어 자녀·의료비 세액공제가 일부 소멸할 수 있습니다. 금액이 크면 그만큼 배분 효과도 작아집니다.');
    warnings.push('2026년 8월 3일 발표된 세제개편안(출산·입양 세액공제 개편 등)은 국회 심의 중입니다. 이 계산은 2026년 11월 현재 시행 중인 법령 기준입니다.');

    return {
      ok: true,
      best: best,
      allA: allA,
      allB: allB,
      compare: compare,
      items: {
        children: {
          side: best.combo.kA + best.combo.jA > 0 ? 'a' : 'b',
          aCount: best.aChildren,
          bCount: best.bChildren,
          delta: childAlt.delta,
          altSide: childAlt.side,
          childCreditA: childCredit(best.combo.kA),
          childCreditB: childCredit(nAged - best.combo.kA),
          birthTo: best.combo.birthTo
        },
        deps: {
          side: best.combo.dA > 0 ? 'a' : 'b',
          aCount: best.combo.dA,
          bCount: nDeps - best.combo.dA,
          delta: depAlt.delta,
          altSide: depAlt.side
        },
        medical: {
          side: best.combo.medTo,
          delta: medAlt.delta,
          altSide: medAlt.side,
          creditA: medA.credit,
          creditB: medB.credit,
          detailA: medA,
          detailB: medB
        }
      },
      cards: { a: cardA, b: cardB, winner: cardWinner },
      birthAmount: birthAmount,
      spouseDep: { a: aSpouseDep, b: bSpouseDep },
      warnings: warnings
    };
  }

  return {
    compute: compute,
    medicalCredit: medicalCredit,
    cardDeduction: cardDeduction,
    childCredit: childCredit,
    birthCreditAmount: birthCreditAmount,
    laborIncomeDeduction: laborIncomeDeduction,
    earnedIncome: earnedIncome,
    laborTaxCredit: laborTaxCredit,
    taxFromBase: taxFromBase,
    profile: profile,
    CONST: {
      PERSONAL_BASE: PERSONAL_BASE,
      SENIOR_EXTRA: SENIOR_EXTRA,
      DISABLED_EXTRA: DISABLED_EXTRA,
      PENSION_RATE: PENSION_RATE,
      PENSION_CAP: PENSION_CAP,
      MED_GENERAL_CAP: MED_GENERAL_CAP,
      BRACKETS: BRACKETS
    }
  };
});
