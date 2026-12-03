// Даалгавар 3. Lightbox: <dialog> дээр томоор харах, сумаар шилжих, Esc, focus буцаах.
// tabs.js-ийн wrapIndex-ийг ашиглана.

// Одоогийн индексээс step алхам (1 эсвэл -1). Төгсгөлөөс эхэнд эргэнэ.
const stepIndex = (index, step, length) => wrapIndex(index + step, length);

// «2 / 6 · Уулын зам — Уул»
const captionText = (photo, index, total) =>
  `${index + 1} / ${total} · ${photo.title} — ${photo.place}`;

// getList() — одоо харагдаж буй зургууд (tab, хайлтаар шүүгдсэн).
function createLightbox(dialog, getList) {
  const image = dialog.querySelector('.lightbox-image');
  const caption = dialog.querySelector('.lightbox-caption');
  let index = 0;
  let opener = null;

  const show = () => {
    const list = getList();
    const photo = list[index];
    image.src = photo.src;
    image.alt = photo.alt;
    caption.textContent = captionText(photo, index, list.length);
  };

  const step = (direction) => {
    index = stepIndex(index, direction, getList().length);
    show();
  };

  dialog.querySelector('.lightbox-prev').addEventListener('click', () => step(-1));
  dialog.querySelector('.lightbox-next').addEventListener('click', () => step(1));
  dialog.querySelector('.lightbox-close').addEventListener('click', () => dialog.close());

  dialog.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') {
      step(-1);
    } else if (event.key === 'ArrowRight') {
      step(1);
    }
  });

  // Зургийн гадна (бараан дэвсгэр дээр) дарвал хаана.
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) {
      dialog.close();
    }
  });

  // Esc-ийг <dialog> өөрөө боловсруулж close үүсгэнэ. Ямар ч аргаар хаагдсан
  // focus-ийг нээсэн товч руу буцаана.
  dialog.addEventListener('close', () => {
    if (opener && opener.isConnected) {
      opener.focus();
    }
    opener = null;
  });

  return {
    open(startIndex, from) {
      index = startIndex;
      opener = from;
      show();
      dialog.showModal();
    }
  };
}
