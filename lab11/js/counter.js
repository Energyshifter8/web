// Даалгавар 1. createCounter (closure), toggleInSet (immutable Set).

// count хувьсагч зөвхөн буцаасан функцуудаас харагдана (closure).
// Гаднаас counter.count = 100 гэж өөрчлөх боломжгүй.
const createCounter = (start = 0) => {
  let count = start;
  return {
    increment: () => ++count,
    decrement: () => --count,
    reset: () => (count = start),
    value: () => count
  };
};

// Анхны Set-ийг өөрчлөхгүй: хуулбар үүсгээд value-г нэмнэ эсвэл хасна.
const toggleInSet = (set, value) => {
  const next = new Set(set);
  if (next.has(value)) {
    next.delete(value);
  } else {
    next.add(value);
  }
  return next;
};
