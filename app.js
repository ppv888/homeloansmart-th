// ศูนย์รวมลิงก์สร้างรายได้ของทีม Gemini — HomeLoanSmart TH
window.HOMELOAN_CONFIG = {
  brand: "HomeLoanSmart TH",
  lastUpdated: "2026-11-28",
  gumroad: {
    enabled: false,
    priceTHB: 199,
    checkoutUrl: ""
  },
  affiliate: {
    enabled: false,
    refinanceCompare: "",
    homeInsurance: ""
  }
};

// HomeLoanSmart TH — Vanilla JS Engine (360-Month Amortization + Refinance vs Retention + Affordability DSR)
(() => {
  "use strict";

  const fmtTHB = (n) =>
    new Intl.NumberFormat("th-TH", { maximumFractionDigits: 0 }).format(Math.round(Number(n) || 0));

  function pmt(principal, annualRatePct, months) {
    if (principal <= 0 || months <= 0) return 0;
    const r = (annualRatePct / 100) / 12;
    if (r === 0) return principal / months;
    return (principal * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1);
  }

  function pvFromPmt(monthlyPay, annualRatePct, months) {
    if (monthlyPay <= 0 || months <= 0) return 0;
    const r = (annualRatePct / 100) / 12;
    if (r === 0) return monthlyPay * months;
    return monthlyPay * ((Math.pow(1 + r, months) - 1) / (r * Math.pow(1 + r, months)));
  }

  function simulateMortgage(principal, annualRatePct, years, extraMonthly, extraAnnualBonus) {
    const totalMonths = Math.max(1, Math.round(years * 12));
    const r = (annualRatePct / 100) / 12;
    const basePayment = pmt(principal, annualRatePct, totalMonths);

    let bal = principal;
    let totalInterest = 0;
    let months = 0;
    const yearly = [];
    let yrInterest = 0;
    let yrPrincipal = 0;

    while (bal > 0.5 && months < 600) {
      months += 1;
      const interest = bal * r;
      let pay = basePayment + extraMonthly;
      if (months % 12 === 0 && extraAnnualBonus > 0) pay += extraAnnualBonus;
      if (pay <= interest) {
        return { basePayment, totalInterest: Infinity, months: 600, yearly: [], invalid: true };
      }
      let prin = pay - interest;
      if (prin > bal) prin = bal;
      bal = Math.max(0, bal - prin);
      totalInterest += interest;
      yrInterest += interest;
      yrPrincipal += prin;

      if (months % 12 === 0 || bal <= 0.5) {
        yearly.push({
          year: Math.ceil(months / 12),
          principalPaid: yrPrincipal,
          interestPaid: yrInterest,
          endingBalance: bal
        });
        yrInterest = 0;
        yrPrincipal = 0;
      }
    }

    return { basePayment, totalInterest, months, yearly, invalid: false };
  }

  function simulate36Months(principal, annualRatePct, monthlyPayment) {
    const r = (annualRatePct / 100) / 12;
    let bal = principal;
    let totalInterest = 0;
    for (let m = 1; m <= 36 && bal > 0.5; m++) {
      const interest = bal * r;
      const prin = Math.min(bal, Math.max(0, monthlyPayment - interest));
      bal = Math.max(0, bal - prin);
      totalInterest += interest;
    }
    return { totalInterest, endingBalance: bal };
  }

  function fmtMonths(m) {
    const y = Math.floor(m / 12);
    const rem = m % 12;
    if (y === 0) return `${rem} เดือน`;
    if (rem === 0) return `${y} ปี`;
    return `${y} ปี ${rem} เดือน`;
  }

  // 1. Responsive Navbar
  function initNavbar() {
    const header = document.querySelector(".site-header");
    const inner = document.querySelector(".header-inner");
    const menu = document.getElementById("site-menu");
    const btn = document.querySelector(".menu-button");
    if (!header || !inner || !menu || !btn) return;

    const nativePopover = Object.hasOwn(HTMLElement.prototype, "popover");
    if (!nativePopover) {
      btn.addEventListener("click", () => menu.classList.toggle(":popover-open"));
    }

    let lastW = 0;
    const measure = () => {
      const w = header.clientWidth;
      const wasWide = header.classList.contains("is-wide");
      if (!wasWide && w <= lastW && lastW > 0) return;
      lastW = w;

      const wasOpen = nativePopover ? menu.matches(":popover-open") : menu.classList.contains(":popover-open");
      header.classList.add("is-measuring", "is-wide");
      menu.removeAttribute("popover");
      const fits = inner.scrollWidth <= inner.clientWidth + 1;
      header.classList.toggle("is-wide", fits);

      if (!fits) {
        menu.setAttribute("popover", "auto");
        if (wasOpen && nativePopover) {
          try { menu.showPopover(); } catch (_) {}
        }
      } else {
        menu.classList.remove(":popover-open");
      }
      requestAnimationFrame(() => header.classList.remove("is-measuring"));
    };

    const ro = new ResizeObserver(measure);
    ro.observe(header);
    ro.observe(menu);
    measure();
  }

  // 2. Accessible Validation Sync
  function initValidationSync() {
    const supportsUserInvalid = CSS.supports("selector(:user-invalid)");
    const dirtyState = new WeakMap();
    const flagged = new WeakSet();
    const announced = new WeakSet();

    const announcer = document.createElement("div");
    announcer.setAttribute("aria-live", "polite");
    announcer.className = "visually-hidden";
    document.body.append(announcer);
    let timer;
    let announcedField;

    const linkError = (el, shown) => {
      const errorId = el.dataset?.error;
      if (!errorId) return;
      const ids = (el.getAttribute("aria-describedby") || "").split(/\s+/).filter((id) => id && id !== errorId);
      if (shown) ids.push(errorId);
      if (ids.length) el.setAttribute("aria-describedby", ids.join(" "));
      else el.removeAttribute("aria-describedby");
    };

    const syncAria = (el, announce = false) => {
      if (!el?.matches?.("input, select")) return;
      let invalid = false;
      if (supportsUserInvalid) {
        invalid = el.matches(":user-invalid");
      } else {
        const st = dirtyState.get(el);
        invalid = Boolean(st?.hasBlurred && st?.hasInteracted && !el.validity.valid);
        el.classList.toggle("user-invalid-fallback", invalid);
      }
      if (invalid) {
        if (announce && !announced.has(el)) {
          const err = document.getElementById(el.dataset?.error || "");
          if (err) {
            clearTimeout(timer);
            announcer.textContent = "";
            announcedField = el;
            timer = setTimeout(() => { announcer.textContent = err.textContent.trim(); }, 450);
          }
          announced.add(el);
        }
        el.setAttribute("aria-invalid", "true");
        linkError(el, true);
        flagged.add(el);
      } else if (flagged.has(el) || el.getAttribute("aria-invalid") !== "true") {
        el.setAttribute("aria-invalid", "false");
        linkError(el, false);
        flagged.delete(el);
        announced.delete(el);
        if (announcedField === el) {
          clearTimeout(timer);
          announcer.textContent = "";
        }
      }
    };

    document.querySelectorAll("input, select").forEach((el) => syncAria(el));
    document.addEventListener("blur", (e) => {
      const st = dirtyState.get(e.target) || { hasInteracted: false, hasBlurred: false };
      st.hasBlurred = true;
      dirtyState.set(e.target, st);
      syncAria(e.target, true);
    }, true);
    document.addEventListener("input", (e) => {
      const st = dirtyState.get(e.target) || { hasInteracted: false, hasBlurred: false };
      st.hasInteracted = true;
      dirtyState.set(e.target, st);
      if (e.target.hasAttribute?.("aria-invalid")) syncAria(e.target);
    });
  }

  // 3. Mortgage & Extra Payment Simulator
  function initMortgageApp() {
    const form = document.getElementById("mortgage-form");
    if (!form) return;

    const getVal = (id) => Math.max(0, Number(document.getElementById(id)?.value) || 0);

    const render = () => {
      const loan = getVal("loan-amount");
      const rate = getVal("loan-rate");
      const years = Math.min(40, Math.max(1, getVal("loan-years")));
      const extraM = getVal("extra-monthly");
      const extraY = getVal("extra-yearly");

      const base = simulateMortgage(loan, rate, years, 0, 0);
      const fast = simulateMortgage(loan, rate, years, extraM, extraY);

      const savedInterest = Math.max(0, base.totalInterest - fast.totalInterest);
      const savedMonths = Math.max(0, base.months - fast.months);

      document.getElementById("out-pmt").textContent = `${fmtTHB(base.basePayment)} บ./ด.`;
      document.getElementById("out-base-int").textContent = `${fmtTHB(base.totalInterest)} บ.`;
      document.getElementById("out-fast-int").textContent = `${fmtTHB(fast.totalInterest)} บ.`;
      document.getElementById("out-saved-int").textContent = `${fmtTHB(savedInterest)} บ.`;
      document.getElementById("out-saved-time").textContent = savedMonths > 0 ? `เร็วขึ้น ${fmtMonths(savedMonths)}` : "เท่าเดิม";
      document.getElementById("out-total-time").textContent = fmtMonths(fast.months);

      renderComparisonSvg(base.totalInterest, fast.totalInterest, loan);

      const tbody = document.getElementById("amort-tbody");
      tbody.innerHTML = fast.yearly
        .map(
          (y) => `<tr>
            <th>ปีที่ ${y.year}</th>
            <td class="num">${fmtTHB(y.principalPaid)}</td>
            <td class="num">${fmtTHB(y.interestPaid)}</td>
            <td class="num">${fmtTHB(y.endingBalance)}</td>
          </tr>`
        )
        .join("");
    };

    form.addEventListener("input", render);
    document.getElementById("preset-3m")?.addEventListener("click", () => {
      document.getElementById("loan-amount").value = 3000000;
      document.getElementById("loan-rate").value = 4.5;
      document.getElementById("loan-years").value = 30;
      document.getElementById("extra-monthly").value = 3000;
      document.getElementById("extra-yearly").value = 20000;
      render();
    });
    document.getElementById("preset-5m")?.addEventListener("click", () => {
      document.getElementById("loan-amount").value = 5000000;
      document.getElementById("loan-rate").value = 5.25;
      document.getElementById("loan-years").value = 25;
      document.getElementById("extra-monthly").value = 5000;
      document.getElementById("extra-yearly").value = 50000;
      render();
    });
    render();
  }

  function renderComparisonSvg(baseInt, fastInt, principal) {
    const svg = document.getElementById("loan-chart");
    if (!svg) return;
    const maxVal = Math.max(1, principal + baseInt);
    const w = 540;
    const h = 130;
    const barW = 360;
    const x0 = 140;

    const pW = (principal / maxVal) * barW;
    const bIntW = (baseInt / maxVal) * barW;
    const fIntW = (fastInt / maxVal) * barW;

    svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    svg.innerHTML = `
      <text x="8" y="38" font-size="12" font-weight="700" fill="var(--text)">ผ่อนตามปกติ</text>
      <rect x="${x0}" y="20" width="${pW}" height="26" rx="4" fill="var(--brand)"></rect>
      <rect x="${x0 + pW}" y="20" width="${bIntW}" height="26" rx="4" fill="var(--danger)"></rect>
      <text x="${x0 + pW + bIntW + 6}" y="38" font-size="11" fill="var(--muted)">ดอกเบี้ย ${fmtTHB(baseInt)}</text>

      <text x="8" y="88" font-size="12" font-weight="700" fill="var(--text)">ผ่อน + โปะเพิ่ม</text>
      <rect x="${x0}" y="70" width="${pW}" height="26" rx="4" fill="var(--brand)"></rect>
      <rect x="${x0 + pW}" y="70" width="${fIntW}" height="26" rx="4" fill="var(--success)"></rect>
      <text x="${x0 + pW + fIntW + 6}" y="88" font-size="11" fill="var(--success)">ดอกเบี้ย ${fmtTHB(fastInt)}</text>

      <rect x="${x0}" y="110" width="12" height="10" rx="2" fill="var(--brand)"></rect>
      <text x="${x0 + 16}" y="119" font-size="10.5" fill="var(--muted)">เงินต้น</text>
      <rect x="${x0 + 70}" y="110" width="12" height="10" rx="2" fill="var(--danger)"></rect>
      <text x="${x0 + 86}" y="119" font-size="10.5" fill="var(--muted)">ดอกเบี้ยเดิม</text>
      <rect x="${x0 + 165}" y="110" width="12" height="10" rx="2" fill="var(--success)"></rect>
      <text x="${x0 + 181}" y="119" font-size="10.5" fill="var(--muted)">ดอกเบี้ยหลังโปะ</text>
    `;
  }

  // 4. Refinance vs Retention 3-Year Break-Even Calculator
  function initRefinanceApp() {
    const form = document.getElementById("refi-form");
    if (!form) return;

    const getVal = (id) => Math.max(0, Number(document.getElementById(id)?.value) || 0);

    const render = () => {
      const bal = getVal("refi-bal");
      const payment = getVal("refi-pmt");
      const oldRate = getVal("refi-old-rate");
      const retRate = getVal("refi-ret-rate");
      const newRate = getVal("refi-new-rate");
      const regPct = getVal("refi-reg-pct");
      const appraisal = getVal("refi-appraisal");
      const otherCost = getVal("refi-other");

      const stampDuty = Math.min(bal * 0.0005, 10000);
      const regFee = bal * (regPct / 100);
      const totalRefiCost = regFee + stampDuty + appraisal + otherCost;

      const simOld = simulate36Months(bal, oldRate, payment);
      const simRet = simulate36Months(bal, retRate, payment);
      const simNew = simulate36Months(bal, newRate, payment);

      const retSavings = simOld.totalInterest - simRet.totalInterest;
      const refiGrossSavings = simOld.totalInterest - simNew.totalInterest;
      const refiNetSavings = refiGrossSavings - totalRefiCost;
      const refiVsRet = (simRet.totalInterest - simNew.totalInterest) - totalRefiCost;
      const monthlySaving = Math.max(0, (simOld.totalInterest - simNew.totalInterest) / 36);
      const breakEvenMonths = monthlySaving > 0 ? Math.ceil(totalRefiCost / monthlySaving) : 0;

      document.getElementById("rf-old-int").textContent = `${fmtTHB(simOld.totalInterest)} บ.`;
      document.getElementById("rf-ret-int").textContent = `${fmtTHB(simRet.totalInterest)} บ.`;
      document.getElementById("rf-new-int").textContent = `${fmtTHB(simNew.totalInterest)} บ.`;
      document.getElementById("rf-cost").textContent = `${fmtTHB(totalRefiCost)} บ.`;
      document.getElementById("rf-net").textContent = `${fmtTHB(refiNetSavings)} บ.`;
      document.getElementById("rf-breakeven").textContent = breakEvenMonths > 0 ? `~${breakEvenMonths} เดือน` : "-";

      const verdict = document.getElementById("rf-verdict");
      if (refiVsRet > 5000) {
        verdict.className = "verdict";
        verdict.innerHTML = `<strong>คุ้มค่าที่จะรีไฟแนนซ์ไปธนาคารใหม่!</strong>
          ประหยัดสุทธิกว่าขอลดดอกเบี้ยเดิม (Retention) ราว <strong>${fmtTHB(refiVsRet)} บาท</strong> ใน 3 ปี (หลังหักค่าใช้จ่ายย้ายแบงก์ทั้งหมด ${fmtTHB(totalRefiCost)} บาท แล้ว คืนทุนภายในประมาณ ${breakEvenMonths} เดือน)`;
      } else if (retSavings > 0) {
        verdict.className = "verdict warn";
        verdict.innerHTML = `<strong>แนะนำขอ Retention (ลดดอกเบี้ยแบงก์เดิม) คุ้มกว่า</strong>
          ประหยัดดอกเบี้ยได้ <strong>${fmtTHB(retSavings)} บาท</strong> ใน 3 ปี โดยไม่ต้องเสียค่าจดจำนองและค่าประเมิน (${fmtTHB(totalRefiCost)} บาท)`;
      } else {
        verdict.className = "verdict warn";
        verdict.innerHTML = `<strong>ส่วนต่างดอกเบี้ยยังไม่คุ้มค่าใช้จ่าย</strong> ลองเจรจาขออัตราดอกเบี้ยที่ต่ำกว่าเดิมหรือขอโปรโมชันฟรีค่าจดจำนอง`;
      }

      const tbody = document.getElementById("rf-tbody");
      tbody.innerHTML = `
        <tr>
          <th>อยู่ธนาคารเดิม (ดอกเบี้ยลอยตัว ${oldRate}%)</th>
          <td class="num">${fmtTHB(simOld.totalInterest)}</td>
          <td class="num">0</td>
          <td class="num">${fmtTHB(simOld.totalInterest)}</td>
          <td class="num">${fmtTHB(simOld.endingBalance)}</td>
        </tr>
        <tr>
          <th>ขอ Retention แบงก์เดิม (${retRate}%)</th>
          <td class="num">${fmtTHB(simRet.totalInterest)}</td>
          <td class="num">0</td>
          <td class="num">${fmtTHB(simRet.totalInterest)}</td>
          <td class="num">${fmtTHB(simRet.endingBalance)}</td>
        </tr>
        <tr>
          <th>รีไฟแนนซ์ไปแบงก์ใหม่ (${newRate}%)</th>
          <td class="num">${fmtTHB(simNew.totalInterest)}</td>
          <td class="num">${fmtTHB(totalRefiCost)}</td>
          <td class="num">${fmtTHB(simNew.totalInterest + totalRefiCost)}</td>
          <td class="num">${fmtTHB(simNew.endingBalance)}</td>
        </tr>
      `;
    };

    form.addEventListener("input", render);
    render();
  }

  // 5. Home Loan Affordability (DSR) Calculator
  function initAffordabilityApp() {
    const form = document.getElementById("afford-form");
    if (!form) return;

    const getVal = (id) => Math.max(0, Number(document.getElementById(id)?.value) || 0);

    const render = () => {
      const income = getVal("af-income");
      const debt = getVal("af-debt");
      const dsrPct = Math.min(70, Math.max(20, getVal("af-dsr")));
      const rate = Math.max(0.5, getVal("af-rate"));
      const years = Math.min(40, Math.max(5, getVal("af-years")));

      const maxTotalDebt = income * (dsrPct / 100);
      const maxHomePmt = Math.max(0, maxTotalDebt - debt);
      const maxLoan = pvFromPmt(maxHomePmt, rate, years * 12);
      // Conservative Thai bank rule of thumb: ~7,000 THB per 1M at 6-7% stress rate
      const bankStressLoan = (maxHomePmt / 7000) * 1000000;
      const perMillion = pmt(1000000, rate, years * 12);

      document.getElementById("af-max-pmt").textContent = `${fmtTHB(maxHomePmt)} บ./ด.`;
      document.getElementById("af-max-loan").textContent = `${fmtTHB(maxLoan)} บ.`;
      document.getElementById("af-stress-loan").textContent = `${fmtTHB(bankStressLoan)} บ.`;
      document.getElementById("af-per-m").textContent = `${fmtTHB(perMillion)} บ./ด.`;

      const tbody = document.getElementById("af-table-body");
      const salaries = [20000, 30000, 40000, 50000, 70000, 100000];
      tbody.innerHTML = salaries
        .map((sal) => {
          const p40 = sal * 0.4;
          const loanActual = pvFromPmt(p40, rate, years * 12);
          const loanStress = (p40 / 7000) * 1000000;
          return `<tr>
            <th>${fmtTHB(sal)} บ./ด.</th>
            <td class="num">${fmtTHB(p40)}</td>
            <td class="num">${fmtTHB(loanStress)}</td>
            <td class="num">${fmtTHB(loanActual)}</td>
          </tr>`;
        })
        .join("");
    };

    form.addEventListener("input", render);
    form.addEventListener("change", render);
    render();
  }

  // 6. Pro Pack Gumroad CTA Hydration
  function initProPack() {
    const cta = document.getElementById("gumroad-cta");
    const note = document.getElementById("gumroad-status");
    if (!cta) return;
    const cfg = window.HOMELOAN_CONFIG?.gumroad;
    if (cfg?.enabled && cfg.checkoutUrl) {
      cta.href = cfg.checkoutUrl;
      cta.textContent = `ซื้อชุดไฟล์ Excel 360 งวดบน Gumroad (${cfg.priceTHB} บาท) →`;
      cta.removeAttribute("aria-disabled");
      if (note) note.textContent = "ชำระเงินปลอดภัยผ่าน Gumroad รับไฟล์ .xlsx ดาวน์โหลดทันที";
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    initNavbar();
    initValidationSync();
    initMortgageApp();
    initRefinanceApp();
    initAffordabilityApp();
    initProPack();
  });
})();
