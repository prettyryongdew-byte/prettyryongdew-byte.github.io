/* 고향사랑기부금 세액공제·답례품·실부담 계산 엔진 (2026·2027년)
 * 근거(2026-12-26 04:00 기준, 1차 출처 확인 — 국가법령정보센터 원문)
 *  - 조세특례제한법 [시행 2027.1.1.] [법률 제22152호, 2026.12.22. 공포, 일부개정] 제58조
 *    ① 거주자가 「고향사랑 기부금에 관한 법률」에 따라 고향사랑 기부금을 지방자치단체에 기부한 경우
 *       다음 각 호의 구분에 따른 계산식에 따라 계산한 금액을 이를 지출한 해당 과세연도의
 *       종합소득산출세액에서 공제한다(소득세 기준).
 *       1호 10만원 이하: 고향사랑 기부금 × 110분의 100
 *       2호 10만원 초과 20만원 이하:
 *         가. 지방우대권역 1권역·2권역 등: 10만원 × 110분의 100 + (기부금 − 10만원) × 100분의 40
 *         나. 지방우대권역 3권역·4권역 등: 10만원 × 110분의 100 + (기부금 − 10만원) × 100분의 50
 *       3호 20만원 초과 2천만원 이하:
 *         가. 1·2권역 등: 10만원 × 110분의 100 + 10만원 × 100분의 40 + (기부금 − 20만원) × 100분의 15
 *                       (특별재난지역 선포일부터 대통령령 기간 이내 기부 시 100분의 30)
 *         나. 3권역 등: 10만원 × 110분의 100 + 10만원 × 100분의 50 + (기부금 − 20만원) × 100분의 15
 *                       (특별재난지역 30)
 *         다. 4권역 등: 10만원 × 110분의 100 + 10만원 × 100분의 50 + (기부금 − 20만원) × 100분의 25
 *                       (특별재난지역 30)
 *    ② 세액공제액은 해당 과세기간의 종합소득산출세액을 한도로 한다(초과분 이월 없음).
 *    ③ 세액공제받은 기부금·한도 초과 기부금에는 소득세법 §34②·§59의4④(기부금 소득공제)를 적용하지 않는다.
 *    ④ (신설 2026.12.22.) 둘 이상 지자체에 기부하면 그해 합계액 기준으로 제1~3항을 적용. 적용순서는 대통령령.
 *    부칙 제51조: 이 법 시행 전에 기부한 고향사랑 기부금은 종전 규정에 따른다.
 *  - 조세특례제한법 [시행 2026.9.18.] [법률 제21467호] 제58조 (2026년 기부분 — 법률 제21223호, 2025.12.23.,
 *    2026.1.1. 시행, 부칙 제13조 "이 법 시행 이후 기부하는 경우부터 적용")
 *       1호 10만원 이하: 기부금 × 110분의 100
 *       2호 10만원 초과 20만원 이하: 10만원 × 110분의 100 + (기부금 − 10만원) × 100분의 40
 *       3호 20만원 초과 2천만원 이하: 10만원 × 110분의 100 + 10만원 × 100분의 40
 *                                    + (기부금 − 20만원) × 100분의 15 (특별재난지역 30)
 *  - 지방세특례제한법 §167조의2① (법률 제21738호 2026.6.2. 시행본):
 *       소득세가 세액공제·감면되는 경우 그 공제·감면되는 금액의 100분의 10에 해당하는 개인지방소득세를 공제.
 *       부칙(법률 제12955호) 제2조: 제167조의2 제1항·제2항은 2026년 12월 31일까지 적용.
 *       → 2027년 기부분의 지방소득세 10%는 적용기한 연장(의안 2224184, 2026.12.29 본회의 예정)이 전제(가정).
 *  - 조세특례제한법 시행령 §53조의2: 법 §58①3호의 "대통령령으로 정하는 기간" = 3개월 (특별재난지역)
 *  - 고향사랑 기부금에 관한 법률 [법률 제20314호, 2025.1.1. 시행]
 *      §4① 지방자치단체는 해당 지자체의 주민이 아닌 사람에 대해서만 모금·접수(주민등록상 주소지의 시·도,
 *          시·군·구에는 기부 불가) / 개인만 기부
 *      §8③ 개인별 연간 상한액 2천만원
 *      §9① 답례품은 대통령령으로 정하는 한도를 초과하지 않는 범위에서 제공 → 시행령 §5① 기부금의 100분의 30
 *      (기부 포인트, 유효기간 5년, 해당 지역에서만 사용)
 *  - 응모 안내: 고향사랑e음 온라인 기부 결제 가능 시간 01:00~23:30(23:30~01:00 점검).
 *      2026년 귀속은 2026-12-31 23:30까지 결제 완료분. 신청만 하고 결제하지 않으면 그날 24시 신청 삭제·한도 복원.
 *  - 원 단위 처리: 소득세 세액공제액 = 원 미만 버림(10만원 → 90,909원). 지방소득세 10%를 포함한 합계는
 *      (소득세 공제액 × 1.1)을 원 미만 버림해 구하고 지방소득세 = 합계 − 소득세(10만원 → 100,000원,
 *      20만원 → 144,000원). 고향사랑e음 안내 예시(지방소득세 9,090원)처럼 각각 버리면 1원 적을 수 있다.
 * 2026-12-26 작성. 참고용 계산이며 실제 공제액은 종합소득산출세액과 국세청 연말정산 결과가 기준이다.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    var api = factory();
    root.HD = api;              // 브라우저 전역(UMD). index.html은 HD를 쓴다.
    root.HOMEDONATION = api;    // 별칭
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var C = {
    FIRST: 100000,           // 10만원 이하 구간 끝 (소득세 110분의 100)
    SECOND: 200000,          // 10만원 초과 20만원 이하 구간 끝
    ANNUAL_CAP: 20000000,    // 고향사랑 기부금에 관한 법률 §8③ — 1인 연간 2,000만원
    LOCAL_RATE: 10,          // 지방세특례제한법 §167조의2① — 소득세 세액공제액의 10%
    GIFT_RATE: 30,           // 답례품 한도 30% (법 §9①, 시행령 §5①)
    GIFT_YEARS: 5,           // 기부 포인트 유효기간 5년
    DISASTER_RATE: 30,       // 특별재난지역 20만원 초과분 30% (조특법 §58①3호)
    DISASTER_MONTHS: 3,      // 시행령 §53조의2 — 선포일부터 3개월
    FULL_NUM: 100,           // 110분의 100
    FULL_DEN: 110,
    MIN_AMOUNT: 1
  };

  // 연도·권역 선택지 — 조세특례제한법 §58① (소득세 공제율)
  var OPTIONS = {
    y2026: {
      key: 'y2026', year: 2026, region: 'all', mid: 40, high: 15, localFixed: true,
      label: '2026년 기부 (전 지역 동일)',
      short: '2026년 · 전 지역 동일',
      regionText: '전 지역 동일 — 10만~20만 원 40% · 20만 원 초과 15% (소득세 기준)',
      deadline: '2026-12-31 23:30 결제 마감'
    },
    y2027_12: {
      key: 'y2027_12', year: 2027, region: '12', mid: 40, high: 15, localFixed: false,
      label: '2027년 일반 (1·2권역 등)',
      short: '2027년 · 1·2권역 등',
      regionText: '1·2권역 — 10만~20만 원 40% · 20만 원 초과 15% (2026년과 같음)',
      deadline: '2027-01-01 01:00부터 2027년 귀속(2028년 초 정산)'
    },
    y2027_3: {
      key: 'y2027_3', year: 2027, region: '3', mid: 50, high: 15, localFixed: false,
      label: '2027년 3권역 등',
      short: '2027년 · 3권역 등',
      regionText: '3권역 — 10만~20만 원 50% · 20만 원 초과 15%',
      deadline: '2027-01-01 01:00부터 2027년 귀속(2028년 초 정산)'
    },
    y2027_4: {
      key: 'y2027_4', year: 2027, region: '4', mid: 50, high: 25, localFixed: false,
      label: '2027년 4권역 등',
      short: '2027년 · 4권역 등',
      regionText: '4권역 — 10만~20만 원 50% · 20만 원 초과 25%',
      deadline: '2027-01-01 01:00부터 2027년 귀속(2028년 초 정산)'
    }
  };
  var OPTION_ORDER = ['y2026', 'y2027_12', 'y2027_3', 'y2027_4'];

  // 참고자료: 행정안전부 고시 제2026-66호 「지방우대지수 운영 및 관리 규정」 별표(2026-11-03 시행)
  // 세액공제에 적용할 권역은 조세특례제한법 시행령으로 따로 정한다(2026-12-25 기준 미공포).
  var ZONE_HINT = {
    busan: '부산 16개 구·군 — 1권역 11곳(중구·부산진구·동래구·남구·북구·해운대구·사하구·강서구·연제구·수영구·사상구), 2권역 5곳(서구·동구·영도구·금정구·기장군), 3·4권역 없음',
    gyeongnam: '경남 18개 시·군 — 3권역 6곳(진주·사천·김해·거제·양산·창원), 4권역 12곳(통영·밀양·의령·함안·창녕·고성·남해·하동·산청·함양·거창·합천)'
  };

  // ---------- 숫자·표기 유틸 ----------
  function num(v) {
    if (v === null || v === undefined || v === '') return 0;
    var n = Number(String(v).replace(/[,\s원%]/g, ''));
    return isFinite(n) ? n : 0;
  }
  function rawNum(v) {
    if (v === null || v === undefined) return null;
    var s = String(v).replace(/[,\s원%]/g, '');
    if (s === '') return null;
    var n = Number(s);
    return isFinite(n) ? n : NaN;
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
  function won(n) {
    var v = Math.round(Number(n) || 0);
    return (v < 0 ? '−' + group(-v) : group(v)) + '원';
  }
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
  function fmtPct2(v) {
    var s = (Math.round(num(v) * 100) / 100).toFixed(2);
    return s + '%';
  }
  function signedWon(n) {
    n = Math.round(n || 0);
    if (n > 0) return '+' + group(n) + '원';
    if (n < 0) return '−' + group(-n) + '원';
    return '0원';
  }
  function signedManWon(n) {
    n = Math.round(n || 0);
    if (n > 0) return '+' + fmtManWon(n);
    if (n < 0) return '−' + fmtManWon(-n);
    return '0원';
  }

  // ---------- 검증 ----------
  function validate(raw) {
    var o = raw || {};
    var errs = [];
    if (!OPTIONS[o.option]) errs.push('연도·권역을 골라 주세요.');
    var amt = rawNum(o.amount);
    if (amt === null) errs.push('기부 금액을 넣어 주세요.');
    else if (isNaN(amt)) errs.push('기부 금액은 숫자로 넣어 주세요.');
    else if (amt < C.MIN_AMOUNT) errs.push('기부 금액은 1원 이상이어야 합니다.');
    else if (amt > C.ANNUAL_CAP) errs.push('고향사랑 기부금은 1인 연간 2,000만 원까지입니다(고향사랑 기부금에 관한 법률 §8③). 이 계산기는 2,000만 원까지만 계산합니다.');
    if (o.localMode !== undefined && o.localMode !== null && o.localMode !== 'on' && o.localMode !== 'off') errs.push('지방소득세 반영 여부를 골라 주세요.');
    var lim = rawNum(o.taxLimit);
    if (lim !== null && isNaN(lim)) errs.push('결정세액은 숫자로 넣어 주세요.');
    else if (lim !== null && lim < 0) errs.push('결정세액은 0원 이상이어야 합니다.');
    return errs;
  }

  // ---------- 핵심 계산 ----------
  // 정수 연산: 소득세 공제액 = 100000000/1100 + restNum/100 (원)
  //   → 분자 numNat = 100000000 + 11 × restNum, 분모 1100
  //   → 지방소득세 포함 합계 = 같은 분자 ÷ 1000 (소득세 공제액 × 1.1, 원 미만 버림)
  function nationalParts(amount, opt, disaster) {
    var seg1 = Math.min(amount, C.FIRST);
    var seg2 = Math.max(0, Math.min(amount, C.SECOND) - C.FIRST);
    var seg3 = Math.max(0, amount - C.SECOND);
    var rate3 = disaster ? C.DISASTER_RATE : opt.high;
    var numNat, restNum;
    if (amount <= C.FIRST) {
      numNat = amount * 1000;          // amount × 100/110 → amount×1000/1100
      restNum = 0;
    } else {
      restNum = seg2 * opt.mid + seg3 * rate3;
      numNat = 100000000 + 11 * restNum;   // 100,000 × 100/110 = 100,000,000/1100
    }
    var national = Math.floor(numNat / 1100);
    var withLocal = Math.floor(numNat / 1000);
    var seg1Credit = Math.floor(seg1 * 1000 / 1100);
    var seg2Credit = Math.floor(seg2 * opt.mid / 100);
    var seg3Credit = Math.floor(seg3 * rate3 / 100);
    return {
      seg1: seg1, seg2: seg2, seg3: seg3, rateMid: opt.mid, rate3: rate3,
      seg1Credit: seg1Credit, seg2Credit: seg2Credit, seg3Credit: seg3Credit,
      national: national,  // 한도 적용 전 소득세 세액공제액(원 미만 버림)
      withLocalTotal: withLocal
    };
  }

  // raw: { amount, option, localMode:'on'|'off', disaster:bool, taxLimit }
  function analyze(raw) {
    var o = raw || {};
    var optKey = OPTIONS[o.option] ? o.option : 'y2026';
    var opt = OPTIONS[optKey];
    var aRaw = rawNum(o.amount);
    var amount = (aRaw === null || isNaN(aRaw)) ? 0 : Math.max(0, Math.min(C.ANNUAL_CAP, Math.floor(aRaw)));
    var disaster = !!o.disaster;

    // 2026년 기부는 적용기한(2026-12-31) 안이라 지방소득세 공제가 항상 반영된다.
    var localOn = opt.localFixed ? true : (o.localMode !== 'off');
    var localForced = !!opt.localFixed;

    var P = nationalParts(amount, opt, disaster);
    var national = P.national;
    var localFull = P.withLocalTotal - P.national;   // 지방소득세 10% (연장 반영 시)

    // 종합소득산출세액 한도(간편 입력 = 결정세액)
    var limRaw = rawNum(o.taxLimit);
    var limit = (limRaw === null || isNaN(limRaw)) ? null : Math.max(0, Math.floor(limRaw));
    var capped = false, nationalUsed = national, extinguished = 0;
    if (limit !== null && limit < national) {
      capped = true;
      extinguished = national - limit;
      nationalUsed = limit;
    }
    var localUsed = 0;
    if (localOn) {
      localUsed = capped ? (Math.floor(nationalUsed * 11 / 10) - nationalUsed) : localFull;
    }
    var credit = nationalUsed + localUsed;           // 실제 세액공제 합계 (국세 + 지방세)

    var gift = Math.floor(amount * C.GIFT_RATE / 100);          // 답례품 한도 (30%)
    var outOfPocket = amount - credit - gift;                   // 실부담액
    var netGain = credit + gift - amount;                       // 순이익 (+/−)
    var effRate = amount > 0 ? (credit / amount) * 100 : 0;     // 실효 공제율
    var recoveryRate = amount > 0 ? ((credit + gift) / amount) * 100 : 0; // 답례품 포함 회수율

    return {
      optionKey: optKey, option: opt, year: opt.year, region: opt.region,
      amount: amount,
      disaster: disaster,
      localOn: localOn, localForced: localForced,
      localModeRequested: o.localMode === 'off' ? 'off' : 'on',
      seg1: P.seg1, seg2: P.seg2, seg3: P.seg3,
      rateMid: P.rateMid, rate3: P.rate3,
      seg1Credit: P.seg1Credit, seg2Credit: P.seg2Credit, seg3Credit: P.seg3Credit,
      nationalBeforeCap: national, withLocalBeforeCap: P.withLocalTotal,
      localBeforeCap: localFull,
      limit: limit, capped: capped, extinguished: extinguished,
      national: nationalUsed, local: localUsed, credit: credit,
      effectiveRatePct: effRate,
      gift: gift, giftRate: C.GIFT_RATE,
      outOfPocket: outOfPocket, netGain: netGain, recoveryRatePct: recoveryRate,
      creditBeforeCap: national + (localOn ? localFull : 0),
      // 2026년 기준으로 같은 금액·같은 조건일 때의 공제액(비교용)
      warnings: buildWarnings(opt, localOn, localForced, disaster, capped, amount)
    };
  }

  // 2026년·2027년 권역별 비교 — 같은 금액·같은 특례·같은 한도에서
  function compareAll(raw) {
    var o = raw || {};
    var rows = [];
    for (var i = 0; i < OPTION_ORDER.length; i++) {
      var k = OPTION_ORDER[i];
      // 결정세액 한도는 반영하지 않는다 — 권역별 제도상 공제액 비교가 목적
      var on = analyze({ amount: o.amount, option: k, localMode: 'on', disaster: o.disaster });
      var off = analyze({ amount: o.amount, option: k, localMode: 'off', disaster: o.disaster });
      rows.push({
        key: k, label: OPTIONS[k].label, short: OPTIONS[k].short,
        year: OPTIONS[k].year, region: OPTIONS[k].region,
        on: on, off: off,
        deltaOn: 0, deltaOff: 0
      });
    }
    var baseOn = rows[0].on.credit, baseOff = rows[0].off.credit;
    for (var j = 0; j < rows.length; j++) {
      rows[j].deltaOn = rows[j].on.credit - baseOn;
      rows[j].deltaOff = rows[j].off.credit - baseOff;
    }
    return rows;
  }

  // ---------- 비교용 단일 함수: 2026년과 같은 금액 ----------
  function creditFor(amount, optionKey, localMode, disaster) {
    return analyze({ amount: amount, option: optionKey, localMode: localMode, disaster: disaster });
  }

  // ---------- 확인할 점 ----------
  function buildWarnings(opt, localOn, localForced, disaster, capped, amount) {
    var w = [];
    if (opt.year === 2026) {
      w.push({ level: 'warn', text: '2026년 귀속은 2026년 12월 31일(목) 23시 30분까지 고향사랑e음 결제를 마쳐야 합니다. 온라인 결제 가능 시간은 매일 01:00~23:30(23:30~01:00 점검)이고, 신청만 하고 전자납부번호를 받은 뒤 결제하지 않으면 그날 24시에 신청이 삭제되고 기부 한도도 되돌아옵니다. 연말 몰림을 피해 12월 30일까지 낮 시간에 결제하는 편이 안전합니다.' });
      w.push({ level: 'info', text: '2026년 기부는 전 지역 공제율이 같습니다 — 10만 원까지 전액(소득세 110분의 100), 10만~20만 원 40%(지방소득세 포함 44%), 20만 원 초과 15%(16.5%). 2026년 12월 31일까지 결제하면 2027년 1~2월 연말정산(근로자) 또는 2027년 5월 종합소득세 신고(사업자)에 반영됩니다.' });
    } else {
      w.push({ level: 'warn', text: '2027년 1월 1일 01:00 이후 결제분부터 2027년 귀속(2028년 초 정산)입니다. 세액공제에 적용할 지방우대권역(1~4권역)은 조세특례제한법 시행령으로 정하는데 2026-12-25 기준 공포되지 않았습니다. 행정안전부 고시 제2026-66호(2026-11-03 시행) 지방우대지수 별표는 정책 전반의 참고자료라 그대로 적용된다고 단정할 수 없습니다 — 신청 전 시행령 공포를 확인하세요.' });
      w.push({ level: 'info', text: '고시 제2026-66호 별표 참고 — ' + ZONE_HINT.busan + '. ' + ZONE_HINT.gyeongnam + '. 서울 25개 자치구와 경기 24개 시 등 수도권 대부분은 1권역이고, 강원·전남광주·경북·경남의 군 지역 다수가 3·4권역입니다.' });
      if (localOn) {
        w.push({ level: 'warn', text: '지방소득세 10% 공제를 더한 55%·27.5%는 지방세특례제한법 §167조의2 적용기한(2026-12-31, 법률 제12955호 부칙 제2조)을 2029-12-31까지 늘리는 개정안(의안 2224184)이 통과·공포돼야 성립합니다. 12-21 행정안전위원회·법제사법위원회를 통과했고 12-23 본회의에서는 처리되지 않아 12-29 본회의에서 처리 예정으로 보도됐습니다(2026-12-25 기준 의결·공포 확인 안 됨). 이 계산은 연장 가정입니다 — “연장 안 됨”으로 바꾸면 소득세만 반영합니다.' });
      } else {
        w.push({ level: 'info', text: '지방소득세 10% 공제를 빼고 소득세 세액공제만 계산했습니다(적용기한 2026-12-31 종료 가정). 이 경우 10만 원 이하 구간도 공식이 110분의 100이라 10만 원 → 90,909원입니다. 지방소득세 10% 공제까지 더하면 3·4권역 10만~20만 원 55%, 4권역 20만 원 초과 27.5%가 됩니다.' });
      }
      w.push({ level: 'info', text: '2026년 12월 22일 공포된 조세특례제한법(법률 제22152호, 2027-01-01 시행) 제58조와 부칙 제51조가 기준입니다. 고향사랑 기부금에 관한 법률 개정안(의안 2223733 — 인구감소지역 주민·법인 기부, 민간 플랫폼 근거)은 12-25 기준 본회의 심의 전으로 공포되지 않아 현행처럼 개인만 기부할 수 있는 기준으로 계산했습니다.' });
    }
    if (disaster) {
      w.push({ level: 'info', text: '특별재난지역으로 선포된 지방자치단체에 선포일부터 3개월 이내(조세특례제한법 시행령 §53조의2)에 기부하면 20만 원 초과분에 30%를 공제합니다(조특법 §58①3호). 모든 권역에 똑같이 적용됩니다.' });
    }
    if (capped) {
      w.push({ level: 'warn', text: '결정세액이 소득세 세액공제액보다 적어, 한도를 넘는 금액은 공제되지 않고 사라집니다(조특법 §58② — 이월되지 않음). 결정세액은 종합소득산출세액이 아니라 세액공제를 반영한 뒤의 금액이라 간편 입력값으로는 보수적인 추정입니다. 한도는 종합소득산출세액 기준입니다.' });
    } else {
      w.push({ level: 'info', text: '세액공제는 해당 과세기간의 종합소득산출세액을 한도로 하며, 한도를 넘은 금액은 이월되지 않습니다(조특법 §58②·③). 결정세액(낼 소득세)에 입력하면 한도에 걸리는지 볼 수 있습니다. 국세청 연말정산 간소화에는 소득세 공제분만 보이고(10만 원 → 90,909원), 개인지방소득세 10%는 따로 공제됩니다.' });
    }
    w.push({ level: 'info', text: '한 과세연도에 둘 이상의 지방자치단체에 기부하면 그해 기부금 합계액을 기준으로 계산합니다(조특법 §58④ 신설). 지자체마다 10만 원 전액 공제 구간이 반복되지는 않습니다. 권역이 다른 곳에 나눠 기부할 때 어느 기부금을 높은 공제율 구간에 먼저 넣는지는 대통령령으로 정합니다. 세액공제는 기부자 본인에게만 적용되므로 부부가 각자 10만 원씩 기부하면 두 사람 모두 전액 공제 구간을 채울 수 있습니다.' });
    w.push({ level: 'info', text: '주민등록상 주소지의 시·도와 시·군·구에는 기부할 수 없고 개인만 기부할 수 있습니다(고향사랑 기부금에 관한 법률 §4①). 연간 한도는 1인 2,000만 원(§8③). 완료된 기부금은 단순 변심으로 취소·환불이 어렵습니다. 답례품은 기부금의 30% 한도 기부 포인트(§9①, 시행령 §5①)로 유효기간 5년이며 기부한 지역에서만 씁니다.' });
    if (opt.year === 2027 && amount > C.SECOND) {
      w.push({ level: 'info', text: '2027년에는 10만 원을 넘는 금액의 공제율만 권역에 따라 달라집니다. 10만 원 이하 구간은 권역과 상관없이 전액 공제(110분의 100)이고, 20만 원까지 전액 공제하는 방안은 이번 개정에 들어가지 않았습니다.' });
    }
    return w;
  }

  return {
    CONST: C,
    OPTIONS: OPTIONS,
    OPTION_ORDER: OPTION_ORDER,
    ZONE_HINT: ZONE_HINT,
    validate: validate,
    analyze: analyze,
    compareAll: compareAll,
    creditFor: creditFor,
    nationalParts: nationalParts,
    group: group,
    won: won,
    fmtManWon: fmtManWon,
    fmtPct: fmtPct,
    fmtPct2: fmtPct2,
    signedWon: signedWon,
    signedManWon: signedManWon
  };
});
