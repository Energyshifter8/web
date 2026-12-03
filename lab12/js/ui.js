// Даалгавар 4. Хуудасны функцууд: setBusy, showResult, onSubmit, цуцлах товч.
// Хэрэглэгчийн дугаарыг зөвхөн textContent-ээр гаргана (innerHTML биш),
// тиймээс "<img onerror=...>" гэж бичсэн ч HTML болж ажиллахгүй.

/** Шалгаж байх үед: илгээх товч идэвхгүй, цуцлах товч идэвхтэй. */
function setBusy(els, busy) {
  els.submitButton.disabled = busy;
  els.cancelButton.disabled = !busy;
  els.form.setAttribute("aria-busy", String(busy));
}

/** Нэг дугаарын үр дүнг жагсаалтын төгсгөлд нэмнэ. */
function showResult(list, result) {
  const doc = list.ownerDocument;

  const item = doc.createElement("li");
  item.className = `result result-${result.status}`;

  const number = doc.createElement("span");
  number.className = "result-number";
  number.textContent = result.number || "(хоосон)";

  const label = doc.createElement("span");
  label.className = "result-label";
  label.textContent = `${STATUS_LABELS[result.status]}: ${result.message}`;

  item.append(number, label);
  list.append(item);
  return item;
}

/** "Хожсон 1 · Хожоогүй 3 · ... (1234 мс)" */
function summaryText(counts, ms) {
  const parts = Object.entries(counts)
    .filter(([, n]) => n > 0)
    .map(([status, n]) => `${STATUS_LABELS[status]} ${n}`);
  return `${parts.join(" · ")} (${Math.round(ms)} мс)`;
}

/**
 * Form-ыг холбоно. els = { form, input, list, summary, submitButton, cancelButton }.
 * Буцаах: { onSubmit, cancel } — app.js event-д холбоно, тест шууд дуудна.
 */
function createChecker(els, options = {}) {
  let controller = null;

  async function onSubmit(event) {
    event?.preventDefault();
    if (controller) return [];

    const numbers = parseNumbers(els.input.value);
    els.list.replaceChildren();
    if (numbers.length === 0) {
      els.summary.textContent = "Дор хаяж нэг дугаар оруулна уу.";
      return [];
    }

    controller = new AbortController();
    setBusy(els, true);
    els.summary.textContent = `0 / ${numbers.length} шалгасан…`;

    let done = 0;
    const started = performance.now();
    try {
      const results = await checkMany(numbers, {
        ...options,
        signal: controller.signal,
        onResult(result) {
          showResult(els.list, result);
          done++;
          els.summary.textContent = `${done} / ${numbers.length} шалгасан…`;
        },
      });
      els.summary.textContent = summaryText(summarize(results), performance.now() - started);
      return results;
    } finally {
      controller = null;
      setBusy(els, false);
    }
  }

  function cancel() {
    controller?.abort();
  }

  return { onSubmit, cancel };
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { setBusy, showResult, summaryText, createChecker };
}
