// Хуудсыг холбох: tab, хайлт, like, lightbox.
// data.js, counter.js, tabs.js, lightbox.js, echo.js-ийн дараа ачаална.

const LIKED_KEY = 'lab11-liked';

const gallery = document.querySelector('#gallery-list');
const tablist = document.querySelector('#place-tabs');
const panel = document.querySelector('#gallery-panel');
const searchInput = document.querySelector('#search');
const echoBox = document.querySelector('#search-echo');
const likedStats = document.querySelector('#liked-stats');

// ---------- Төлөв ----------

const loadLiked = () => {
  try {
    return new Set(JSON.parse(localStorage.getItem(LIKED_KEY)) ?? []);
  } catch {
    return new Set();
  }
};

let likedIds = loadLiked();
let currentTab = 'all';
let query = '';
const likedCounter = createCounter(likedIds.size);

const currentList = () => {
  const needle = query.trim().toLowerCase();
  return filterByTab(PHOTOS, currentTab).filter((photo) => photo.title.toLowerCase().includes(needle));
};

// ---------- Карт ----------

function makeCard(photo, index) {
  const liked = likedIds.has(photo.id);

  const item = document.createElement('li');
  item.className = 'gallery-item';

  const card = document.createElement('figure');
  card.className = 'gallery-card';

  // Зураг нь товч дотор: гар, дэлгэц уншигчаар ч нээгдэнэ.
  const openButton = document.createElement('button');
  openButton.type = 'button';
  openButton.className = 'photo-open';
  openButton.dataset.index = index;
  openButton.setAttribute('aria-label', `«${photo.title}» зургийг томоор харах`);

  const img = document.createElement('img');
  img.src = photo.src;
  img.alt = '';
  img.width = 800;
  img.height = 600;
  // Эхний мөрийн 3 зураг шууд харагддаг тул lazy биш (LCP хурдан).
  img.loading = index < 3 ? 'eager' : 'lazy';
  openButton.append(img);

  const caption = document.createElement('figcaption');
  caption.className = 'gallery-caption';

  const title = document.createElement('strong');
  title.textContent = photo.title;

  const meta = document.createElement('span');
  meta.className = 'credit';
  meta.textContent = `${photo.place} · ${photo.date} · Зураг: ${photo.credit}`;

  const tags = document.createElement('ul');
  tags.className = 'tag-list';
  photo.tags.forEach((tag) => {
    const li = document.createElement('li');
    li.className = 'tag';
    li.textContent = '#' + tag;
    tags.append(li);
  });

  const actions = document.createElement('div');
  actions.className = 'card-actions';

  const likes = photo.likes + (liked ? 1 : 0);
  const likeButton = document.createElement('button');
  likeButton.type = 'button';
  likeButton.className = 'like-button' + (liked ? ' is-liked' : '');
  likeButton.dataset.id = photo.id;
  likeButton.setAttribute('aria-pressed', String(liked));
  // aria-pressed нь дарсан эсэхийг, label нь юунд like дарахыг хэлнэ.
  likeButton.setAttribute('aria-label', `«${photo.title}» зурагт like, ${likes}`);
  likeButton.textContent = `${liked ? '♥' : '♡'} ${likes}`;

  actions.append(likeButton);
  caption.append(title, meta, tags, actions);
  card.append(openButton, caption);
  item.append(card);
  return item;
}

// ---------- Зурах ----------

function render() {
  const list = currentList();
  gallery.replaceChildren(...list.map(makeCard));

  if (list.length === 0) {
    const empty = document.createElement('li');
    empty.className = 'gallery-empty';
    empty.textContent = 'Тохирох зураг алга.';
    gallery.append(empty);
  }

  if (query.trim()) {
    echoSearch(echoBox, query.trim(), list.length);
  } else {
    echoBox.replaceChildren();
  }

  likedStats.textContent = `Таалагдсан зураг: ${likedCounter.value()}`;
}

// ---------- Like ----------

// Event delegation: жагсаалт дээр нэг listener.
gallery.addEventListener('click', (event) => {
  const likeButton = event.target.closest('.like-button');
  if (likeButton) {
    const id = Number(likeButton.dataset.id);
    likedIds = toggleInSet(likedIds, id);
    if (likedIds.has(id)) {
      likedCounter.increment();
    } else {
      likedCounter.decrement();
    }
    localStorage.setItem(LIKED_KEY, JSON.stringify([...likedIds]));

    render();
    // render() картуудыг шинээр үүсгэсэн тул хуучин товч DOM-оос алга болж
    // focus <body> руу үсэрнэ. Ижил id-тай шинэ товч руу focus-ийг буцаана.
    gallery.querySelector(`.like-button[data-id="${id}"]`).focus();
    return;
  }

  const openButton = event.target.closest('.photo-open');
  if (openButton) {
    lightbox.open(Number(openButton.dataset.index), openButton);
  }
});

// ---------- Tab, хайлт, lightbox ----------

initTabs(tablist, (tab) => {
  currentTab = tab;
  panel.setAttribute('aria-labelledby', tablist.querySelector('[aria-selected="true"]').id);
  render();
});

searchInput.addEventListener('input', debounce(() => {
  query = searchInput.value;
  render();
}, 300));

const lightbox = createLightbox(document.querySelector('#lightbox'), currentList);
