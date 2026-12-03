// Даалгавар 6. Жишиг сервер. Сүлжээ ашиглахгүй: setTimeout-оор хоцрол,
// санамсаргүй алдааг дуурайна. Жинхэнэ fetch шиг AbortSignal хүлээж авна.

/** Хожсон дугаар → шагнал (₮). */
const WINNING_NUMBERS = {
  "123456": 1000000,
  "777777": 500000,
  "246810": 100000,
  "111111": 50000,
  "000001": 10000,
};

/**
 * options:
 *   prizes   — хожсон дугаарууд
 *   minDelay, maxDelay — хариуны санамсаргүй хоцрол (мс)
 *   failRate — серверийн алдаа гарах магадлал (0..1)
 *   delay(number), fail(number, call) — тестэд тогтмол утга өгөх
 */
function createMockApi(options = {}) {
  const prizes = options.prizes ?? WINNING_NUMBERS;
  const minDelay = options.minDelay ?? 200;
  const maxDelay = options.maxDelay ?? 900;
  const failRate = options.failRate ?? 0.1;
  const stats = { calls: 0, active: 0, maxActive: 0 };

  function checkTicket(number, { signal } = {}) {
    stats.calls++;
    const call = stats.calls;

    return new Promise((resolve, reject) => {
      if (signal?.aborted) {
        reject(makeAbortError());
        return;
      }

      stats.active++;
      stats.maxActive = Math.max(stats.maxActive, stats.active);

      const delay = options.delay
        ? options.delay(number)
        : minDelay + Math.random() * (maxDelay - minDelay);
      const fail = options.fail ? options.fail(number, call) : Math.random() < failRate;

      const finish = () => {
        stats.active--;
        signal?.removeEventListener("abort", onAbort);
      };

      const onAbort = () => {
        clearTimeout(timer);
        finish();
        reject(makeAbortError());
      };

      const timer = setTimeout(() => {
        finish();
        if (fail) {
          reject(new Error("Сервер 500: түр алдаа гарлаа"));
        } else {
          const win = Object.hasOwn(prizes, number);
          resolve({ number, win, prize: win ? prizes[number] : 0 });
        }
      }, delay);

      signal?.addEventListener("abort", onAbort, { once: true });
    });
  }

  return { checkTicket, stats, prizes };
}

/** Хуудас ашиглах сервер: 200–900 мс хоцрол, 10% алдаа. */
const lotteryApi = createMockApi();

if (typeof module !== "undefined" && module.exports) {
  module.exports = { WINNING_NUMBERS, createMockApi, lotteryApi };
}
