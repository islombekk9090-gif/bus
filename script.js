const menuButton = document.querySelector(".menu-button");
const navLinks = document.querySelector(".nav-links");
const authModal = document.querySelector("#auth-modal");
const authForm = document.querySelector("#auth-form");
const authTitle = document.querySelector("#auth-title");
const authSubtitle = document.querySelector(".auth-subtitle");
const authSubmit = document.querySelector(".auth-submit");
const landingContent = document.querySelector("#landing-content");
const landingFooter = document.querySelector("#landing-footer");
const busApp = document.querySelector("#bus-app");
const busGrid = document.querySelector("#bus-grid");
const busSearchForm = document.querySelector("#bus-search-form");
const busSearchInput = document.querySelector("#bus-search-input");
const busEmpty = document.querySelector("#bus-empty");
const busTotal = document.querySelector("#bus-total");
const mapModal = document.querySelector("#map-modal");
const mapTitle = document.querySelector("#map-title");
const mapError = document.querySelector("#map-error");
let routeMap;
let routeMapLayers;
let authMode = "login";
const backgroundPicker = document.querySelector(".background-picker");
const backgroundToggle = document.querySelector(".background-toggle");
const backgroundOptions = document.querySelector("#background-options");

function setPageBackground(color) {
  document.documentElement.style.setProperty("--page-background", color);
  document.documentElement.style.setProperty("--hero-background", color);
  localStorage.setItem("yolimanBackground", color);
  backgroundOptions.querySelectorAll("button").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.background === color));
  });
}

const availableBackgrounds = Array.from(backgroundOptions.querySelectorAll("[data-background]"))
  .map((button) => button.dataset.background);
const storedBackground = localStorage.getItem("yolimanBackground");
const savedBackground = availableBackgrounds.includes(storedBackground) ? storedBackground : "#ffffff";
setPageBackground(savedBackground);

backgroundToggle.addEventListener("click", () => {
  const isExpanded = backgroundToggle.getAttribute("aria-expanded") === "true";
  backgroundToggle.setAttribute("aria-expanded", String(!isExpanded));
  backgroundOptions.hidden = isExpanded;
});

backgroundOptions.addEventListener("click", (event) => {
  const swatch = event.target.closest("[data-background]");
  if (!swatch) return;
  setPageBackground(swatch.dataset.background);
  backgroundOptions.hidden = true;
  backgroundToggle.setAttribute("aria-expanded", "false");
});

document.addEventListener("click", (event) => {
  if (!backgroundPicker.contains(event.target)) {
    backgroundOptions.hidden = true;
    backgroundToggle.setAttribute("aria-expanded", "false");
  }
});

const districts = [
  "Chilonzor", "Yunusobod", "Sergeli", "Olmazor", "Mirobod", "Yakkasaroy",
  "Yashnobod", "Shayxontohur", "Uchtepa", "Bektemir", "Mirzo Ulug'bek", "Yangihayot",
];

const districtCoordinates = {
  Chilonzor: [41.275, 69.203],
  Yunusobod: [41.365, 69.285],
  Sergeli: [41.226, 69.218],
  Olmazor: [41.34, 69.21],
  Mirobod: [41.29, 69.27],
  Yakkasaroy: [41.28, 69.25],
  Yashnobod: [41.29, 69.33],
  Shayxontohur: [41.32, 69.24],
  Uchtepa: [41.30, 69.17],
  Bektemir: [41.23, 69.35],
  "Mirzo Ulug'bek": [41.34, 69.33],
  Yangihayot: [41.21, 69.20],
};

const stopLabels = [
  "Metro bekati", "Bozor", "Markaz", "Shifoxona", "Bog'", "Maktab", "Bekat",
  "Sport majmuasi", "Savdo markazi", "Temir yo'l bekati",
];

function routeTime(totalMinutes) {
  const hours = Math.floor(totalMinutes / 60) % 24;
  const minutes = totalMinutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

const busRoutes = Array.from({ length: 200 }, (_, index) => {
  const start = districts[index % districts.length];
  const end = districts[(index * 5 + 7) % districts.length];
  const stops = [start];

  for (let stop = 1; stop < 5 + (index % 4); stop += 1) {
    const district = districts[(index + stop * 3) % districts.length];
    const label = stopLabels[(index * 2 + stop) % stopLabels.length];
    stops.push(`${district} ${label}`);
  }
  stops.push(end);

  return {
    number: index + 1,
    name: `${start} — ${end}`,
    path: stops.map((stop) => {
      const district = districts.find((name) => stop.startsWith(name)) || start;
      return districtCoordinates[district];
    }),
    firstBus: routeTime(330 + (index % 75)),
    lastBus: routeTime(1290 + (index % 90)),
    interval: 8 + (index % 9),
    stops,
  };
});

function renderBuses(routes) {
  busGrid.innerHTML = routes.map((route) => `
    <article class="bus-card">
      <div class="bus-card-heading">
        <span class="bus-number">${route.number}</span>
        <span class="bus-card-main">
          <strong>${route.name}</strong>
          <small>${route.firstBus}–${route.lastBus} · Har ${route.interval} daqiqada</small>
        </span>
      </div>
      <div class="bus-card-actions">
        <button class="bus-map-button" type="button" data-map-route="${route.number}">Xaritada ko'rish</button>
        <details class="bus-stops">
          <summary>Bekatlarni ko'rish <span aria-hidden="true">⌄</span></summary>
          <div class="bus-card-details">
            <ol>${route.stops.map((stop) => `<li>${stop}</li>`).join("")}</ol>
          </div>
        </details>
      </div>
    </article>
  `).join("");
  busTotal.textContent = String(routes.length);
  busEmpty.hidden = routes.length !== 0;
}

function filterBuses(query) {
  const term = query.trim().toLocaleLowerCase();
  renderBuses(busRoutes.filter((route) =>
    String(route.number).includes(term)
      || route.name.toLocaleLowerCase().includes(term)
      || route.stops.some((stop) => stop.toLocaleLowerCase().includes(term)),
  ));
}

renderBuses(busRoutes);

busSearchInput.addEventListener("input", () => filterBuses(busSearchInput.value));
busSearchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  filterBuses(busSearchInput.value);
});

function showRouteOnMap(routeNumber) {
  const route = busRoutes.find((item) => item.number === routeNumber);
  if (!route) return;

  mapTitle.textContent = `${route.number}-avtobus · ${route.name}`;
  mapModal.hidden = false;
  document.body.style.overflow = "hidden";

  if (!window.L) {
    mapError.hidden = false;
    mapError.textContent = "Xarita yuklanmadi. Internet ulanishini tekshirib qayta urinib ko'ring.";
    return;
  }

  mapError.hidden = true;
  if (!routeMap) {
    routeMap = window.L.map("route-map").setView([41.2995, 69.2401], 11);
    window.L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(routeMap);
    routeMapLayers = window.L.layerGroup().addTo(routeMap);
  }

  routeMapLayers.clearLayers();
  const start = route.path[0];
  const end = route.path[route.path.length - 1];
  const centerLatitude = (start[0] + end[0]) / 2;
  const centerLongitude = (start[1] + end[1]) / 2;
  document.querySelector("#open-full-map").href =
    `https://www.openstreetmap.org/?mlat=${centerLatitude}&mlon=${centerLongitude}#map=12/${centerLatitude}/${centerLongitude}`;
  const line = window.L.polyline(route.path, {
    color: "#168a65",
    weight: 5,
    opacity: 0.85,
  }).addTo(routeMapLayers);

  window.L.circleMarker(start, {
    radius: 8,
    color: "#ffffff",
    weight: 3,
    fillColor: "#168a65",
    fillOpacity: 1,
  }).bindPopup(`Boshlanish: ${route.stops[0]}`).addTo(routeMapLayers);

  window.L.circleMarker(end, {
    radius: 8,
    color: "#ffffff",
    weight: 3,
    fillColor: "#e56b52",
    fillOpacity: 1,
  }).bindPopup(`Tugash: ${route.stops[route.stops.length - 1]}`).addTo(routeMapLayers);

  routeMap.fitBounds(line.getBounds(), { padding: [32, 32], maxZoom: 13 });
  window.setTimeout(() => routeMap.invalidateSize(), 100);
}

busGrid.addEventListener("click", (event) => {
  const mapButton = event.target.closest("[data-map-route]");
  if (mapButton) showRouteOnMap(Number(mapButton.dataset.mapRoute));
});

function closeMapModal() {
  mapModal.hidden = true;
  document.body.style.overflow = "";
}

document.querySelector(".map-close").addEventListener("click", closeMapModal);
mapModal.addEventListener("click", (event) => {
  if (event.target === mapModal) closeMapModal();
});

function setAuthenticatedView(isAuthenticated) {
  document.body.classList.toggle("authenticated", isAuthenticated);
  landingContent.hidden = isAuthenticated;
  landingFooter.hidden = isAuthenticated;
  busApp.hidden = !isAuthenticated;
  navLinks.hidden = isAuthenticated;
  document.querySelector("#app-nav").hidden = !isAuthenticated;
  menuButton.hidden = isAuthenticated;
}

function openAuthModal(mode) {
  authMode = mode;
  authModal.classList.toggle("register-mode", mode === "register");

  authTitle.textContent = mode === "register" ? "Hisob yarating" : "Xush kelibsiz";
  authSubtitle.textContent =
    mode === "register"
      ? "Yo'liman platformasidan to'liq foydalaning"
      : "Yo'liman hisobingiz bilan davom eting";
  authSubmit.textContent = mode === "register" ? "Ro'yxatdan o'tish" : "Kirish";
  document.querySelector("#auth-message").textContent = "";

  authModal.hidden = false;
  document.body.style.overflow = "hidden";
  document.querySelector("#auth-phone").focus();
  navLinks.classList.remove("open");
  menuButton.setAttribute("aria-expanded", "false");
}

function closeAuthModal() {
  authModal.hidden = true;
  document.body.style.overflow = "";
}

document.querySelectorAll("[data-auth]").forEach((button) => {
  button.addEventListener("click", () => openAuthModal(button.dataset.auth));
});

document.querySelector(".auth-close").addEventListener("click", closeAuthModal);

authModal.addEventListener("click", (event) => {
  if (event.target === authModal) closeAuthModal();
});

authForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const message = document.querySelector("#auth-message");
  const fullNameInput = document.querySelector("#full-name");
  const phoneInput = document.querySelector("#auth-phone");
  const passwordInput = document.querySelector("#auth-password");
  const phone = phoneInput.value.trim();
  const password = passwordInput.value;

  if (authMode === "register" && fullNameInput.value.trim().length < 2) {
    message.textContent = "Ism va familiyangizni kiriting.";
    fullNameInput.focus();
    return;
  }

  const users = JSON.parse(localStorage.getItem("yolimanUsers") || "[]");
  const existingUser = users.find((user) => user.phone === phone);

  if (authMode === "register") {
    if (existingUser) {
      message.textContent = "Bu telefon raqami bilan hisob mavjud.";
      phoneInput.focus();
      return;
    }

    users.push({
      fullName: fullNameInput.value.trim(),
      phone,
      password,
    });
    localStorage.setItem("yolimanUsers", JSON.stringify(users));
    localStorage.setItem(
      "yolimanSession",
      JSON.stringify({ fullName: fullNameInput.value.trim(), phone }),
    );
    message.textContent = "Ro'yxatdan o'tdingiz.";
    updateAuthButtons(fullNameInput.value.trim());
  } else {
    if (!existingUser) {
      message.textContent = "Bu telefon raqamiga ega hisob topilmadi.";
      phoneInput.focus();
      return;
    }

    if (existingUser.password !== password) {
      message.textContent = "Parol noto'g'ri.";
      passwordInput.focus();
      return;
    }

    localStorage.setItem(
      "yolimanSession",
      JSON.stringify({ fullName: existingUser.fullName, phone }),
    );
    message.textContent = "Kirish muvaffaqiyatli.";
    updateAuthButtons(existingUser.fullName);
  }

  authForm.reset();
  window.setTimeout(() => {
    closeAuthModal();
    document.querySelector("#bus-app").scrollIntoView({ behavior: "smooth", block: "start" });
  }, 700);
});

function updateAuthButtons(fullName) {
  setAuthenticatedView(true);
  const authActions = document.querySelector(".auth-actions");
  authActions.innerHTML =
    `<button class="login-button" type="button" id="account-button">${fullName}</button>` +
    '<button class="register-button" type="button" id="logout-button">Chiqish</button>';

  document.querySelector("#logout-button").addEventListener("click", () => {
    localStorage.removeItem("yolimanSession");
    restoreAuthButtons();
  });
}

function restoreAuthButtons() {
  setAuthenticatedView(false);
  document.querySelector(".auth-actions").innerHTML =
    '<button class="login-button" type="button" data-auth="login">Kirish</button>' +
    '<button class="register-button" type="button" data-auth="register">Ro\'yxatdan o\'tish</button>';

  document.querySelectorAll("[data-auth]").forEach((button) => {
    button.addEventListener("click", () => openAuthModal(button.dataset.auth));
  });
}

const session = JSON.parse(localStorage.getItem("yolimanSession") || "null");
if (session) updateAuthButtons(session.fullName);

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !authModal.hidden) closeAuthModal();
  if (event.key === "Escape" && !mapModal.hidden) closeMapModal();
});

menuButton.addEventListener("click", () => {
  const isOpen = navLinks.classList.toggle("open");
  menuButton.setAttribute("aria-expanded", String(isOpen));
});

navLinks.addEventListener("click", (event) => {
  if (event.target.matches("a")) {
    navLinks.classList.remove("open");
    menuButton.setAttribute("aria-expanded", "false");
  }
});
