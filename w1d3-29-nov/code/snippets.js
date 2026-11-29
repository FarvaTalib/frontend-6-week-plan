// 15 predict-then-run snippets. Each one has my prediction in `predict`;
// `node snippets.js` runs it and checks the prediction against the real output.

const snippets = [
  { topic: "coercion", code: `return 1 + "2";`, predict: "12" },
  { topic: "coercion", code: `return "5" - 2;`, predict: 3 },
  { topic: "coercion", code: `return [] + {};`, predict: "[object Object]" },
  { topic: "coercion", code: `return 0 == "";`, predict: true },
  { topic: "coercion", code: `return null == undefined;`, predict: true },
  { topic: "coercion", code: `return NaN === NaN;`, predict: false },
  { topic: "coercion", code: `return [1, 2] === [1, 2];`, predict: false },
  { topic: "coercion", code: `return Boolean([]) && Boolean("0");`, predict: true },
  { topic: "hoisting", code: `const before = x; var x = 5; return before;`, predict: undefined },
  { topic: "hoisting", code: `try { y; } catch (e) { return e.name; } let y = 1;`, predict: "ReferenceError" },
  { topic: "hoisting", code: `return greet(); function greet() { return "hi"; }`, predict: "hi" },
  {
    topic: "hoisting",
    code: `const out = []; for (var i = 0; i < 3; i++) out.push(() => i); return out.map(f => f()).join(",");`,
    predict: "3,3,3",
  },
  {
    topic: "this",
    code: `const car = { make: "Toyota", name() { return this.make; } }; return car.name();`,
    predict: "Toyota",
  },
  {
    topic: "this",
    code: `"use strict"; const car = { make: "Toyota", name() { return this?.make; } }; const fn = car.name; return fn();`,
    predict: undefined,
  },
  {
    topic: "this",
    code: `const car = { make: "Toyota", later() { return [1].map(() => this.make)[0]; } }; return car.later();`,
    predict: "Toyota",
  },
];

let correct = 0;
snippets.forEach(({ topic, code, predict }, i) => {
  const actual = new Function(code)();
  const ok = Object.is(actual, predict);
  if (ok) correct++;
  console.log(`${ok ? "✅" : "❌"} ${String(i + 1).padStart(2)} [${topic}] ${code}`);
  console.log(`      predicted ${JSON.stringify(predict)}, got ${JSON.stringify(actual)}`);
});
console.log(`\n${correct}/${snippets.length} predictions correct`);
