const STORAGE_KEY = "carsearch:favourites";
const DEBOUNCE_MS = 300;

const params = new URLSearchParams(location.search);
const DEMO = params.get("demo");
const CARS_URL = DEMO === "error" ? "missing-cars.json" : "cars.json";

const form = document.querySelector("#search");
const makeInput = document.querySelector("#make");
const sortSelect = document.querySelector("#sort");
const makesList = document.querySelector("#makes");
const status = document.querySelector("#status");
const retryButton = document.querySelector("#retry");
const results = document.querySelector("#results");
const cardList = document.querySelector("#cards");
const savedCount = document.querySelector("#saved-count");
const template = document.querySelector("#card-template");

let cars = [];

const formatNumber = (n) => n.toLocaleString("en-US");
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function debounce(fn, ms) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
}

function loadFavourites() {
  try {
    return new Set(JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? []);
  } catch {
    return new Set();
  }
}

const favourites = loadFavourites();

function saveFavourites() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...favourites]));
  } catch {
    // Storage full or blocked: favourites still work until the page is closed.
  }
}

function visibleCars() {
  const query = makeInput.value.trim().toLowerCase();
  const direction = sortSelect.value === "desc" ? -1 : 1;
  return cars
    .filter((car) => car.make.toLowerCase().includes(query))
    .toSorted((a, b) => (a.price - b.price) * direction);
}

function renderCard(car) {
  const item = template.content.cloneNode(true);
  const button = item.querySelector(".favourite");
  item.querySelector(".card").dataset.id = car.id;
  item.querySelector(".title").textContent = car.title;
  item.querySelector(".meta").textContent = `${car.body} · ${formatNumber(car.km)} km · ${car.location}`;
  item.querySelector(".price").textContent = `AED ${formatNumber(car.price)}`;
  button.setAttribute("aria-label", `Save ${car.title}`);
  button.setAttribute("aria-pressed", String(favourites.has(car.id)));
  return item;
}

function render() {
  const list = visibleCars();
  cardList.replaceChildren(...list.map(renderCard));
  status.textContent =
    list.length === 0
      ? `No cars match "${makeInput.value.trim()}".`
      : `${formatNumber(list.length)} ${list.length === 1 ? "car" : "cars"} found`;
  savedCount.textContent = String(favourites.size);
}

function fillMakeSuggestions() {
  const makes = [...new Set(cars.map((car) => car.make))].sort();
  makesList.replaceChildren(...makes.map((make) => new Option(make)));
}

async function loadCars() {
  retryButton.hidden = true;
  results.setAttribute("aria-busy", "true");
  status.textContent = "Loading cars…";
  cardList.replaceChildren();

  try {
    if (DEMO === "slow") await wait(2000);
    const response = await fetch(CARS_URL);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    cars = await response.json();
    fillMakeSuggestions();
    render();
  } catch (error) {
    status.textContent = `Couldn't load cars (${error.message}).`;
    retryButton.hidden = false;
  } finally {
    results.removeAttribute("aria-busy");
  }
}

makeInput.addEventListener("input", debounce(render, DEBOUNCE_MS));
sortSelect.addEventListener("change", render);
form.addEventListener("submit", (event) => {
  event.preventDefault();
  render();
});
retryButton.addEventListener("click", loadCars);

cardList.addEventListener("click", (event) => {
  const button = event.target.closest(".favourite");
  if (!button) return;

  const { id } = button.closest(".card").dataset;
  if (favourites.has(id)) favourites.delete(id);
  else favourites.add(id);

  button.setAttribute("aria-pressed", String(favourites.has(id)));
  savedCount.textContent = String(favourites.size);
  saveFavourites();
});

loadCars();
