// Даалгавар 7. Автомат тестэр. Ажиллуулах: node tests/run-tests.js
// Даалгавар 1–3: 40 тест, даалгавар 4: 5 тест (хуурамч DOM дээр). Нийт 45.

const assert = require("node:assert/strict");

// Хөтөч дээр файлууд нийтлэг (global) хүрээнд ачаалагддаг тул Node дээр ч
// мөн адил global болгоно.
Object.assign(globalThis, require("../js/async.js"));
Object.assign(globalThis, require("../js/mockApi.js"));
Object.assign(globalThis, require("../js/checker.js"));
Object.assign(globalThis, require("../js/ui.js"));

/* ─── Жижиг тест runner ─── */

const groups = [];
let current;

function group(name, fn) {
  current = { name, tests: [] };
  groups.push(current);
  fn();
}

function test(name, fn) {
  current.tests.push({ name, fn });
}

/** Тест бүр хамгийн ихдээ 3 секунд. */
function runOne(fn) {
  return withTimeout(Promise.resolve().then(fn), 3000);
}

/** Хэдэн мс зарцуулсныг буцаана. */
async function timed(fn) {
  const t0 = performance.now();
  const value = await fn();
  return { ms: performance.now() - t0, value };
}

/** Хоцрол, алдааг тогтмол болгосон жишиг сервер. */
function fixedApi(delay = 20, fail = () => false) {
  return createMockApi({ delay: typeof delay === "function" ? delay : () => delay, fail });
}

/* ─── Даалгавар 1. sleep, withTimeout, retry (12) ─── */

group("Даалгавар 1. sleep, withTimeout, retry", () => {
  test("sleep нь Promise буцаана", () => {
    const p = sleep(1);
    assert.ok(p instanceof Promise);
    return p;
  });

  test("sleep(50) дор хаяж ~50 мс хүлээнэ", async () => {
    const { ms } = await timed(() => sleep(50));
    assert.ok(ms >= 45, `${ms} мс`);
  });

  test("sleep: аль хэдийн цуцалсан signal → AbortError", async () => {
    const c = new AbortController();
    c.abort();
    await assert.rejects(sleep(1000, c.signal), { name: "AbortError" });
  });

  test("sleep: дундаас цуцалбал шууд AbortError", async () => {
    const c = new AbortController();
    setTimeout(() => c.abort(), 20);
    const t0 = performance.now();
    await assert.rejects(sleep(1000, c.signal), { name: "AbortError" });
    assert.ok(performance.now() - t0 < 200);
  });

  test("withTimeout: хурдан promise-ийн утгыг буцаана", async () => {
    const value = await withTimeout(sleep(10).then(() => 42), 200);
    assert.equal(value, 42);
  });

  test("withTimeout: удаан promise → TimeoutError", async () => {
    await assert.rejects(withTimeout(sleep(300), 30), { name: "TimeoutError" });
  });

  test("withTimeout: удаан promise-ийг хүлээхгүй, ms-д reject болно", async () => {
    const t0 = performance.now();
    await withTimeout(sleep(500), 40).catch(() => {});
    assert.ok(performance.now() - t0 < 200);
  });

  test("withTimeout: анхны алдааг өөрчлөхгүй дамжуулна", async () => {
    const err = new Error("эвдэрсэн");
    await assert.rejects(withTimeout(Promise.reject(err), 100), (e) => e === err);
  });

  test("retry: эхний удаа амжилттай бол fn-ийг 1 удаа дуудна", async () => {
    let calls = 0;
    const value = await retry(async () => ++calls, { retries: 3, delay: 1 });
    assert.equal(value, 1);
    assert.equal(calls, 1);
  });

  test("retry: 2 алдааны дараа амжилттай болно (3 дуудлага)", async () => {
    let calls = 0;
    const value = await retry(
      async () => {
        calls++;
        if (calls < 3) throw new Error("түр алдаа");
        return "ok";
      },
      { retries: 2, delay: 1 },
    );
    assert.equal(value, "ok");
    assert.equal(calls, 3);
  });

  test("retry: оролдлого дуусвал сүүлийн алдааг шиднэ (1 + retries дуудлага)", async () => {
    let calls = 0;
    await assert.rejects(
      retry(
        async () => {
          calls++;
          throw new Error(`алдаа ${calls}`);
        },
        { retries: 2, delay: 1 },
      ),
      { message: "алдаа 3" },
    );
    assert.equal(calls, 3);
  });

  test("retry: AbortError-ийг дахин оролдохгүй", async () => {
    let calls = 0;
    await assert.rejects(
      retry(
        async () => {
          calls++;
          throw makeAbortError();
        },
        { retries: 5, delay: 1 },
      ),
      { name: "AbortError" },
    );
    assert.equal(calls, 1);
  });
});

/* ─── Даалгавар 2. checkOne (12) ─── */

group("Даалгавар 2. checkOne", () => {
  const opts = (api, extra = {}) => ({ api, timeout: 200, retries: 0, retryDelay: 1, ...extra });

  test("хожсон дугаар → win, шагналтай", async () => {
    const r = await checkOne("123456", opts(fixedApi()));
    assert.equal(r.status, "win");
    assert.equal(r.prize, 1000000);
  });

  test("хожоогүй дугаар → lose", async () => {
    const r = await checkOne("654321", opts(fixedApi()));
    assert.equal(r.status, "lose");
    assert.equal(r.prize, 0);
  });

  test("үсэгтэй дугаар → invalid, сервер дуудахгүй", async () => {
    const api = fixedApi();
    const r = await checkOne("12ab56", opts(api));
    assert.equal(r.status, "invalid");
    assert.equal(api.stats.calls, 0);
  });

  test("хоосон, богино, урт дугаар → invalid", async () => {
    const api = fixedApi();
    for (const n of ["", "   ", "12345", "1234567", null]) {
      assert.equal((await checkOne(n, opts(api))).status, "invalid", String(n));
    }
  });

  test("эхэн, төгсгөлийн зайг арилгана", async () => {
    const r = await checkOne("  777777 ", opts(fixedApi()));
    assert.equal(r.number, "777777");
    assert.equal(r.status, "win");
  });

  test("удаан сервер → timeout", async () => {
    const r = await checkOne("654321", opts(fixedApi(500), { timeout: 30 }));
    assert.equal(r.status, "timeout");
  });

  test("timeout болсон хүсэлтийг сервер дээр цуцална", async () => {
    const api = fixedApi(500);
    await checkOne("654321", opts(api, { timeout: 30 }));
    assert.equal(api.stats.active, 0);
  });

  test("серверийн алдаа → error, мессежтэй", async () => {
    const r = await checkOne("654321", opts(fixedApi(10, () => true)));
    assert.equal(r.status, "error");
    assert.match(r.message, /500/);
  });

  test("хүлээж байхад цуцалбал → aborted", async () => {
    const c = new AbortController();
    setTimeout(() => c.abort(), 20);
    const r = await checkOne("654321", opts(fixedApi(500), { signal: c.signal }));
    assert.equal(r.status, "aborted");
  });

  test("хэзээ ч throw хийхгүй: api шууд throw хийсэн ч → error", async () => {
    const api = {
      checkTicket() {
        throw new TypeError("эвдэрсэн api");
      },
    };
    const r = await checkOne("654321", opts(api));
    assert.equal(r.status, "error");
    assert.equal(r.message, "эвдэрсэн api");
  });

  test("retry: эхний удаа алдаа, 2 дахь нь амжилттай → attempts = 2", async () => {
    const api = fixedApi(10, (_number, call) => call === 1);
    const r = await checkOne("777777", opts(api, { retries: 1 }));
    assert.equal(r.status, "win");
    assert.equal(r.attempts, 2);
  });

  test("үр дүн бүр number, status, message-тэй", async () => {
    const api = fixedApi();
    for (const n of ["123456", "654321", "abc"]) {
      const r = await checkOne(n, opts(api));
      assert.equal(typeof r.number, "string");
      assert.ok(Object.hasOwn(STATUS_LABELS, r.status));
      assert.equal(typeof r.message, "string");
    }
  });
});

/* ─── Даалгавар 3. mapLimit, checkMany (16) ─── */

group("Даалгавар 3. mapLimit, checkMany", () => {
  test("mapLimit: үр дүн оролтын дарааллаар (дуусах дараалал өөр байсан ч)", async () => {
    const out = await mapLimit([50, 10, 30], 3, (ms) => sleep(ms).then(() => ms));
    assert.deepEqual(out, [50, 10, 30]);
  });

  test("mapLimit: нэгэн зэрэг limit-ээс хэтрэхгүй", async () => {
    let active = 0;
    let max = 0;
    await mapLimit([1, 2, 3, 4, 5, 6, 7], 2, async () => {
      active++;
      max = Math.max(max, active);
      await sleep(10);
      active--;
    });
    assert.ok(max <= 2, `max = ${max}`);
  });

  test("mapLimit: limit-ийг бүрэн ашиглана", async () => {
    let active = 0;
    let max = 0;
    await mapLimit([1, 2, 3, 4, 5, 6], 3, async () => {
      active++;
      max = Math.max(max, active);
      await sleep(10);
      active--;
    });
    assert.equal(max, 3);
  });

  test("mapLimit: хоосон массив → []", async () => {
    assert.deepEqual(await mapLimit([], 3, async (x) => x), []);
  });

  test("mapLimit: limit нь урттай харьцуулахад их байсан ч ажиллана", async () => {
    assert.deepEqual(await mapLimit([1, 2], 10, async (x) => x * 2), [2, 4]);
  });

  test("mapLimit: fn-д (элемент, индекс) дамжуулна", async () => {
    const out = await mapLimit(["a", "b", "c"], 2, async (x, i) => `${i}${x}`);
    assert.deepEqual(out, ["0a", "1b", "2c"]);
  });

  test("mapLimit: fn алдаа гаргавал reject болно", async () => {
    await assert.rejects(
      mapLimit([1, 2, 3], 2, async (x) => {
        if (x === 2) throw new Error("2 эвдэрсэн");
        return x;
      }),
      { message: "2 эвдэрсэн" },
    );
  });

  test("mapLimit: буруу limit (0, -1, 1.5) → RangeError", async () => {
    for (const limit of [0, -1, 1.5]) {
      await assert.rejects(mapLimit([1], limit, async (x) => x), RangeError);
    }
  });

  test("mapLimit: limit = 1 бол дараалан (хугацаа нийлбэртэй ойролцоо)", async () => {
    const { ms } = await timed(() => mapLimit([30, 30, 30], 1, (x) => sleep(x)));
    assert.ok(ms >= 85, `${ms} мс`);
  });

  test("mapLimit: limit = Infinity бол бүгдийг зэрэг", async () => {
    const { ms } = await timed(() => mapLimit([40, 40, 40, 40], Infinity, (x) => sleep(x)));
    assert.ok(ms < 120, `${ms} мс`);
  });

  test("checkMany: бүх дугаарын үр дүнг оролтын дарааллаар", async () => {
    const numbers = ["123456", "654321", "777777"];
    const out = await checkMany(numbers, { api: fixedApi(), limit: 2, retries: 0 });
    assert.deepEqual(
      out.map((r) => r.number),
      numbers,
    );
  });

  test("checkMany: холимог төлөв (win, lose, invalid)", async () => {
    const out = await checkMany(["123456", "654321", "x"], { api: fixedApi(), retries: 0 });
    assert.deepEqual(
      out.map((r) => r.status),
      ["win", "lose", "invalid"],
    );
  });

  test("checkMany: onResult дугаар бүрт яг 1 удаа", async () => {
    const seen = [];
    await checkMany(["123456", "654321", "111111", "x"], {
      api: fixedApi(),
      retries: 0,
      onResult: (r, i) => seen.push(i),
    });
    assert.deepEqual(
      seen.toSorted((a, b) => a - b),
      [0, 1, 2, 3],
    );
  });

  test("checkMany: сервер рүү нэгэн зэрэг limit-ээс олон хүсэлт явуулахгүй", async () => {
    const api = fixedApi(15);
    await checkMany(["100000", "200000", "300000", "400000", "500000", "600000"], {
      api,
      limit: 2,
      retries: 0,
    });
    assert.equal(api.stats.maxActive, 2);
  });

  test("checkMany: дундаас цуцалбал үлдсэн нь aborted, reject болохгүй", async () => {
    const c = new AbortController();
    setTimeout(() => c.abort(), 30);
    const out = await checkMany(["100000", "200000", "300000", "400000"], {
      api: fixedApi(20),
      limit: 1,
      retries: 0,
      signal: c.signal,
    });
    assert.equal(out[0].status, "lose");
    assert.equal(out.at(-1).status, "aborted");
  });

  test("summarize: төлөв бүрээр тоолно", () => {
    const counts = summarize([{ status: "win" }, { status: "lose" }, { status: "lose" }]);
    assert.deepEqual(counts, { win: 1, lose: 2, invalid: 0, timeout: 0, error: 0, aborted: 0 });
  });
});

/* ─── Даалгавар 4. Хуудас (5) — хуурамч DOM ─── */

/** Тестэд хэрэгтэй хэмжээний жижиг DOM элемент. innerHTML хэрэглэвэл алдаа. */
class FakeElement {
  constructor(tag, doc) {
    this.tagName = tag.toUpperCase();
    this.ownerDocument = doc;
    this.children = [];
    this.text = "";
    this.className = "";
    this.attributes = {};
    this.disabled = false;
    this.value = "";
  }
  get textContent() {
    return this.children.length ? this.children.map((c) => c.textContent).join("") : this.text;
  }
  set textContent(value) {
    this.children = [];
    this.text = String(value);
  }
  set innerHTML(_value) {
    throw new Error("innerHTML хэрэглэж болохгүй");
  }
  append(...nodes) {
    this.children.push(...nodes);
  }
  replaceChildren(...nodes) {
    this.children = nodes;
  }
  setAttribute(name, value) {
    this.attributes[name] = String(value);
  }
  getAttribute(name) {
    return this.attributes[name] ?? null;
  }
}

function fakePage() {
  const doc = { createElement: (tag) => new FakeElement(tag, doc) };
  const make = (tag) => doc.createElement(tag);
  return {
    form: make("form"),
    input: make("textarea"),
    list: make("ol"),
    summary: make("p"),
    submitButton: make("button"),
    cancelButton: make("button"),
  };
}

group("Даалгавар 4. setBusy, showResult, onSubmit, цуцлах", () => {
  test("setBusy(true): илгээх идэвхгүй, цуцлах идэвхтэй, aria-busy", () => {
    const els = fakePage();
    setBusy(els, true);
    assert.equal(els.submitButton.disabled, true);
    assert.equal(els.cancelButton.disabled, false);
    assert.equal(els.form.getAttribute("aria-busy"), "true");
  });

  test("setBusy(false): буцаад хэвийн болно", () => {
    const els = fakePage();
    setBusy(els, true);
    setBusy(els, false);
    assert.equal(els.submitButton.disabled, false);
    assert.equal(els.cancelButton.disabled, true);
    assert.equal(els.form.getAttribute("aria-busy"), "false");
  });

  test("showResult: төлөвийн class, дугаар, тайлбартай мөр нэмнэ", () => {
    const { list } = fakePage();
    const item = showResult(list, { number: "123456", status: "win", message: "1,000,000₮ хожсон" });
    assert.equal(list.children.length, 1);
    assert.equal(item.className, "result result-win");
    assert.match(item.textContent, /123456/);
    assert.match(item.textContent, /Хожсон/);
  });

  test("showResult: хэрэглэгчийн текстийг textContent-ээр (HTML болохгүй)", () => {
    const { list } = fakePage();
    const evil = "<img src=x onerror=alert(1)>";
    const item = showResult(list, { number: evil, status: "invalid", message: "буруу" });
    assert.equal(item.children[0].textContent, evil);
  });

  test("onSubmit + цуцлах: үр дүн гарна, цуцалсны дараа товчнууд хэвийн", async () => {
    const els = fakePage();
    els.input.value = "123456 654321 300000 400000";
    const { onSubmit, cancel } = createChecker(els, { api: fixedApi(40), limit: 1, retries: 0 });

    let prevented = false;
    const running = onSubmit({ preventDefault: () => (prevented = true) });
    assert.equal(els.submitButton.disabled, true);
    setTimeout(cancel, 60);
    const results = await running;

    assert.ok(prevented);
    assert.equal(results.length, 4);
    assert.equal(results[0].status, "win");
    assert.equal(results.at(-1).status, "aborted");
    assert.equal(els.list.children.length, 4);
    assert.equal(els.submitButton.disabled, false);
    assert.equal(els.cancelButton.disabled, true);
    assert.match(els.summary.textContent, /Цуцалсан/);
  });
});

/* ─── Ажиллуулах ─── */

(async () => {
  let passed = 0;
  let total = 0;

  for (const g of groups) {
    let groupPassed = 0;
    console.log(`\n${g.name}`);
    for (const t of g.tests) {
      total++;
      try {
        await runOne(t.fn);
        passed++;
        groupPassed++;
        console.log(`  ✓ ${t.name}`);
      } catch (err) {
        console.log(`  ✗ ${t.name}\n      ${err.message.split("\n")[0]}`);
      }
    }
    console.log(`  ${groupPassed}/${g.tests.length}`);
  }

  console.log(`\nНийт: ${passed}/${total} тест амжилттай`);
  process.exitCode = passed === total ? 0 : 1;
})();
