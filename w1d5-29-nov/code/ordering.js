// Event-loop ordering drills. Each drill has my prediction; `node ordering.js`
// runs them one after another and checks the real order.

const drills = [
  {
    name: "Lesson example: sync, microtasks, then the timer",
    predict: "1 6 3 5 4 2",
    run: (log) => {
      log(1);
      setTimeout(() => log(2), 0);
      Promise.resolve()
        .then(() => log(3))
        .then(() => log(4));
      queueMicrotask(() => log(5));
      log(6);
    },
  },
  {
    name: "Self-check: log, timer, promise, log",
    predict: "1 4 3 2",
    run: (log) => {
      log(1);
      setTimeout(() => log(2));
      Promise.resolve().then(() => log(3));
      log(4);
    },
  },
  {
    name: "The promise executor runs synchronously",
    predict: "A B D C",
    run: (log) => {
      log("A");
      new Promise((resolve) => {
        log("B");
        resolve();
      }).then(() => log("C"));
      log("D");
    },
  },
  {
    name: "Code after await is a microtask",
    predict: "1 2 4 3",
    run: (log) => {
      async function f() {
        log(2);
        await null;
        log(3);
      }
      log(1);
      f();
      log(4);
    },
  },
  {
    name: "Microtasks queued inside a timer run before the next timer",
    predict: "t1 m1 t2",
    run: (log) => {
      setTimeout(() => {
        log("t1");
        Promise.resolve().then(() => log("m1"));
      });
      setTimeout(() => log("t2"));
    },
  },
  {
    name: "Shorter delay wins, not the order they were set",
    predict: "fast slow",
    run: (log) => {
      setTimeout(() => log("slow"), 20);
      setTimeout(() => log("fast"), 0);
    },
  },
  {
    name: "async function returns a promise, even with a plain value",
    predict: "promise 42",
    run: (log) => {
      async function answer() {
        return 42;
      }
      const result = answer();
      log(result instanceof Promise ? "promise" : "value");
      result.then(log);
    },
  },
  {
    name: "Promise.all rejects on the first failure; allSettled reports all",
    predict: "all:rejected:B allSettled:fulfilled,rejected,fulfilled",
    run: (log) => {
      const ok = (v, ms) => new Promise((res) => setTimeout(() => res(v), ms));
      const fail = (v, ms) => new Promise((_, rej) => setTimeout(() => rej(new Error(v)), ms));

      Promise.all([ok("A", 5), fail("B", 10), ok("C", 15)])
        .then(() => log("all:fulfilled"))
        .catch((error) => log(`all:rejected:${error.message}`));

      Promise.allSettled([ok("A", 5), fail("B", 10), ok("C", 15)]).then((results) =>
        log(`allSettled:${results.map((r) => r.status).join(",")}`)
      );
    },
  },
];

const runDrill = ({ run }) =>
  new Promise((done) => {
    const out = [];
    run((value) => out.push(String(value)));
    setTimeout(() => done(out.join(" ")), 50);
  });

(async () => {
  let correct = 0;
  for (const drill of drills) {
    const actual = await runDrill(drill);
    const ok = actual === drill.predict;
    if (ok) correct++;
    console.log(`${ok ? "✅" : "❌"} ${drill.name}`);
    console.log(`     predicted: ${drill.predict}`);
    console.log(`     actual:    ${actual}`);
  }
  console.log(`\n${correct}/${drills.length} predictions correct`);
})();
