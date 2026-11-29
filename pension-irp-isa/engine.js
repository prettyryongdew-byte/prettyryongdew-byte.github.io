/* 연금저축·IRP·ISA 절세 한도 및 납입연도 전환특례 계산 엔진 (2026년 귀속)
 * 근거 법령
 *  - 소득세법 §59의3(연금계좌세액공제) [법률 제21221호, 2026.1.1. 시행]
 *     ① 연금계좌 납입액의 12%(종합소득금액 4,500만원 이하/총급여 5,500만원 이하 15%) 세액공제
 *        단서: 연금저축계좌 600만원 초과분, 연금저축 600만원 이내 + 퇴직연금 합산 900만원 초과분은 없는 것으로 함
 *     ③ ISA 만기 후 대통령령이 정하는 방법(60일 이내)으로 연금계좌에 납입한 전환금액은 그 해 연금계좌 납입액에 포함
 *     ④ 전환금액의 10% 또는 300만원 중 적은 금액을 기본 한도에 더한다
 *  - 소득세법 §61②③(세액공제 합계가 산출세액 초과 시 연금계좌세액공제를 받지 아니한 것으로 봄)
 *  - 소득세법 시행령 §118의3(한도액 초과납입금 등의 해당 연도 납입금으로의 전환 특례)
 *      [대통령령 제36737호, 2026.10.1. 시행]
 *  - 소득세법 시행령 §118의2③(ISA 계약기간 만료일부터 60일 이내), §40조의2②(연금계좌 납입한도 연 1,800만원)
 * 2026-11-29 작성. 아래 상수는 2026년 현행 법령 기준입니다.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PC = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ---- 상수 (원 단위) ----
  var L = {
    SAVINGS: 6000000,          // 연금저축계좌 세액공제 한도
    COMBINED: 9000000,         // 연금저축 + 퇴직연금(IRP·DC) 합산 세액공제 한도
    ISA_EXTRA_RATE: 0.10,      // ISA 전환금액의 10%
    ISA_EXTRA_MAX: 3000000,    // ISA 전환 추가한도 상한
    CONTRIBUTION: 18000000,    // 연금계좌 납입한도(연금저축 + 퇴직연금, 전환액 포함)
    LABOR_THRESHOLD: 55000000, // 총급여 기준
    OTHER_THRESHOLD: 45000000, // 종합소득금액 기준
    RATE_LOW: 0.15,            // 총급여 5,500만원 이하 (국세)
    RATE_HIGH: 0.12,           // 총급여 5,500만원 초과 (국세)
    LOCAL_RATE: 0.10           // 지방소득세 = 소득세의 10%
  };

  function num(v) {
    if (v === null || v === undefined || v === '') return 0;
    var n = Number(String(v).replace(/[,\s원]/g, ''));
    return isFinite(n) ? n : 0;
  }
  function won(n) { return Math.round(num(n)); }
  function clampMin0(n) { return Math.max(0, num(n)); }

  // ---- 공제율 판정 ----
  // mode: 'labor' = 근로소득만(총급여 기준), 'other' = 근로 외 종합소득 있음(종합소득금액 기준)
  function rateInfo(amount, mode) {
    var a = clampMin0(amount);
    var isLabor = mode !== 'other';
    var threshold = isLabor ? L.LABOR_THRESHOLD : L.OTHER_THRESHOLD;
    var base = a <= threshold ? L.RATE_LOW : L.RATE_HIGH;
    var effective = Math.round(base * (1 + L.LOCAL_RATE) * 10000) / 10000; // 0.165 / 0.132
    return {
      mode: isLabor ? 'labor' : 'other',
      basis: isLabor ? '총급여' : '종합소득금액',
      threshold: threshold,
      baseRate: base,               // 국세 공제율 (0.15 / 0.12)
      effectiveRate: effective,     // 지방소득세 포함 (0.165 / 0.132)
      tier: a <= threshold ? 'low' : 'high'
    };
  }

  function normalize(raw) {
    var o = raw || {};
    var mode = o.mode === 'other' ? 'other' : 'labor';
    var isaTo = o.isaTo === 'savings' ? 'savings' : 'retirement';
    return {
      income: clampMin0(o.income),
      mode: mode,
      savings: clampMin0(o.savings),
      retirement: clampMin0(o.retirement),
      carrySavings: clampMin0(o.carrySavings),
      carryRetirement: clampMin0(o.carryRetirement),
      isaTransfer: clampMin0(o.isaTransfer),
      isaTo: isaTo,
      remainingTax: (o.remainingTax === null || o.remainingTax === undefined || o.remainingTax === '')
        ? null : clampMin0(o.remainingTax)
    };
  }

  // ---- 입력 검증 ----
  function validate(raw) {
    var o = raw || {};
    var errs = [];
    function check(label, v, max) {
      if (v === null || v === undefined || v === '') return;
      var n = Number(String(v).replace(/[,\s원]/g, ''));
      if (!isFinite(n)) { errs.push(label + '에 숫자를 넣어 주세요.'); return; }
      if (n < 0) errs.push(label + '은 0원 이상이어야 합니다.');
      if (max && n > max) errs.push(label + '이 ' + (max / 100000000) + '억원을 넘습니다. 단위(만원)를 확인해 주세요.');
    }
    check('연 소득', o.income, 2000000000);
    check('연금저축 납입액', o.savings, 180000000);
    check('IRP·DC 납입액', o.retirement, 180000000);
    check('지난해 미공제액', o.carrySavings, 1000000000);
    check('지난해 미공제액', o.carryRetirement, 1000000000);
    check('ISA 전환금액', o.isaTransfer, 1000000000);
    check('남은 소득세', o.remainingTax, 1000000000);
    return errs;
  }

  // ---- 본 계산 ----
  function analyze(raw) {
    var o = normalize(raw);
    var rate = rateInfo(o.income, o.mode);

    var savingsDirect = o.savings;
    var retirementDirect = o.retirement;
    var carryS = o.carrySavings;
    var carryR = o.carryRetirement;
    var isa = o.isaTransfer;
    var isaS = o.isaTo === 'savings' ? isa : 0;
    var isaR = isa - isaS;

    var savOwn = savingsDirect + carryS;    // 내 돈(직접 납입 + 전환신청)
    var retOwn = retirementDirect + carryR;
    var savTotal = savOwn + isaS;           // ISA 전환금 포함 계좌 납입액
    var retTotal = retOwn + isaR;

    // 1) 연금저축 600만원 한도 (내 돈 우선 반영)
    var savApplied = Math.min(savTotal, L.SAVINGS);
    var savOwnApplied = Math.min(savOwn, savApplied);
    var savIsaApplied = savApplied - savOwnApplied;
    var savOwnExcess = Math.max(0, savOwn - savApplied);
    var savIsaExcess = Math.max(0, isaS - savIsaApplied);

    // 2) 합산 900만원 한도
    var combinedBase = Math.min(savApplied + retTotal, L.COMBINED);
    var retSpace = Math.max(0, combinedBase - savApplied);
    var retOwnApplied = Math.min(retOwn, retSpace);
    var retIsaApplied = Math.min(isaR, Math.max(0, retSpace - retOwnApplied));
    var retOwnExcess = Math.max(0, retOwn - retOwnApplied);
    var retIsaExcess = Math.max(0, isaR - retIsaApplied);

    var base = savApplied + retOwnApplied + retIsaApplied; // = combinedBase
    // 3) ISA 전환 추가한도 = min(전환금액의 10%, 300만원), 단 실제 납입액을 넘을 수 없음
    var isaExtra = Math.min(Math.floor(isa * L.ISA_EXTRA_RATE), L.ISA_EXTRA_MAX);
    var totalContribution = savTotal + retTotal;
    var deductible = Math.min(base + isaExtra, totalContribution);

    var ownExcess = savOwnExcess + retOwnExcess;                       // 전환특례로 살릴 수 있는 내 돈
    var isaNotDeducted = Math.max(0, totalContribution - deductible - ownExcess);

    // 4) 세액공제액
    var national = Math.round(deductible * rate.baseRate);
    var local = Math.round(national * L.LOCAL_RATE);
    var totalCredit = national + local;

    var actualNational = national;
    var unusedNational = 0;
    var unusedContribution = 0;
    if (o.remainingTax !== null) {
      actualNational = Math.min(national, o.remainingTax);
      unusedNational = national - actualNational;
      if (unusedNational > 0 && rate.baseRate > 0) {
        unusedContribution = Math.min(deductible, Math.ceil(unusedNational / rate.baseRate));
      }
    }
    var actualLocal = Math.round(actualNational * L.LOCAL_RATE);
    var actualTotal = actualNational + actualLocal;

    // 5) 남은 한도 채우기 (새 돈을 더 넣을 때)
    var contributionCapacity = Math.max(0, L.CONTRIBUTION - (savingsDirect + retirementDirect + carryS + carryR));
    var baseRoom = Math.max(0, L.COMBINED - base);
    var savingsRoomRaw = Math.max(0, L.SAVINGS - savTotal);
    var saveFill = Math.min(savingsRoomRaw, baseRoom);
    var irpFill = Math.max(0, baseRoom - saveFill);
    var totalFill = Math.min(saveFill + irpFill, contributionCapacity);
    saveFill = Math.min(saveFill, totalFill);
    irpFill = Math.min(irpFill, totalFill - saveFill);
    var usefulFill = totalFill;
    if (o.remainingTax !== null && rate.baseRate > 0) {
      usefulFill = Math.min(totalFill, Math.floor(o.remainingTax / rate.baseRate));
    }
    var isaExtraRoom = Math.max(0, L.ISA_EXTRA_MAX - isaExtra);

    // 6) 경고
    var warnings = [];
    var ownContribution = savingsDirect + retirementDirect + carryS + carryR;
    if (ownContribution > L.CONTRIBUTION) {
      warnings.push({
        level: 'bad',
        text: '연금계좌 납입한도(연 1,800만원)를 넘었습니다. 새 납입·전환 합계가 1,800만원을 넘으면 초과분은 그 해 납입으로 인정되지 않습니다.'
      });
    }
    if (savOwnExcess > 0) {
      warnings.push({
        level: 'warn',
        text: '연금저축은 600만원까지만 공제됩니다. 넘긴 ' + (savOwnExcess / 10000).toLocaleString('ko-KR') +
          '만원은 공제되지 않으니, 다음 납입부터는 IRP로 넣거나 연말 전에 납입연도 전환을 신청하세요.'
      });
    }
    if (retOwnExcess > 0) {
      warnings.push({
        level: 'warn',
        text: '연금저축·IRP 합산 900만원을 넘겨 ' + (retOwnExcess / 10000).toLocaleString('ko-KR') +
          '만원이 공제되지 않습니다. 이 금액은 다음 해로 전환 신청할 수 있습니다.'
      });
    }
    if (isa > 0 && o.isaTo === 'savings' && savTotal > L.SAVINGS) {
      warnings.push({
        level: 'warn',
        text: 'ISA 만기자금을 연금저축으로 옮기면 연금저축 600만원 한도에 먼저 걸립니다. 같은 금액을 IRP로 옮기면 공제 대상이 더 커집니다.'
      });
    }
    if (isa > 0 && isa > 300000000) {
      warnings.push({
        level: 'warn',
        text: 'ISA 전환 추가한도는 전환금액의 10%와 300만원 중 적은 금액입니다. 3,000만원을 넘겨 옮겨도 추가한도는 300만원에서 멈춥니다.'
      });
    }
    if (isa > 0) {
      warnings.push({
        level: 'info',
        text: 'ISA 추가한도는 계약기간 만료일부터 60일 이내에 연금계좌로 납입한 금액에만 적용되고, 옮긴 해에만 쓸 수 있습니다.'
      });
    }
    if (o.remainingTax === 0) {
      warnings.push({
        level: 'bad',
        text: '이 공제를 받을 소득세가 0원이면 더 넣어도 돌려받을 세금이 없습니다. 소득이 생기는 해로 미루는 편이 낫습니다.'
      });
    } else if (unusedNational > 0) {
      warnings.push({
        level: 'warn',
        text: '남은 소득세가 모자라 ' + Math.round(unusedNational).toLocaleString('ko-KR') +
          '원(국세)은 공제되지 않습니다. 이만큼의 납입액은 다음 해로 전환 신청할 수 있습니다.'
      });
    }
    if (ownExcess > 0 || unusedContribution > 0) {
      warnings.push({
        level: 'info',
        text: '공제받지 못한 납입액은 자동으로 넘어가지 않습니다. 12월 31일 전에 금융회사에 납입연도 전환을 신청해야 다음 해 납입액으로 인정됩니다.'
      });
    }

    return {
      input: o,
      rate: rate,
      accounts: {
        savingsDirect: savingsDirect,
        carrySavings: carryS,
        isaToSavings: isaS,
        savingsTotal: savTotal,
        retirementDirect: retirementDirect,
        carryRetirement: carryR,
        isaToRetirement: isaR,
        retirementTotal: retTotal,
        ownContribution: ownContribution,
        totalContribution: totalContribution
      },
      deductible: {
        savingsApplied: savApplied,
        retirementApplied: retOwnApplied + retIsaApplied,
        base: base,
        isaExtra: isaExtra,
        total: deductible
      },
      excess: {
        savings: savOwnExcess,
        retirement: retOwnExcess,
        own: ownExcess,
        isaNotDeducted: isaNotDeducted,
        national: Math.round(ownExcess * rate.baseRate),
        total: Math.round(ownExcess * rate.effectiveRate)
      },
      credit: {
        national: national,
        local: local,
        total: totalCredit,
        actualNational: actualNational,
        actualLocal: actualLocal,
        actualTotal: actualTotal,
        unusedNational: unusedNational,
        unusedContribution: unusedContribution,
        cappedByTax: o.remainingTax !== null && unusedNational > 0
      },
      fill: {
        contributionCapacity: contributionCapacity,
        savingsRoom: savingsRoomRaw,
        baseRoom: baseRoom,
        savingsFill: saveFill,
        retirementFill: irpFill,
        totalFill: totalFill,
        usefulFill: usefulFill,
        isaExtraRoom: isaExtraRoom,
        isaTransferForExtra: Math.ceil(isaExtraRoom / L.ISA_EXTRA_RATE)
      },
      carryForward: {
        available: ownExcess + unusedContribution,
        fromExcess: ownExcess,
        fromTaxShortage: unusedContribution
      },
      warnings: warnings
    };
  }

  // ---- 내년 설계: 올해 미공제액을 전환 신청했을 때 ----
  function projectNextYear(raw) {
    var o = raw || {};
    var carryS = clampMin0(o.carrySavings);
    var carryR = clampMin0(o.carryRetirement);
    var next = analyze({
      income: o.nextIncome,
      mode: o.mode,
      savings: o.nextSavings,
      retirement: o.nextRetirement,
      carrySavings: carryS,
      carryRetirement: carryR,
      isaTransfer: o.nextIsaTransfer,
      isaTo: o.isaTo,
      remainingTax: null
    });
    var without = analyze({
      income: o.nextIncome,
      mode: o.mode,
      savings: o.nextSavings,
      retirement: o.nextRetirement,
      carrySavings: 0,
      carryRetirement: 0,
      isaTransfer: o.nextIsaTransfer,
      isaTo: o.isaTo,
      remainingTax: null
    });
    return {
      next: next,
      withoutCarry: without,
      gainNational: next.credit.national - without.credit.national,
      gainTotal: next.credit.total - without.credit.total,
      carryApplied: next.deductible.total - without.deductible.total
    };
  }

  function pct(r) { return Math.round(r * 1000) / 10; }

  return {
    LIMITS: L,
    rateInfo: rateInfo,
    analyze: analyze,
    validate: validate,
    projectNextYear: projectNextYear,
    pct: pct,
    won: won
  };
});
