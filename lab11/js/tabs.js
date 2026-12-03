// Даалгавар 2. Tab: цэвэр функцууд + DOM хэсэг.

// ---------- Цэвэр функцууд (DOM-гүй, тестлэхэд хялбар) ----------

// Индексийг 0..length-1 дотор эргүүлнэ: -1 → сүүлийнх, length → 0.
const wrapIndex = (index, length) => ((index % length) + length) % length;

// Товчлуураас шинэ tab-ын индекс. Хамааралгүй товч бол null.
const tabIndexFromKey = (key, current, length) => {
  switch (key) {
    case 'ArrowRight':
      return wrapIndex(current + 1, length);
    case 'ArrowLeft':
      return wrapIndex(current - 1, length);
    case 'Home':
      return 0;
    case 'End':
      return length - 1;
    default:
      return null;
  }
};

// 'all' бол бүх зураг, бусад үед тухайн газрын зураг. Шинэ массив буцаана.
const filterByTab = (photos, tab) =>
  tab === 'all' ? [...photos] : photos.filter((photo) => photo.place === tab);

// ---------- DOM хэсэг ----------

// role="tablist" доторх role="tab" товчнуудыг холбоно.
// Roving tabindex: зөвхөн сонгосон tab нь Tab товчоор очдог (tabindex=0),
// бусад нь -1. Tab-уудын хооронд сумаар шилжинэ.
function initTabs(tablist, onChange) {
  const tabs = [...tablist.querySelectorAll('[role="tab"]')];

  const select = (index, moveFocus) => {
    tabs.forEach((tab, i) => {
      const selected = i === index;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
    });
    if (moveFocus) {
      tabs[index].focus();
    }
    onChange(tabs[index].dataset.tab);
  };

  tablist.addEventListener('click', (event) => {
    const tab = event.target.closest('[role="tab"]');
    if (tab) {
      select(tabs.indexOf(tab), false);
    }
  });

  tablist.addEventListener('keydown', (event) => {
    const current = tabs.indexOf(document.activeElement);
    const next = tabIndexFromKey(event.key, current, tabs.length);
    if (current !== -1 && next !== null) {
      event.preventDefault();
      select(next, true);
    }
  });

  select(0, false);
}
