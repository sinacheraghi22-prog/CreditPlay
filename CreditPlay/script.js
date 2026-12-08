'use strict';

/*
 * CreditPlay - Demo 0.1
 * Educational simulator only. Values and decision thresholds are illustrative.
 */

const INITIAL_STATE = Object.freeze({
  loans: 780,
  reserves: 180,
  securities: 290,
  deposits: 1020,
  borrow: 70,
  equity: 160,
  car: 12.8
});

let state = { ...INITIAL_STATE };
let currentAssessment = null;
let toastTimer = null;
let activeBankName = 'آتیه';

const $ = (id) => document.getElementById(id);
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const formatNumber = (value) => Math.round(value).toLocaleString('fa-IR');
const formatPercent = (value) =>
  `${Number(value).toLocaleString('fa-IR', { maximumFractionDigits: 1 })}٪`;

function showToast(message) {
  const element = $('toast');
  if (!element) return;
  element.textContent = message;
  element.classList.add('show');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => element.classList.remove('show'), 2200);
}

function getTotalAssets() {
  return state.loans + state.reserves + state.securities;
}

function getTotalLiabilitiesAndEquity() {
  return state.deposits + state.borrow + state.equity;
}

function isBalanceSheetBalanced() {
  return Math.abs(getTotalAssets() - getTotalLiabilitiesAndEquity()) < 0.001;
}

function drawBarChart(canvasId, labels, values, colors) {
  const canvas = $(canvasId);
  if (!canvas) return;

  const context = canvas.getContext('2d');
  if (!context) return;

  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (!width || !height) return;

  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  context.setTransform(ratio, 0, 0, ratio, 0, 0);

  const maxValue = Math.max(1, ...values) * 1.2;
  const barWidth = Math.max(12, (width - 60) / values.length - 12);
  context.clearRect(0, 0, width, height);

  values.forEach((value, index) => {
    const barHeight = (height - 45) * value / maxValue;
    const x = 25 + index * (barWidth + 12);
    const y = height - 28 - barHeight;

    context.fillStyle = colors[index];
    context.beginPath();

    // roundRect is supported by current browsers; use rect as a fallback.
    if (typeof context.roundRect === 'function') {
      context.roundRect(x, y, barWidth, barHeight, 6);
    } else {
      context.rect(x, y, barWidth, barHeight);
    }
    context.fill();

    context.fillStyle = '#31465a';
    context.font = '11px Vazirmatn, sans-serif';
    context.textAlign = 'center';
    context.fillText(formatNumber(value), x + barWidth / 2, Math.max(12, y - 7));

    context.fillStyle = '#718091';
    context.fillText(labels[index], x + barWidth / 2, height - 7);
  });
}

function updateDashboard() {
  const totalAssets = getTotalAssets();
  const liquidityRatio = state.deposits > 0
    ? (state.reserves / state.deposits) * 100
    : 0;

  $('assets').textContent = formatNumber(totalAssets);
  $('loans').textContent = formatNumber(state.loans);
  $('car').textContent = formatPercent(state.car);
  $('deposits').textContent = formatNumber(state.deposits);
  $('borrow').textContent = formatNumber(state.borrow);
  $('equity').textContent = formatNumber(state.equity);
  $('reserves').textContent = formatNumber(state.reserves);
  $('liq').textContent = formatPercent(liquidityRatio);
  $('liqbar').style.width = `${Math.max(0, Math.min(100, liquidityRatio * 3.2))}%`;

  $('balancetable').innerHTML = `
    <tr><td>تسهیلات</td><td>${formatNumber(state.loans)}</td><td>سپرده‌ها</td><td>${formatNumber(state.deposits)}</td></tr>
    <tr><td>ذخایر و نقد</td><td>${formatNumber(state.reserves)}</td><td>بدهی بین‌بانکی/بانک مرکزی</td><td>${formatNumber(state.borrow)}</td></tr>
    <tr><td>اوراق و سایر</td><td>${formatNumber(state.securities)}</td><td>حقوق صاحبان سهام</td><td>${formatNumber(state.equity)}</td></tr>
    <tr><th>جمع دارایی‌ها</th><th>${formatNumber(totalAssets)}</th><th>جمع بدهی و سرمایه</th><th>${formatNumber(getTotalLiabilitiesAndEquity())}</th></tr>
  `;

  const balanceMessage = $('balanceStatus');
  if (balanceMessage) {
    balanceMessage.textContent = isBalanceSheetBalanced()
      ? 'ترازنامه متوازن است.'
      : 'هشدار: ترازنامه متوازن نیست.';
  }

  drawBarChart(
    'assetsChart',
    ['تسهیلات', 'ذخایر', 'اوراق'],
    [state.loans, state.reserves, state.securities],
    ['#397fa0', '#b28b48', '#7296b5']
  );

  drawBarChart(
    'portfolioChart',
    ['صنعت', 'خدمات', 'بازرگانی', 'کشاورزی'],
    [296, 218, 172, 94],
    ['#397fa0', '#7296b5', '#b28b48', '#4b927c']
  );
}

function addEvent(title, description) {
  const event = document.createElement('div');
  event.className = 'event';

  const heading = document.createElement('b');
  heading.textContent = title;

  const detail = document.createElement('small');
  detail.textContent = description;

  event.append(heading, detail);
  $('events').prepend(event);
}

function setActiveTab(tabName) {
  document.querySelectorAll('.tab').forEach((tab) => {
    const active = tab.dataset.tab === tabName;
    tab.classList.toggle('active', active);
    tab.setAttribute('aria-selected', String(active));
  });

  document.querySelectorAll('.page').forEach((page) => {
    page.classList.toggle('active', page.id === tabName);
  });

  // Repaint canvases after their parent section becomes visible.
  window.requestAnimationFrame(updateDashboard);
}

function readCreditForm() {
  return {
    customer: $('customer').value.trim(),
    sector: $('sector').value,
    amount: Number($('amount').value),
    term: Number($('term').value),
    rate: Number($('rate').value),
    risk: $('risk').value
  };
}

function validateCreditForm(data) {
  if (!data.customer) return 'نام مشتری را وارد کن.';
  if (!Number.isFinite(data.amount) || data.amount < 1 || data.amount > 300) {
    return 'مبلغ تسهیلات باید بین ۱ تا ۳۰۰ میلیارد تومان باشد.';
  }
  if (!Number.isInteger(data.term) || data.term < 3 || data.term > 60) {
    return 'مدت بازپرداخت باید عددی صحیح بین ۳ تا ۶۰ ماه باشد.';
  }
  if (!Number.isFinite(data.rate) || data.rate < 1 || data.rate > 50) {
    return 'نرخ سود باید بین ۱ تا ۵۰ درصد باشد.';
  }
  return null;
}

function assessCreditRequest() {
  const data = readCreditForm();
  const validationError = validateCreditForm(data);

  if (validationError) {
    currentAssessment = null;
    $('approve').disabled = true;
    showToast(validationError);
    return;
  }

  const scoreByRisk = { low: 82, medium: 64, high: 38 };
  const score = scoreByRisk[data.risk] ?? 0;
  const enoughLiquidity = data.amount <= state.reserves * 0.8;
  const adequateCapital = state.car >= 10;
  const approvedForDemo = score >= 60 && enoughLiquidity && adequateCapital;

  currentAssessment = { ...data, score, approvedForDemo };

  const reasons = [];
  if (!enoughLiquidity) reasons.push('مبلغ درخواست نسبت به ذخایر قابل استفاده بالاست');
  if (!adequateCapital) reasons.push('کفایت سرمایه به کمتر از آستانه آموزشی رسیده است');
  if (score < 60) reasons.push('امتیاز ریسک پایین‌تر از حد آموزشی است');

  const result = $('assessment');
  result.replaceChildren();

  const heading = document.createElement('h4');
  heading.textContent = approvedForDemo
    ? 'ارزیابی اولیه: قابل بررسی برای تأیید'
    : 'ارزیابی اولیه: نیازمند بررسی بیشتر';
  heading.style.color = approvedForDemo ? '#28765c' : '#8b6b2e';

  const scoreText = document.createElement('p');
  scoreText.textContent = `امتیاز ریسک نمایشی: ${formatNumber(score)} از ۱۰۰`;

  const explanation = document.createElement('p');
  explanation.textContent = approvedForDemo
    ? `در صورت ثبت این وام، دارایی تسهیلات و سپرده ایجادشده در مدل به میزان ${formatNumber(data.amount)} میلیارد تومان افزایش می‌یابد.`
    : `دلایل بررسی بیشتر: ${reasons.join('؛ ')}.`;

  result.append(heading, scoreText, explanation);
  result.classList.add('show');
  $('approve').disabled = !approvedForDemo;
}

function appendLoanRow(data) {
  const row = document.createElement('tr');
  const values = [
    data.customer,
    data.sector,
    formatNumber(data.amount),
    `${formatNumber(data.term)} ماه`
  ];

  values.forEach((value) => {
    const cell = document.createElement('td');
    // textContent prevents HTML/script injection from user-provided customer names.
    cell.textContent = value;
    row.appendChild(cell);
  });

  const statusCell = document.createElement('td');
  const status = document.createElement('span');
  status.className = 'tag';
  status.textContent = 'اعطا شد';
  statusCell.appendChild(status);
  row.appendChild(statusCell);

  $('loanrows').appendChild(row);
}

function approveCreditRequest() {
  if (!currentAssessment || !currentAssessment.approvedForDemo) return;

  // Re-check the conditions in case the bank state changed after assessment.
  const data = currentAssessment;
  if (data.amount > state.reserves * 0.8 || state.car < 10) {
    currentAssessment = null;
    $('approve').disabled = true;
    showToast('شرایط بانک تغییر کرده است؛ درخواست را دوباره ارزیابی کن.');
    return;
  }

  /*
   * Simplified deposit-creation model:
   * loan asset + amount; customer deposit liability + amount.
   * The balance sheet remains balanced.
   */
  state.loans += data.amount;
  state.deposits += data.amount;

  // Illustrative capital impact, not a regulatory CAR calculation.
  state.car = Math.max(8, state.car - data.amount * 0.012);

  appendLoanRow(data);
  updateDashboard();
  addEvent('تسهیلات جدید اعطا شد', `${formatNumber(data.amount)} میلیارد تومان · ${data.customer}`);

  $('insight').textContent =
    'با اعطای تسهیلات، دارایی وام و بدهی سپرده‌ای بانک هم‌زمان افزایش یافت. اگر سپرده به بانک دیگری منتقل شود، بانک باید اثر آن بر ذخایر و تسویه بین‌بانکی را مدیریت کند.';

  currentAssessment = null;
  $('approve').disabled = true;
  $('assessment').classList.remove('show');
  showToast('تسهیلات در سناریو ثبت شد.');
}

function applyDepositShock() {
  const withdrawal = Number($('withdraw').value);

  if (!Number.isFinite(withdrawal) || withdrawal <= 0 || withdrawal > state.deposits) {
    showToast('مبلغ برداشت نامعتبر است.');
    return;
  }

  /*
   * Withdrawals reduce deposits and reserves.
   * If withdrawals exceed available reserves, the shortfall is financed
   * with emergency borrowing so the accounting identity remains balanced.
   */
  const previousReserves = state.reserves;
  const reserveUsed = Math.min(withdrawal, previousReserves);
  const fundingShortfall = withdrawal - reserveUsed;

  state.deposits -= withdrawal;
  state.reserves -= reserveUsed;
  state.borrow += fundingShortfall;

  updateDashboard();

  const liquidityRatio = state.deposits > 0
    ? (state.reserves / state.deposits) * 100
    : 0;

  const result = $('liqresult');
  result.replaceChildren();

  const heading = document.createElement('h4');
  heading.textContent = `پس از برداشت ${formatNumber(withdrawal)} میلیارد تومان`;

  const details = document.createElement('p');
  details.textContent =
    `ذخایر باقی‌مانده: ${formatNumber(state.reserves)} · نسبت ذخایر به سپرده‌ها: ${formatPercent(liquidityRatio)}`;

  const warning = document.createElement('p');
  warning.textContent = fundingShortfall > 0
    ? `هشدار: ${formatNumber(fundingShortfall)} میلیارد تومان کسری ذخایر از طریق بدهی اضطراری تأمین شد.`
    : state.reserves < 40
      ? 'هشدار: ذخایر به سطح پایینی رسیده است؛ بانک باید منابع نقد جدید تأمین کند.'
      : 'بانک هنوز ذخایر مثبت دارد؛ نیازهای تسویه را پایش کن.';

  result.append(heading, details, warning);
  result.classList.add('show');

  addEvent(
    'شوک برداشت سپرده',
    `${formatNumber(withdrawal)} میلیارد تومان از سپرده‌ها خارج شد`
  );

  $('insight').textContent =
    'برداشت سپرده از مسیر کاهش ذخایر می‌تواند محدودیت نقدینگی ایجاد کند. در این مدل، کسری ذخایر با استقراض اضطراری پوشش داده می‌شود؛ در عمل گزینه‌های تأمین نقدینگی به شرایط بازار و دسترسی بانک بستگی دارد.';
}

function resetScenario() {
  state = { ...INITIAL_STATE };
  currentAssessment = null;

  $('loanrows').innerHTML =
    '<tr><td>تسهیلات موجود</td><td>ترکیبی</td><td>۷۸۰</td><td>—</td><td><span class="tag">در پرتفوی</span></td></tr>';

  $('events').innerHTML =
    `<div class="event"><b>سناریوی بانک ${escapeHtml(activeBankName)} بارگذاری شد</b><small>ترازنامه اولیه آماده است</small></div>`;

  $('assessment').classList.remove('show');
  $('approve').disabled = true;
  $('liqresult').innerHTML =
    '<h4>وضعیت نقدینگی</h4><p>بانک در سناریوی پایه ذخایر کافی دارد.</p>';

  $('insight').textContent =
    'رشد تسهیلات می‌تواند درآمد بانک را افزایش دهد؛ اما بدون منابع پایدار، سرمایه و مدیریت ریسک، فشار نقدینگی و ریسک اعتباری را بالا می‌برد.';

  $('policy').value = '23';
  $('polabel').textContent = formatPercent(23);
  $('policyresult').classList.remove('show');
  updateDashboard();
  showToast('سناریو بازنشانی شد.');
}

function applyPolicyRate() {
  const policyRate = Number($('policy').value);
  $('polabel').textContent = formatPercent(policyRate);

  const result = $('policyresult');
  result.replaceChildren();

  const heading = document.createElement('h4');
  heading.textContent = `سناریوی نرخ سیاستی ${formatPercent(policyRate)}`;

  const detail1 = document.createElement('p');
  detail1.textContent =
    `با فرض حاشیه ثابت ۴٫۵ واحد درصد، نرخ تسهیلات مرجع بانک حدود ${formatPercent(policyRate + 4.5)} می‌شود.`;

  const detail2 = document.createElement('p');
  detail2.textContent =
    'در واقعیت انتقال نرخ سیاستی فوری و یک‌به‌یک نیست و به رقابت بانکی، نقدینگی، ریسک و ساختار تأمین مالی بستگی دارد.';

  result.append(heading, detail1, detail2);
  result.classList.add('show');
  addEvent('نرخ سیاستی تغییر کرد', `نرخ مرجع فرضی ${formatPercent(policyRate)} اعمال شد`);
}

async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      showToast('متن کپی شد.');
      return;
    }

    // Fallback for non-secure contexts / older browsers.
    const temporaryInput = document.createElement('textarea');
    temporaryInput.value = text;
    temporaryInput.setAttribute('readonly', '');
    temporaryInput.style.position = 'fixed';
    temporaryInput.style.opacity = '0';
    document.body.appendChild(temporaryInput);
    temporaryInput.select();
    const copied = document.execCommand('copy');
    temporaryInput.remove();
    showToast(copied ? 'متن کپی شد.' : 'کپی خودکار در این مرورگر در دسترس نیست.');
  } catch (error) {
    console.error('Clipboard error:', error);
    showToast('کپی خودکار در این مرورگر در دسترس نیست.');
  }
}

function openInterestModal() {
  $('modal').classList.add('show');
  $('close').focus();
}

function closeInterestModal() {
  $('modal').classList.remove('show');
  $('interest').focus();
}

function bindEvents() {
  document.querySelectorAll('.tab').forEach((button) => {
    button.addEventListener('click', () => setActiveTab(button.dataset.tab));
  });

  $('assess').addEventListener('click', assessCreditRequest);
  $('approve').addEventListener('click', approveCreditRequest);
  $('shock').addEventListener('click', applyDepositShock);
  $('reset').addEventListener('click', resetScenario);
  $('restore').addEventListener('click', resetScenario);
  $('applyPolicy').addEventListener('click', applyPolicyRate);

  $('policy').addEventListener('input', (event) => {
    $('polabel').textContent = formatPercent(event.target.value);
  });

  // Invalidate an old approval whenever a material input changes.
  ['customer', 'sector', 'amount', 'term', 'rate', 'risk'].forEach((id) => {
    $(id).addEventListener('input', invalidateAssessment);
    $(id).addEventListener('change', invalidateAssessment);
  });

  $('interest').addEventListener('click', openInterestModal);
  $('close').addEventListener('click', closeInterestModal);
  $('modal').addEventListener('click', (event) => {
    if (event.target === $('modal')) closeInterestModal();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && $('modal').classList.contains('show')) {
      closeInterestModal();
    }
  });

  $('copyInterest').addEventListener('click', () => {
    copyText('من علاقه‌مندم در آزمایش نسخه بعدی کردیت‌پلی مشارکت کنم. لطفاً شرایط مشارکت در پایلوت را اطلاع دهید.');
  });

  $('feedback').addEventListener('click', () => {
    copyText('پیشنهاد من برای توسعه کردیت‌پلی: [قابلیت]؛ این قابلیت برای یادگیری [موضوع] مفید است، چون [دلیل].');
  });

  window.addEventListener('resize', () => {
    window.requestAnimationFrame(updateDashboard);
  });
}

function invalidateAssessment() {
  currentAssessment = null;
  $('approve').disabled = true;
}

function initializeBankEntry() {
  const form = $('bankEntryForm');
  const input = $('bankName');
  const entryScreen = $('entryScreen');
  const heroTitle = $('heroTitle');

  if (!form || !input || !entryScreen || !heroTitle) return;

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const bankName = input.value.trim();

    if (!bankName) {
      input.focus();
      showToast('لطفاً نام بانک را وارد کنید.');
      return;
    }

    activeBankName = bankName;
    heroTitle.textContent = `شما مدیر بانک ${bankName} هستید`;
    $('balanceBankName').textContent = bankName;
    $('eventBankName').textContent = bankName;
    entryScreen.classList.add('is-hidden');
    document.body.classList.add('entered');
    $('reset')?.focus();
  });
}

function initializeApp() {
  initializeBankEntry();
  bindEvents();
  updateDashboard();
}

document.addEventListener('DOMContentLoaded', initializeApp);
