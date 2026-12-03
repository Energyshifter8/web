# Лаб 11. DOM ба Event: tab, lightbox, like, аюулгүй хайлт

Лаб 10-ын зургийн цомгийг tab-аар шүүдэг, like дардаг, зургийг томоор хардаг, нэрээр хайдаг болгосон.
Бүгдийг хулганагүйгээр хийж болно.

```
lab11/
├── index.html          # tab, хайлт, галерей, <dialog> lightbox
├── test.html           # даалгавар 1–4-ийн тест (44 шалгалт)
├── css/style.css       # лаб 10-ын загвар + tab, like, lightbox
├── img/
└── js/
    ├── data.js         # 6 зураг (лаб 10-аас)
    ├── counter.js      # даалгавар 1: createCounter, toggleInSet
    ├── tabs.js         # даалгавар 2: wrapIndex, tabIndexFromKey, filterByTab + initTabs
    ├── lightbox.js     # даалгавар 3: stepIndex, captionText + createLightbox
    ├── echo.js         # даалгавар 4: XSS нүх, escapeHtml, debounce
    ├── app.js          # хуудсыг холбох: like, tab, хайлт, lightbox
    ├── theme.js        # харанхуй горим
    └── tests.js        # test.html-ийн шалгалтууд
```

## Даалгавар 1. createCounter, toggleInSet, like

- `createCounter(start = 0)` нь `{ increment, decrement, reset, value }` буцаана. `count` хувьсагч зөвхөн эдгээр функцаас харагдана (closure). `counter.count` бол `undefined`.
- `toggleInSet(set, value)` нь анхны Set-ийг **өөрчлөхгүй**: `new Set(set)` хуулбар үүсгээд нэмнэ эсвэл хасна.
- Like товч: `likedIds = toggleInSet(likedIds, id)`, «Таалагдсан зураг: N»-ийг `createCounter` тоолно. `localStorage`-д хадгална. Товч нь `aria-pressed="true/false"` атрибуттай.
- **Focus буцаах:** `render()` бүх картыг шинээр үүсгэдэг тул дарсан товч DOM-оос устаж, focus `<body>` руу үсэрдэг. Тиймээс render хийсний дараа `.like-button[data-id="…"]`-г олж `focus()` хийнэ. Гараар Enter дарж байгаа хүн байрлалаа алдахгүй.

## Даалгавар 2. Tab

| Функц | Үр дүн |
|---|---|
| `wrapIndex(i, n)` | `((i % n) + n) % n`: -1 → n-1, n → 0 |
| `tabIndexFromKey(key, current, n)` | ArrowRight +1, ArrowLeft -1 (эргэнэ), Home 0, End n-1, бусад товч `null` |
| `filterByTab(photos, tab)` | `'all'` бол бүх зургийн хуулбар, бусад үед `place === tab` |

DOM (`initTabs`): `role="tablist"`, `role="tab"`, `aria-selected`, **roving tabindex** (сонгосон tab нь `tabindex=0`, бусад нь `-1`).
Tab товчоор tablist руу нэг удаа орж, tab-уудын хооронд сумаар шилжинэ. Галерей нь `role="tabpanel"` дотор байрлана.

## Даалгавар 3. Lightbox

- `stepIndex(index, step, n)` = `wrapIndex(index + step, n)`. Сүүлийн зургаас → эхнийх руу шилжинэ.
- `captionText(photo, i, total)` → `«2 / 6 · Уулын зам — Уул»`.
- `<dialog>` + `showModal()`: дэвсгэрийг бүрхэж, focus-ийг dialog дотор барина. Нээгдэхэд «Хаах» товч `autofocus`-оор focus авна.
- ← / → товч эсвэл сумаар шилжинэ. **Esc**-ийг `<dialog>` өөрөө боловсруулна. Бараан дэвсгэр дээр дарахад ч хаагдана.
- `close` event дээр **focus-ийг нээсэн зургийн товч руу буцаана**.

## Даалгавар 4. XSS нүх ба засвар (echo.js)

Хайлтын үгийг «**«уул» гэж хайлаа: 2 зураг**» гэж харуулдаг. Засахаас өмнөх хувилбар:

```js
box.innerHTML = `<strong>«${query}»</strong> гэж хайлаа: ${count} зураг`;   // XSS!
```

Хайлтад `<img src=x onerror="alert(document.cookie)">` гэж бичвэл браузер үүнийг HTML гэж уншиж, `onerror` доторх кодыг ажиллуулна.
Ингэснээр бусдын бичсэн код таны хуудсан дээр ажиллах боломжтой болно.

Засах хоёр арга:
1. `escapeHtml(text)`: `& < > " '`-ийг `&amp; &lt; &gt; &quot; &#39;` болгоно. `&`-ийг хамгийн түрүүнд солино, эс бөгөөс `&lt;` дахь `&` дахин солигдоно.
2. **Хуудас ашиглаж буй арга:** `createElement` + `textContent`. Браузер текстийг хэзээ ч HTML гэж уншихгүй.

`debounce(fn, 300)`: үсэг бүрт биш, бичиж дуусаад 300 мс өнгөрсний дараа нэг удаа шүүнэ.

Тест нь эвдэрсэн хувилбарыг script ажилладаггүй (inert) баримт бичигт (`document.implementation.createHTMLDocument`) ажиллуулж
`<img>` үүссэнийг харуулна. Тиймээс тестийн хүснэгтэд 1 мөр **санаатайгаар ✗** гарна.

## Даалгавар 5. Хулганагүй ажиллуулах, Lighthouse

| Үйлдэл | Гар |
|---|---|
| Агуулга руу алгасах | Хуудас нээгээд Tab → «Агуулга руу алгасах» → Enter |
| Tab солих | Tab-аар tablist руу ороод ← → Home End |
| Хайх | Tab → бичих (дэлгэц уншигчид `role="status"` нь үр дүнг уншина) |
| Like | Tab → Enter / Space (focus товч дээрээ үлдэнэ) |
| Зураг томоор харах | Зураг дээр Tab → Enter, ← → шилжих, Esc хаах (focus зураг руу буцна) |

Бүх товч `:focus-visible` хүрээтэй. Зураг нь товч дотор байгаа тул гараар ч нээгдэнэ.

Lighthouse (headless Chromium, local server):

| Хуудас | Performance | Accessibility | Best Practices | SEO |
|---|---|---|---|---|
| index.html | 77 | 100 | 100 | 100 |
| test.html | 81 | 100 | 100 | 90 → meta description нэмсэн |

Lighthouse анх ажиллуулахад олдсон алдаа, засвар:
1. `<ul role="tabpanel">` нь `<li>`-ийн эцэг жагсаалт байх ёстойг эвдэж байсан. `<ul>`-г `<div role="tabpanel">` дотор оруулж зассан.
2. Цайвар горимд холбоосын өнгө `#1E8449`-ийн контраст 4.35 байсан (4.5 хүрэх ёстой). Өнгийг `#19703E` болгосон.
3. favicon олдохгүй (404) байсан. Inline SVG favicon нэмсэн.
4. Эхний 3 зураг дэлгэцэнд шууд харагддаг тул `loading="eager"` болгосон. Google Fonts-д `preconnect` нэмсэн.

Performance 77 нь local `python3 -m http.server`-ийн gzip, cache-гүй байдлаас болсон. Мөн Google Fonts болон ~100 KB-ийн
JPG зургууд (Lighthouse-ийн удаан 4G симуляц) нөлөөлж байна.

## Тест

`test.html`-ийг нээнэ: **43 / 44** амжилттай. 1 нь засахаас өмнөх XSS нүхтэй хувилбар тул санаатайгаар унана.

| Даалгавар | Тест |
|---|---|
| 1. createCounter, toggleInSet | 10 |
| 2. tab (цэвэр функц + initTabs DOM) | 18 |
| 3. lightbox (цэвэр функц + `<dialog>`) | 8 |
| 4. escapeHtml, XSS, debounce | 8 |
