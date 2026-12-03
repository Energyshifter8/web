// Даалгавар 4. Хайлтын үгийг «цуурайтуулж» харуулах (echo), XSS нүх, засвар.

// ---------- Засахаас өмнө (XSS нүхтэй) ----------
// Хэрэглэгчийн бичсэн текстийг innerHTML-д шууд нийлүүлсэн. Хайлтад
//   <img src=x onerror="alert(document.cookie)">
// гэж бичвэл браузер үүнийг HTML гэж уншиж, onerror доторх кодыг ажиллуулна.
function echoSearchBuggy(box, query, count) {
  box.innerHTML = `<strong>«${query}»</strong> гэж хайлаа: ${count} зураг`;
}

// ---------- Засвар ----------

// HTML-д тусгай утгатай 5 тэмдэгтийг entity болгоно. & хамгийн түрүүнд,
// эс бөгөөс &lt; дахь & дахин солигдоно.
const escapeHtml = (text) =>
  String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

// Арга 1: HTML мөр хэрэгтэй бол утгыг escapeHtml-ээр цэвэрлэнэ.
function echoSearchEscaped(box, query, count) {
  box.innerHTML = `<strong>«${escapeHtml(query)}»</strong> гэж хайлаа: ${count} зураг`;
}

// Арга 2 (хуудас үүнийг ашиглана): элемент үүсгээд textContent. Браузер
// текстийг хэзээ ч HTML гэж уншихгүй тул escape хийх шаардлагагүй.
function echoSearch(box, query, count) {
  const strong = document.createElement('strong');
  strong.textContent = `«${query}»`;
  box.replaceChildren(strong, ` гэж хайлаа: ${count} зураг`);
}

// fn-ийг сүүлийн дуудлагаас ms хугацаа өнгөрсний дараа нэг л удаа ажиллуулна.
// Хайлтын талбарт үсэг бүрт биш, бичиж дууссаны дараа шүүнэ.
const debounce = (fn, ms) => {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
};
