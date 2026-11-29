const PAGE_SIZE = 20;
const STORAGE_KEY = "carfinder:favourites";

const params = new URLSearchParams(location.search);
const DEMO = params.get("demo");
const CARS_URL = DEMO === "error" ? "missing-cars.json" : "cars.json";

let cars = [];
let loaded = false;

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
const retryButton = document.querySelector("#retry");
const results = document.querySelector("#results");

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
  if (!loaded) return;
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

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function loadCars() {
  loaded = false;
  retryButton.hidden = true;
  results.setAttribute("aria-busy", "true");
  status.textContent = "Loading cars…";
  grid.replaceChildren();
  sentinel.textContent = "";

  try {
    if (DEMO === "slow") await wait(2000);
    const response = await fetch(CARS_URL);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    cars = await response.json();
    loaded = true;
    applyFilters();
  } catch (error) {
    status.textContent = `Couldn't load cars (${error.message}).`;
    retryButton.hidden = false;
  } finally {
    results.removeAttribute("aria-busy");
  }
}

retryButton.addEventListener("click", loadCars);

loadCars();
