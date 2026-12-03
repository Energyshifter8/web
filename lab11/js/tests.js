// test.html: даалгавар 1–4-ийн шалгалтууд.
// check(бүлэг, тайлбар, бодит, хүлээгдэж буй) — утгыг JSON.stringify-аар харьцуулна.

const results = [];

const show = (value) => {
  if (value === undefined) return 'undefined';
  if (value instanceof Set) return `Set ${JSON.stringify([...value])}`;
  return JSON.stringify(value);
};

const check = (group, label, actual, expected) => {
  results.push({ group, label, actual: show(actual), expected: show(expected), ok: show(actual) === show(expected) });
};

const ids = (list) => list.map((p) => p.id);
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// DOM шалгалтын элементүүдийг энд түр байрлуулна (дэлгэцэн дээр харагдахгүй).
const sandbox = document.querySelector('#sandbox');

// ---------- Даалгавар 1. counter.js ----------
function testCounter() {
  const g = '1. createCounter, toggleInSet';

  const counter = createCounter(5);
  counter.increment();
  counter.increment();
  counter.decrement();
  check(g, 'createCounter(5): +1 +1 -1', counter.value(), 6);
  check(g, 'createCounter() анхдагч 0', createCounter().value(), 0);
  counter.reset();
  check(g, 'reset() → анхны утга', counter.value(), 5);

  const other = createCounter();
  other.increment();
  check(g, 'хоёр тоолуур бие даасан', [counter.value(), other.value()], [5, 1]);
  check(g, 'count гаднаас харагдахгүй (closure)', counter.count, undefined);

  const liked = new Set([1, 2]);
  const added = toggleInSet(liked, 3);
  const removed = toggleInSet(liked, 2);
  check(g, 'toggleInSet({1,2}, 3) → нэмнэ', added, new Set([1, 2, 3]));
  check(g, 'toggleInSet({1,2}, 2) → хасна', removed, new Set([1]));
  check(g, 'анхны Set өөрчлөгдөөгүй', liked, new Set([1, 2]));
  check(g, 'шинэ Set буцаана (өөр объект)', added === liked, false);
  check(g, '2 удаа toggle → анхных шигээ', toggleInSet(toggleInSet(liked, 9), 9), liked);
}

// ---------- Даалгавар 2. tabs.js ----------
function testTabs() {
  const g = '2. wrapIndex, tabIndexFromKey, filterByTab';

  check(g, 'wrapIndex(2, 4)', wrapIndex(2, 4), 2);
  check(g, 'wrapIndex(4, 4) → эхэнд', wrapIndex(4, 4), 0);
  check(g, 'wrapIndex(-1, 4) → сүүлд', wrapIndex(-1, 4), 3);
  check(g, 'wrapIndex(-5, 4)', wrapIndex(-5, 4), 3);

  check(g, "tabIndexFromKey('ArrowRight', 1, 4)", tabIndexFromKey('ArrowRight', 1, 4), 2);
  check(g, "tabIndexFromKey('ArrowRight', 3, 4) → эхэнд", tabIndexFromKey('ArrowRight', 3, 4), 0);
  check(g, "tabIndexFromKey('ArrowLeft', 0, 4) → сүүлд", tabIndexFromKey('ArrowLeft', 0, 4), 3);
  check(g, "tabIndexFromKey('Home', 2, 4)", tabIndexFromKey('Home', 2, 4), 0);
  check(g, "tabIndexFromKey('End', 0, 4)", tabIndexFromKey('End', 0, 4), 3);
  check(g, "tabIndexFromKey('a', 1, 4) → null", tabIndexFromKey('a', 1, 4), null);

  const input = structuredClone(PHOTOS);
  const snapshot = JSON.stringify(input);
  check(g, "filterByTab(photos, 'all')", ids(filterByTab(input, 'all')), [1, 2, 3, 4, 5, 6]);
  check(g, "filterByTab(photos, 'Уул')", ids(filterByTab(input, 'Уул')), [2, 3]);
  check(g, "filterByTab(photos, 'Говь') → []", ids(filterByTab(input, 'Говь')), []);
  check(g, "'all' ч гэсэн шинэ массив", filterByTab(input, 'all') === input, false);
  check(g, 'оролтын массив өөрчлөгдөөгүй', JSON.stringify(input), snapshot);

  // DOM: initTabs — roving tabindex, сумаар шилжих.
  const list = document.createElement('div');
  list.setAttribute('role', 'tablist');
  ['all', 'Далай', 'Уул'].forEach((name) => {
    const tab = document.createElement('button');
    tab.setAttribute('role', 'tab');
    tab.dataset.tab = name;
    list.append(tab);
  });
  sandbox.append(list);

  const changes = [];
  initTabs(list, (tab) => changes.push(tab));
  const tabs = [...list.children];
  const state = () => tabs.map((t) => `${t.getAttribute('aria-selected')}/${t.tabIndex}`);
  check(g, 'initTabs: эхний tab сонгогдсон, бусад tabindex=-1', state(), ['true/0', 'false/-1', 'false/-1']);

  tabs[0].focus();
  tabs[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
  check(g, 'ArrowLeft → сүүлийн tab сонгогдож focus авна',
    [state(), document.activeElement === tabs[2]], [['false/-1', 'false/-1', 'true/0'], true]);

  tabs[1].click();
  check(g, 'click → onChange-д tab-ын нэр очно', changes, ['all', 'Уул', 'Далай']);
  list.remove();
}

// ---------- Даалгавар 3. lightbox.js ----------
async function testLightbox() {
  const g = '3. stepIndex, captionText, <dialog>';

  check(g, 'stepIndex(2, 1, 6)', stepIndex(2, 1, 6), 3);
  check(g, 'stepIndex(5, 1, 6) → эхэнд', stepIndex(5, 1, 6), 0);
  check(g, 'stepIndex(0, -1, 6) → сүүлд', stepIndex(0, -1, 6), 5);
  check(g, 'captionText(PHOTOS[1], 1, 6)', captionText(PHOTOS[1], 1, 6), '2 / 6 · Уулын зам — Уул');

  // DOM: нээх, сумаар шилжих, Esc-тэй адил close, focus буцах.
  const dialog = document.createElement('dialog');
  dialog.innerHTML = '<img class="lightbox-image" alt=""><p class="lightbox-caption"></p>' +
    '<button class="lightbox-prev"></button><button class="lightbox-close"></button>' +
    '<button class="lightbox-next"></button>';
  const opener = document.createElement('button');
  opener.textContent = 'нээх';
  sandbox.append(opener, dialog);

  const photos = PHOTOS.slice(0, 3);
  const box = createLightbox(dialog, () => photos);
  opener.focus();
  box.open(2, opener);
  const caption = dialog.querySelector('.lightbox-caption');
  check(g, 'open(2): dialog нээгдэж 3 дахь зураг', [dialog.open, caption.textContent],
    [true, '3 / 3 · Цастай уул — Уул']);

  dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
  check(g, 'ArrowRight → эхний зураг руу эргэнэ', caption.textContent, '1 / 3 · Усан булан — Далай');
  check(g, 'зургийн alt тавигдсан', dialog.querySelector('.lightbox-image').alt, PHOTOS[0].alt);

  dialog.close();
  await wait(0); // close event дараагийн task-д ирнэ
  check(g, 'хаасны дараа focus нээсэн товч руу буцна', document.activeElement === opener, true);
  dialog.remove();
  opener.remove();
}

// ---------- Даалгавар 4. echo.js ----------
async function testEcho() {
  const g = '4. XSS засвар, escapeHtml, debounce';
  const payload = '<img src=x onerror="window.hacked = true">';

  check(g, 'escapeHtml: 5 тэмдэгт', escapeHtml(`<b>"x" & 'y'</b>`),
    '&lt;b&gt;&quot;x&quot; &amp; &#39;y&#39;&lt;/b&gt;');
  check(g, 'escapeHtml: & эхэлж солигдоно (давхар биш)', escapeHtml('&lt;'), '&amp;lt;');
  check(g, 'escapeHtml: энгийн текст өөрчлөгдөхгүй', escapeHtml('Уулын зам'), 'Уулын зам');

  // Script ажилладаггүй (inert) баримт бичигт туршина: onerror ажиллахгүй.
  const inert = document.implementation.createHTMLDocument('');
  const buggyBox = inert.createElement('p');
  echoSearchBuggy(buggyBox, payload, 0);
  check(g, 'засахаас өмнө: echoSearchBuggy <img> үүсгэхгүй байх ёстой',
    buggyBox.querySelector('img') === null, true);

  const escapedBox = inert.createElement('p');
  echoSearchEscaped(escapedBox, payload, 0);
  check(g, 'echoSearchEscaped: <img> үүсээгүй, текст хэвээр',
    [escapedBox.querySelector('img'), escapedBox.textContent.includes(payload)], [null, true]);

  const safeBox = inert.createElement('p');
  echoSearch(safeBox, payload, 2);
  check(g, 'echoSearch (textContent): <img> үүсээгүй, текст хэвээр',
    [safeBox.querySelector('img'), safeBox.textContent], [null, `«${payload}» гэж хайлаа: 2 зураг`]);

  const calls = [];
  const debounced = debounce((value) => calls.push(value), 40);
  debounced('у');
  debounced('уу');
  debounced('уул');
  check(g, 'debounce: шууд дуудагдахгүй', calls.length, 0);
  await wait(80);
  check(g, 'debounce: 3 дуудлагаас 1 удаа, сүүлийн утгаар', calls, ['уул']);
}

// ---------- Үр дүнг харуулах ----------

function renderResults() {
  const output = document.querySelector('#test-results');
  const groupNames = [...new Set(results.map((r) => r.group))];

  groupNames.forEach((name) => {
    const rows = results.filter((r) => r.group === name);
    const passed = rows.filter((r) => r.ok).length;
    const expectedFails = rows.filter((r) => r.label.includes('засахаас өмнө')).length;

    const heading = document.createElement('h3');
    heading.className = 'test-group';
    heading.textContent = name;

    const summary = document.createElement('p');
    summary.className = 'summary ' + (passed + expectedFails === rows.length ? 'pass' : 'fail');
    summary.textContent = `${passed} / ${rows.length} тест амжилттай` +
      (expectedFails ? ` (${expectedFails} нь засахаас өмнөх XSS нүхтэй хувилбар — санаатайгаар унана)` : '');

    const wrap = document.createElement('div');
    wrap.className = 'table-wrap';
    const table = document.createElement('table');
    table.className = 'result-table';
    const head = document.createElement('thead');
    const headRow = document.createElement('tr');
    ['Шалгалт', 'Үр дүн', 'Хүлээгдэж буй', ''].forEach((text) => {
      const th = document.createElement('th');
      th.scope = 'col';
      th.textContent = text;
      headRow.append(th);
    });
    head.append(headRow);
    const tbody = document.createElement('tbody');

    rows.forEach((row) => {
      const tr = document.createElement('tr');
      [row.label, row.actual, row.expected].forEach((text, i) => {
        const td = document.createElement('td');
        if (i === 0) {
          td.textContent = text;
        } else {
          const code = document.createElement('code');
          code.textContent = text.length > 80 ? text.slice(0, 77) + '…' : text;
          td.append(code);
        }
        tr.append(td);
      });
      const status = document.createElement('td');
      status.className = row.ok ? 'pass' : 'fail';
      status.textContent = row.ok ? '✓' : '✗';
      tr.append(status);
      tbody.append(tr);
    });

    table.append(head, tbody);
    wrap.append(table);
    output.append(heading, summary, wrap);
    console.log(name);
    console.table(rows.map(({ label, actual, ok }) => ({ label, actual, ok })));
  });

  const totalPassed = results.filter((r) => r.ok).length;
  const intended = results.filter((r) => !r.ok && r.label.includes('засахаас өмнө')).length;
  const totalBox = document.querySelector('#total-summary');
  totalBox.className = 'summary ' + (totalPassed + intended === results.length ? 'pass' : 'fail');
  totalBox.textContent = `Нийт: ${totalPassed} / ${results.length} тест амжилттай, ` +
    `${intended} нь засахаас өмнөх XSS нүхтэй хувилбар (санаатайгаар унасан).`;
}

(async () => {
  testCounter();
  testTabs();
  await testLightbox();
  await testEcho();
  renderResults();
})();
