// Three Ruby methods ported to JS with array methods, no for loops.

const cars = [
  { make: "Toyota", model: "Camry", price: 62000, km: 48000 },
  { make: "Nissan", model: "Patrol", price: 185000, km: 22000 },
  { make: "Toyota", model: "Land Cruiser", price: 240000, km: 15000 },
  { make: "Honda", model: "Civic", price: 45000, km: 91000 },
  { make: "Nissan", model: "Sunny", price: 28000, km: 134000 },
  { make: "Honda", model: "Accord", price: 58000, km: 67000 },
  { make: "Toyota", model: "Corolla", price: 39000, km: 112000 },
];

// Ruby: cars.group_by { |c| c[:make] }
const groupByMake = (list) =>
  list.reduce((groups, car) => {
    (groups[car.make] ??= []).push(car);
    return groups;
  }, {});

// Ruby: cars.sum { |c| c[:price] }
const sumPrices = (list) => list.reduce((total, { price }) => total + price, 0);

// Ruby: cars.max_by(5) { |c| c[:km] }
const top5ByKm = (list) => [...list].sort((a, b) => b.km - a.km).slice(0, 5);

const grouped = groupByMake(cars);
console.log("group by make:");
Object.entries(grouped).forEach(([make, list]) =>
  console.log(`  ${make}: ${list.map(({ model }) => model).join(", ")}`)
);

console.log(`\nsum prices: ${sumPrices(cars).toLocaleString("en-US")} AED`);

console.log("\ntop 5 by km:");
top5ByKm(cars).forEach(({ make, model, km }, i) =>
  console.log(`  ${i + 1}. ${make} ${model}: ${km.toLocaleString("en-US")} km`)
);

console.log(`\noriginal order kept: ${cars[0].model} is still first`);
