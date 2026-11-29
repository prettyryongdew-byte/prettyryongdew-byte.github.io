/* 부업·블로그 소득 건강보험료 자가진단 엔진 (2026년 기준)
 *
 * 근거
 *  - 국민건강보험법 시행규칙 [별표 1의2] (개정 2025. 4. 23.) 피부양자 소득·재산요건
 *      1. 소득요건(모두 충족)
 *         가. 시행령 §41① 각 호 소득(이자·배당·사업·근로·연금·기타) 합계 연 2,000만원 이하
 *         나. 사업소득이 없을 것. 다만 사업자등록이 없거나 장애인·국가유공·보훈보상대상자이고
 *             사업소득 합계가 연 500만원 이하이면 사업소득이 없는 것으로 봄
 *             (사업자등록이 없어도 주택임대소득이 있으면 이 예외를 쓰지 못함)
 *      2. 재산요건(어느 하나)
 *         가. 5.4억원 이하 / 5.4억원 초과~9억원 이하이면서 소득 합계 연 1,000만원 이하
 *         나. 형제·자매는 재산세 과세표준 1.8억원 이하
 *  - 국민건강보험법 §71①, 시행령 §41④(2,000만원 공제), 시행규칙 §44①② (소득 산정·평가)
 *      · 보수 외 소득월액 = {(연간 보수 외 소득 - 2,000만원) × 1/12}을 소득 구성비로 안분한 뒤
 *        이자·배당·사업·기타는 전액, 근로·연금은 50%를 적용해 합산
 *      · 이자·배당(소득세법 §14③6호)이 1,000만원 이하이면 합산하지 않음
 *  - 2026년 요율: 건강보험료율 7.19%(보건복지부 2025.8.28. 건정심 의결),
 *    장기요양보험료율 0.9448%(2025.11.4. 장기요양위원회 의결, 건강보험료의 13.14%)
 *  - 2026년 월 보험료 상한 4,591,740원(보수 외 소득월액보험료), 최저보험료 20,160원
 *  - 국고금관리법 §47: 보험료는 10원 미만 절사
 * 2026-11-29 작성.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.HC = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ---- 상수 ----
  var L = {
    RATE: 0.0719,              // 2026 건강보험료율
    LTC_RATE: 0.009448,         // 2026 장기요양보험료율 0.9448%(소득 대비)
    DEP_INCOME: 20000000,      // 피부양자 소득 합계 기준
    DEP_SIDE: 5000000,         // 사업자등록 없을 때 사업소득 허용선
    DEP_PROP: 540000000,       // 재산세 과세표준 기본 기준
    DEP_PROP_HIGH: 900000000,  // 재산 상한
    DEP_PROP_HIGH_INCOME: 10000000, // 5.4억 초과~9억 이하일 때 소득 기준
    DEP_SIBLING_PROP: 180000000,    // 형제·자매 재산 기준
    EXTRA_INCOME: 20000000,    // 보수 외 소득 공제액
    FIN_EXEMPT: 10000000,      // 이자·배당 1,000만원 이하 합산 제외
    CAP: 4591740,              // 2026 월 보험료 상한(보수 외 소득월액보험료)
    REG_MIN: 20160,            // 2026 최저보험료(월)
    MAX_INPUT: 10000000000     // 입력 상한(100억원)
  };
  L.LTC_RATIO = L.LTC_RATE / L.RATE;                 // 0.1314047287...
  L.REG_MIN_BASE = L.REG_MIN / L.RATE;               // 시행규칙 §44③ 하한 소득월액(280,389원)

  // ---- 숫자 처리 ----
  function num(v) {
    if (v === null || v === undefined || v === '') return 0;
    var n = Number(String(v).replace(/[,\s원]/g, ''));
    return isFinite(n) ? n : 0;
  }
  function clamp0(v) { return Math.max(0, num(v)); }
  function floorWon(n) { return Math.floor(n + 1e-6); }   // 1원 미만 절사(부동소수 오차 보정)
  function floor10(n) { return Math.floor((n + 1e-6) / 10) * 10; } // 10원 미만 절사
  function sum(a) { var t = 0, i; for (i = 0; i < a.length; i++) t += a[i]; return t; }

  // ---- 입력 정리 ----
  function normalize(raw) {
    raw = raw || {};
    return {
      business: clamp0(raw.business),      // 사업소득금액(필요경비 차감 후)
      rental: clamp0(raw.rental),          // 주택임대소득
      other: clamp0(raw.other),            // 기타소득(원고료·강연료 등)
      work: clamp0(raw.work),              // 근로소득(근로소득공제 전)
      interest: clamp0(raw.interest),      // 이자소득
      dividend: clamp0(raw.dividend),      // 배당소득
      pension: clamp0(raw.pension),        // 연금소득(공적연금은 받은 금액 전부)
      property: clamp0(raw.property),      // 재산세 과세표준 합
      hasBusinessReg: !!raw.hasBusinessReg,
      relation: raw.relation === 'sibling' ? 'sibling' : 'family',
      salary: clamp0(raw.salary)           // 월 보수(급여) — 직장인 모드 선택 입력
    };
  }

  function incomeParts(d) {
    return {
      business: d.business,
      rental: d.rental,
      other: d.other,
      work: d.work,
      interest: d.interest,
      dividend: d.dividend,
      pension: d.pension
    };
  }

  // ---- ① 피부양자 판정 ----
  function dependent(raw) {
    var d = normalize(raw);
    var p = incomeParts(d);
    var incomeSum = sum([p.business, p.rental, p.other, p.work, p.interest, p.dividend, p.pension]);
    var finSum = p.interest + p.dividend;
    var sideTotal = p.business + p.rental;

    // 소득요건 가목: 합계 2,000만원 이하
    var incomePass = incomeSum <= L.DEP_INCOME;

    // 소득요건 나목: 사업소득이 없을 것(+예외)
    var sidePass, sideReason;
    if (sideTotal === 0) {
      sidePass = true;
      sideReason = '사업소득 없음';
    } else if (d.hasBusinessReg) {
      sidePass = false;
      sideReason = '사업자등록이 있으면 사업소득은 1원이라도 있을 수 없습니다';
    } else if (p.rental > 0) {
      sidePass = false;
      sideReason = '주택임대소득은 사업자등록이 없어도 예외(500만원)를 쓸 수 없습니다';
    } else if (p.business <= L.DEP_SIDE) {
      sidePass = true;
      sideReason = '사업자등록 없음 + 사업소득 연 500만원 이하';
    } else {
      sidePass = false;
      sideReason = '사업자등록 없이 사업소득이 연 500만원을 넘었습니다';
    }

    // 재산요건
    var propBand, propPass, propReason;
    if (d.relation === 'sibling') {
      propPass = d.property <= L.DEP_SIBLING_PROP;
      propBand = propPass ? 'sibling-ok' : 'sibling-over';
      propReason = propPass
        ? '형제·자매 재산 기준(1.8억원) 이하'
        : '형제·자매 재산 기준(재산세 과세표준 1.8억원)을 넘었습니다';
    } else if (d.property <= L.DEP_PROP) {
      propPass = true;
      propBand = 'low';
      propReason = '재산세 과세표준 5.4억원 이하';
    } else if (d.property <= L.DEP_PROP_HIGH) {
      propBand = 'mid';
      if (incomeSum <= L.DEP_PROP_HIGH_INCOME) {
        propPass = true;
        propReason = '5.4억원 초과~9억원 이하 + 소득 1,000만원 이하';
      } else {
        propPass = false;
        propReason = '재산이 5.4억원을 넘어 소득이 연 1,000만원 이하여야 합니다';
      }
    } else {
      propPass = false;
      propBand = 'high';
      propReason = '재산세 과세표준이 9억원을 넘으면 소득과 관계없이 탈락입니다';
    }

    var verdict = (incomePass && sidePass && propPass) ? 'keep' : 'lose';

    var reasons = [];
    reasons.push({ code: 'income', pass: incomePass,
      text: incomePass
        ? '소득 합계 ' + incomeSum + '원 — 기준(2,000만원) 이하'
        : '소득 합계 ' + incomeSum + '원 — 기준(2,000만원)을 ' + (incomeSum - L.DEP_INCOME) + '원 넘었습니다' });
    reasons.push({ code: 'side', pass: sidePass, text: sideReason });
    reasons.push({ code: 'property', pass: propPass, text: propReason });

    // 재산 5.4억 초과 구간에서는 소득 한도가 1,000만원으로 낮아진다
    var incomeCap = (d.relation === 'family' && propBand === 'mid')
      ? L.DEP_PROP_HIGH_INCOME : L.DEP_INCOME;

    // 이자·배당 1,000만원 이하 미합산 단서(소득월액 조문)를 피부양자 판정에 적용할 경우
    var finExclusionMatters = finSum > 0 && finSum <= L.FIN_EXEMPT && incomeSum > incomeCap
      && (incomeSum - finSum) <= incomeCap;

    var sideHeadroom = 0;
    if (!d.hasBusinessReg && p.rental === 0) sideHeadroom = Math.max(0, L.DEP_SIDE - p.business);

    return {
      verdict: verdict,
      incomeSum: incomeSum,
      finSum: finSum,
      sideTotal: sideTotal,
      incomePass: incomePass,
      sidePass: sidePass,
      propPass: propPass,
      reasons: reasons,
      incomeCap: incomeCap,
      incomeHeadroom: incomeCap - incomeSum,
      sideHeadroom: sideHeadroom,
      propBand: propBand,
      property: d.property,
      finExclusionMatters: finExclusionMatters,
      parts: p,
      regional: regionalAfterLoss(incomeSum)
    };
  }

  // 피부양자에서 탈락해 지역가입자가 될 때의 소득분 보험료(재산분·경감 제외)
  function regionalAfterLoss(annualIncome) {
    var monthly = clamp0(annualIncome) / 12;
    var incomeBase = monthly > 280000 ? monthly : L.REG_MIN_BASE;
    var health = floor10(incomeBase * L.RATE);
    var ltc = floorWon(health * L.LTC_RATIO);
    var byIncome = health + ltc;
    return {
      incomeBase: floorWon(incomeBase),
      health: health,
      ltc: ltc,
      byIncome: byIncome,
      monthlyMin: Math.max(L.REG_MIN, byIncome),
      incomeBasedWins: byIncome > L.REG_MIN
    };
  }

  // ---- ② 직장가입자 보수 외 소득월액보험료 ----
  function employee(raw) {
    var d = normalize(raw);
    var p = incomeParts(d);
    var finSum = p.interest + p.dividend;
    var finExcluded = finSum > 0 && finSum <= L.FIN_EXEMPT;   // 1,000만원 이하면 합산 제외
    var finIncluded = finExcluded ? 0 : finSum;

    var full = p.business + p.rental + p.other + finIncluded; // 평가율 100%
    var half = p.work + p.pension;                            // 평가율 50%
    var base = full + half;                                   // 연간 보수 외 소득

    var target = base > L.EXTRA_INCOME;
    var excessAnnual = target ? base - L.EXTRA_INCOME : 0;
    var monthlyExcess = excessAnnual / 12;

    var incomeMonth = 0;
    if (target) {
      incomeMonth = (base > 0)
        ? monthlyExcess * (full / base) + monthlyExcess * (half / base) * 0.5
        : 0;
    }
    incomeMonth = floorWon(incomeMonth);

    var rawHealth = incomeMonth * L.RATE;
    var capped = rawHealth > L.CAP;
    var health = capped ? L.CAP : floor10(rawHealth);
    var ltc = floorWon(health * L.LTC_RATIO);

    // 급여(보수월액) 쪽 본인부담 — 참고용
    var salary = d.salary;
    var salaryHealth = salary > 0 ? floor10(salary * L.RATE / 2) : 0;
    var salaryLtc = salary > 0 ? floorWon(salaryHealth * L.LTC_RATIO) : 0;

    return {
      parts: p,
      finSum: finSum,
      finExcluded: finExcluded,
      finIncluded: finIncluded,
      full: full,
      half: half,
      base: base,
      target: target,
      excessAnnual: excessAnnual,
      monthlyExcess: floorWon(monthlyExcess),
      incomeMonth: incomeMonth,
      healthMonth: health,
      ltcMonth: ltc,
      totalMonth: health + ltc,
      totalYear: (health + ltc) * 12,
      capped: capped,
      salary: salary,
      salaryHealth: salaryHealth,
      salaryLtc: salaryLtc,
      salaryTotal: salaryHealth + salaryLtc,
      grandTotalMonth: salaryHealth + salaryLtc + health + ltc,
      // 2,000만원을 넘긴 100만원당 월 부담(참고)
      per100: (function () {
        var m = 1000000 / 12;
        return {
          full: floor10(m * L.RATE) + floorWon(floor10(m * L.RATE) * L.LTC_RATIO),
          half: floor10(m * L.RATE / 2) + floorWon(floor10(m * L.RATE / 2) * L.LTC_RATIO)
        };
      })()
    };
  }

  // ---- 입력 검증 ----
  function validate(raw) {
    raw = raw || {};
    var errs = [];
    var keys = ['business', 'rental', 'other', 'work', 'interest', 'dividend', 'pension', 'property', 'salary'];
    var labels = {
      business: '사업소득', rental: '주택임대소득', other: '기타소득', work: '근로소득',
      interest: '이자소득', dividend: '배당소득', pension: '연금소득',
      property: '재산세 과세표준', salary: '월 급여'
    };
    var i, k, v, s;
    for (i = 0; i < keys.length; i++) {
      k = keys[i];
      v = raw[k];
      if (v === null || v === undefined || v === '') continue;
      s = String(v).replace(/[,\s원]/g, '');
      if (s === '') continue;
      if (!/^[0-9]+$/.test(s)) { errs.push(labels[k] + '은(는) 숫자로만 입력해 주세요.'); continue; }
      if (Number(s) > L.MAX_INPUT) errs.push(labels[k] + '이(가) 너무 큽니다. 만원 단위로 다시 확인해 주세요.');
    }
    if (num(raw.property) > 0 && num(raw.property) < 1000000 && num(raw.property) !== 0) {
      // 재산세 과세표준은 보통 1,000만원 이상 — 단위 착오(원/만원) 방지용 안내
      errs.push('재산세 과세표준이 100만원 미만입니다. 값을 다시 확인해 주세요.');
    }
    return errs;
  }

  // ---- 종합 ----
  function analyze(raw, mode) {
    var dep = dependent(raw);
    var emp = employee(raw);
    var warnings = [];
    var d = normalize(raw);

    if (mode !== 'employee') {
      if (dep.verdict === 'lose') {
        warnings.push({ level: 'bad', text: '지금 입력한 소득·재산이면 피부양자 자격 요건을 채우지 못합니다. 공단은 소득 자료로 판정하므로 실제 상실 시점은 다를 수 있습니다.' });
      }
      if (dep.finExclusionMatters) {
        warnings.push({ level: 'warn', text: '이자·배당이 연 1,000만원 이하입니다. 이 단서를 피부양자 판정에도 적용하는지는 법령에 명시가 없어, 적용하면 판정이 달라질 수 있습니다. 공단(1577-1000)에 확인하세요.' });
      }
      if (!d.hasBusinessReg && dep.parts.business > 0) {
        warnings.push({ level: 'info', text: '사업자등록 없이 사업소득이 잡히면 연 500만원까지만 인정됩니다. 500만원을 넘길 것 같으면 사업자등록과 지역가입자 전환을 함께 검토하세요.' });
      }
      if (d.hasBusinessReg && dep.sideTotal > 0) {
        warnings.push({ level: 'warn', text: '사업자등록이 있으면 사업소득이 1원이라도 발생한 해에 피부양자 자격이 상실됩니다(주택임대소득 포함).' });
      }
    }

    if (mode !== 'dependent') {
      if (emp.finExcluded && emp.finSum > 0) {
        warnings.push({ level: 'info', text: '이자·배당 ' + emp.finSum + '원은 1,000만원 이하라 보험료 산정에서 빠졌습니다. 1,000만원을 넘으면 전액이 다시 들어갑니다.' });
      }
      if (emp.capped) {
        warnings.push({ level: 'warn', text: '계산된 보험료가 2026년 월 상한(4,591,740원)을 넘어 상한으로 잘랐습니다.' });
      }
      if (emp.target) {
        warnings.push({ level: 'info', text: '이 보험료는 회사와 나누지 않고 가입자가 전액 부담합니다. 11~12월분은 전년도 소득, 1~10월분은 전전년도 소득으로 부과됩니다.' });
      }
    }

    return { dependent: dep, employee: emp, warnings: warnings };
  }

  return {
    L: L,
    num: num,
    floorWon: floorWon,
    floor10: floor10,
    normalize: normalize,
    dependent: dependent,
    employee: employee,
    regionalAfterLoss: regionalAfterLoss,
    validate: validate,
    analyze: analyze
  };
});
