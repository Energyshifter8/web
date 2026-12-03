// Хуудсыг холбох: даалгавар 4-ийн form, даалгавар 5-ын хурд хэмжилт.

const els = {
  form: document.querySelector("#check-form"),
  input: document.querySelector("#numbers"),
  list: document.querySelector("#results"),
  summary: document.querySelector("#summary"),
  submitButton: document.querySelector("#check-button"),
  cancelButton: document.querySelector("#cancel-button"),
  limit: document.querySelector("#limit"),
};

let checker = createChecker(els, { api: lotteryApi, limit: Number(els.limit.value) });

els.limit.addEventListener("change", () => {
  checker = createChecker(els, { api: lotteryApi, limit: Number(els.limit.value) });
});
els.form.addEventListener("submit", (event) => checker.onSubmit(event));
els.cancelButton.addEventListener("click", () => checker.cancel());

/* ─── Даалгавар 5. 5 дугаарыг 3 янзаар шалгаж хугацааг харьцуулна ─── */

const TIMING_DELAY = 300;
const TIMING_NUMBERS = ["123456", "234567", "345678", "777777", "456789"];
const TIMING_MODES = [
  { name: "Дараалан", limit: 1 },
  { name: "3-аар", limit: 3 },
  { name: "Бүгдийг зэрэг", limit: Infinity },
];

const timingButton = document.querySelector("#timing-button");
const timingBody = document.querySelector("#timing-body");

/** Онол: limit-ээр хуваасан "долгион" бүр нэг хоцролын хугацаа авна. */
function expectedMs(count, limit, delay) {
  return Math.ceil(count / Math.min(limit, count)) * delay;
}

function addTimingRow(cells) {
  const row = document.createElement("tr");
  for (const text of cells) {
    const cell = document.createElement("td");
    cell.textContent = text;
    row.append(cell);
  }
  timingBody.append(row);
}

timingButton.addEventListener("click", async () => {
  timingButton.disabled = true;
  timingBody.replaceChildren();

  // Хэмжилтэд алдаагүй, хоцрол нь тогтмол сервер: харьцуулалт шударга болно.
  const api = createMockApi({ delay: () => TIMING_DELAY, fail: () => false });

  for (const mode of TIMING_MODES) {
    const ms = await measureCheck(TIMING_NUMBERS, mode.limit, { api, retries: 0 });
    addTimingRow([
      mode.name,
      mode.limit === Infinity ? "∞" : String(mode.limit),
      `${expectedMs(TIMING_NUMBERS.length, mode.limit, TIMING_DELAY)} мс`,
      `${Math.round(ms)} мс`,
    ]);
  }

  timingButton.disabled = false;
});
