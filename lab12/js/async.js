// Даалгавар 1. sleep, withTimeout, retry — асинхрон туслах функцууд.

/** withTimeout хугацаа хэтэрвэл энэ алдааг шиднэ. */
class TimeoutError extends Error {
  constructor(ms) {
    super(`${ms} мс-д хариу ирсэнгүй`);
    this.name = "TimeoutError";
  }
}

/** fetch-ийн цуцлалттай ижил нэртэй ("AbortError") алдаа. */
function makeAbortError() {
  return new DOMException("Хэрэглэгч цуцалсан", "AbortError");
}

/**
 * ms миллисекунд хүлээгээд resolve болно.
 * signal өгвөл цуцлах үед шууд AbortError-оор reject болно.
 */
function sleep(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(makeAbortError());
      return;
    }

    const onAbort = () => {
      clearTimeout(timer);
      reject(makeAbortError());
    };

    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);

    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

/**
 * promise ms дотор дуусахгүй бол TimeoutError-оор reject болно.
 * Promise.race: аль нь түрүүлж дуусна, тэрний үр дүн гарна.
 */
function withTimeout(promise, ms) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new TimeoutError(ms)), ms);
  });
  // Promise түрүүлж дуусвал timer-ийг цэвэрлэнэ.
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

/**
 * fn-ийг алдаа гарвал дахин дуудна: нийт 1 + retries удаа.
 * Хэрэглэгч цуцалсан (AbortError) бол дахин оролдохгүй.
 */
async function retry(fn, { retries = 2, delay = 100, signal } = {}) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await fn(attempt);
    } catch (err) {
      if (err?.name === "AbortError" || attempt > retries) {
        throw err;
      }
      await sleep(delay, signal);
    }
  }
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { TimeoutError, makeAbortError, sleep, withTimeout, retry };
}
