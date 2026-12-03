// Даалгавар 2–3. checkOne, mapLimit, checkMany.

const STATUS_LABELS = {
  win: "Хожсон",
  lose: "Хожоогүй",
  invalid: "Буруу дугаар",
  timeout: "Хугацаа хэтэрсэн",
  error: "Серверийн алдаа",
  aborted: "Цуцалсан",
};

/** Сугалааны дугаар: яг 6 цифр. */
function isValidNumber(value) {
  return /^\d{6}$/.test(value);
}

/** Textarea-ийн текстийг дугааруудад хуваана (зай, мөр, таслал, цэгтэй таслал). */
function parseNumbers(text) {
  return String(text ?? "")
    .split(/[\s,;]+/)
    .filter(Boolean);
}

/**
 * Даалгавар 2. Нэг дугаарыг шалгана. Хэзээ ч throw хийхгүй: алдааг
 * { status: 'invalid' | 'timeout' | 'error' | 'aborted' } болгож буцаана.
 */
async function checkOne(number, options = {}) {
  const {
    api = globalThis.lotteryApi,
    timeout = 1000,
    retries = 1,
    retryDelay = 100,
    signal,
  } = options;

  const value = String(number ?? "").trim();

  if (!isValidNumber(value)) {
    return { number: value, status: "invalid", attempts: 0, message: "6 оронтой тоо байх ёстой" };
  }
  if (signal?.aborted) {
    return { number: value, status: "aborted", attempts: 0, message: "Хэрэглэгч цуцалсан" };
  }

  let attempts = 0;

  // Нэг оролдлого: timeout болвол сервер рүү явсан хүсэлтийг ч цуцална.
  const attempt = () => {
    attempts++;
    const controller = new AbortController();
    const stop = () => controller.abort();
    signal?.addEventListener("abort", stop, { once: true });

    return withTimeout(api.checkTicket(value, { signal: controller.signal }), timeout).finally(
      () => {
        controller.abort();
        signal?.removeEventListener("abort", stop);
      },
    );
  };

  try {
    const res = await retry(attempt, { retries, delay: retryDelay, signal });
    if (res.win) {
      return {
        number: value,
        status: "win",
        prize: res.prize,
        attempts,
        message: `${res.prize.toLocaleString("mn-MN")}₮ хожсон`,
      };
    }
    return { number: value, status: "lose", prize: 0, attempts, message: "Энэ удаа хожоогүй" };
  } catch (err) {
    let status = "error";
    if (err?.name === "AbortError") status = "aborted";
    else if (err?.name === "TimeoutError") status = "timeout";
    return { number: value, status, attempts, message: err?.message ?? String(err) };
  }
}

/**
 * Даалгавар 3. items-ийн элемент бүрт fn-ийг дуудна, гэхдээ нэгэн зэрэг
 * хамгийн ихдээ limit ширхэг. Үр дүн оролтын дарааллаар.
 */
async function mapLimit(items, limit, fn) {
  if (!(limit === Infinity || (Number.isInteger(limit) && limit >= 1))) {
    throw new RangeError("limit нь 1-ээс их бүхэл тоо байх ёстой");
  }

  const list = Array.from(items);
  const results = new Array(list.length);
  let next = 0;
  let failed = false;

  // Worker бүр дараагийн чөлөөтэй элементийг авна.
  async function worker() {
    while (!failed && next < list.length) {
      const i = next++;
      try {
        results[i] = await fn(list[i], i);
      } catch (err) {
        failed = true;
        throw err;
      }
    }
  }

  const workerCount = Math.min(limit, list.length);
  await Promise.all(Array.from({ length: workerCount }, () => worker()));
  return results;
}

/**
 * Даалгавар 3. Олон дугаарыг limit-ээр хязгаарлан шалгана.
 * onResult(result, index) — дугаар бүр дуусах бүрт (дуусах дарааллаар).
 */
function checkMany(numbers, { limit = 3, onResult, ...checkOptions } = {}) {
  return mapLimit(numbers, limit, async (number, index) => {
    const result = await checkOne(number, checkOptions);
    onResult?.(result, index);
    return result;
  });
}

/** Төлөв бүрээр тоолно: { win: 1, lose: 3, ... }. */
function summarize(results) {
  const counts = Object.fromEntries(Object.keys(STATUS_LABELS).map((s) => [s, 0]));
  for (const r of results) counts[r.status]++;
  return counts;
}

/** Даалгавар 5. checkMany-г limit-тэй ажиллуулж, зарцуулсан хугацааг мс-ээр буцаана. */
async function measureCheck(numbers, limit, options = {}) {
  const started = performance.now();
  await checkMany(numbers, { ...options, limit });
  return performance.now() - started;
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    STATUS_LABELS,
    isValidNumber,
    parseNumbers,
    checkOne,
    mapLimit,
    checkMany,
    summarize,
    measureCheck,
  };
}
