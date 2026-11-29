// debounce: wait until calls stop for `wait` ms, then run `fn` once with the last arguments.
// `timer` lives in debounce's scope; the returned function closes over it, so every call
// sees and resets the same timer. That shared, private variable is the closure.

function debounce(fn, wait) {
  let timer;
  return function (...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), wait);
  };
}

const search = debounce((query) => console.log(`API call: search "${query}"`), 300);

["t", "to", "toy", "toyo", "toyota"].forEach((query, i) => {
  setTimeout(() => {
    console.log(`typed "${query}"`);
    search(query);
  }, i * 100);
});

module.exports = debounce;
