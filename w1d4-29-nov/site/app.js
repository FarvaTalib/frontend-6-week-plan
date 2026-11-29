const PAGE_SIZE = 20;
const STORAGE_KEY = "carfinder:favourites";

const MODELS = {
  Honda: [["Civic", "Sedan"], ["Accord", "Sedan"], ["CR-V", "SUV"], ["Jazz", "Hatchback"]],
  Hyundai: [["Elantra", "Sedan"], ["Tucson", "SUV"], ["Santa Fe", "SUV"], ["i10", "Hatchback"]],
  Kia: [["Cerato", "Sedan"], ["Sportage", "SUV"], ["Sorento", "SUV"], ["Picanto", "Hatchback"]],
  Mazda: [["Mazda 3", "Sedan"], ["Mazda 6", "Sedan"], ["CX-5", "SUV"], ["Mazda 2", "Hatchback"]],
  Nissan: [["Sunny", "Sedan"], ["Altima", "Sedan"], ["Patrol", "SUV"], ["X-Trail", "SUV"]],
  Toyota: [["Corolla", "Sedan"], ["Camry", "Sedan"], ["Land Cruiser", "SUV"], ["Yaris", "Hatchback"]],
};
const CITIES = ["Dubai", "Abu Dhabi", "Sharjah", "Ajman", "Ras Al Khaimah"];

// 240 made-up cars. A seeded random keeps them the same on every load,
// so a saved car id always points at the same car.
function makeCars(count) {
  let seed = 42;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pick = (list) => list[Math.floor(random() * list.length)];

  return Array.from({ length: count }, (_, i) => {
    const make = pick(Object.keys(MODELS));
    const [model, body] = pick(MODELS[make]);
    const year = 2015 + Math.floor(random() * 10);
    return {
      id: `car-${i + 1}`,
      title: `${year} ${make} ${model}`,
      make,
      body,
      year,
      km: Math.round(((2025 - year) * 15000 * (0.5 + random())) / 100) * 100,
      price: Math.round((20000 + random() * 180000) / 500) * 500,
      location: pick(CITIES),
      listedAt: count - i,
    };
  });
}

const cars = makeCars(240);

function loadFavourites() {
  try {
    return new Set(JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? []);
  } catch {
    return new Set();
  }
}

function saveFavourites() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...favourites]));
  } catch {
    // Storage can be full or blocked (private mode); favourites still work until reload.
  }
}

const favourites = loadFavourites();

const form = document.querySelector("#filters");
const grid = document.querySelector(".card-grid");
const status = document.querySelector(".result-count");
const sentinel = document.querySelector("#load-more");
const savedCount = document.querySelector(".saved-count");
const template = document.querySelector("#card-template");

const formatNumber = (n) => n.toLocaleString("en-US");

const sorters = {
  newest: (a, b) => b.listedAt - a.listedAt,
  "price-asc": (a, b) => a.price - b.price,
  "price-desc": (a, b) => b.price - a.price,
  mileage: (a, b) => a.km - b.km,
};

let matches = [];
let shown = 0;

function readFilters() {
  const data = new FormData(form);
  return {
    make: data.get("make"),
    min: Number(data.get("price_min")) || 0,
    max: Number(data.get("price_max")) || Infinity,
    bodies: data.getAll("body"),
    savedOnly: data.has("saved_only"),
    sort: data.get("sort"),
  };
}

function applyFilters() {
  const { make, min, max, bodies, savedOnly, sort } = readFilters();
  matches = cars
    .filter((car) => !make || car.make === make)
    .filter((car) => car.price >= min && car.price <= max)
    .filter((car) => bodies.length === 0 || bodies.includes(car.body))
    .filter((car) => !savedOnly || favourites.has(car.id))
    .sort(sorters[sort]);

  grid.replaceChildren();
  shown = 0;
  appendPage();
}

function renderCard(car) {
  const item = template.content.cloneNode(true);
  const saved = favourites.has(car.id);
  const button = item.querySelector(".favourite");

  item.querySelector(".card").dataset.id = car.id;
  item.querySelector(".card-link").textContent = car.title;
  item.querySelector(".km").textContent = `${formatNumber(car.km)} km`;
  item.querySelector(".body").textContent = car.body;
  item.querySelector(".location").textContent = car.location;
  item.querySelector(".price").textContent = `AED ${formatNumber(car.price)}`;
  button.setAttribute("aria-pressed", String(saved));
  button.setAttribute("aria-label", `Save ${car.title}`);
  return item;
}

function appendPage() {
  const page = matches.slice(shown, shown + PAGE_SIZE);
  const fragment = document.createDocumentFragment();
  page.forEach((car) => fragment.append(renderCard(car)));
  grid.append(fragment);
  shown += page.length;
  updateStatus();

  // If the sentinel is still on screen after appending, the observer won't fire
  // again on its own (nothing "changed"), so re-observe to get a fresh check.
  observer.unobserve(sentinel);
  if (shown < matches.length) observer.observe(sentinel);
}

function updateStatus() {
  const total = matches.length;
  status.textContent =
    total === 0
      ? "No cars match these filters"
      : `${formatNumber(total)} ${total === 1 ? "car matches" : "cars match"} · showing ${shown}`;
  sentinel.textContent = total > 0 && shown === total ? `That's all ${formatNumber(total)} cars.` : "";
  savedCount.textContent = `(${favourites.size})`;
}

const observer = new IntersectionObserver(
  (entries) => {
    if (entries[0].isIntersecting) appendPage();
  },
  { rootMargin: "200px" }
);

// One listener for every card, now and later: the click bubbles up to the grid.
grid.addEventListener("click", (event) => {
  const button = event.target.closest(".favourite");
  if (!button) return;

  const { id } = button.closest(".card").dataset;
  if (favourites.has(id)) favourites.delete(id);
  else favourites.add(id);

  button.setAttribute("aria-pressed", String(favourites.has(id)));
  saveFavourites();
  updateStatus();
});

form.addEventListener("input", applyFilters);

form.addEventListener("submit", (event) => {
  event.preventDefault();
  applyFilters();
  document.querySelector("#results").focus();
});

// "reset" fires before the fields are cleared, so filter on the next tick.
form.addEventListener("reset", () => setTimeout(applyFilters));

// Another tab changed the favourites: pick up the new list.
window.addEventListener("storage", (event) => {
  if (event.key !== STORAGE_KEY) return;
  const latest = loadFavourites();
  favourites.clear();
  latest.forEach((id) => favourites.add(id));
  applyFilters();
});

applyFilters();
