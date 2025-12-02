console.log("app2.js cargado correctamente");

const Store = {
  get(k, def = null) {
    try {
      const raw = localStorage.getItem(k);
      return raw !== null ? JSON.parse(raw) : def;
    } catch {
      return def;
    }
  },
  set(k, v) {
    localStorage.setItem(k, JSON.stringify(v));
  },
  rm(k) {
    localStorage.removeItem(k);
  }
};

// ============================
// BACKEND / AUTH REAL
// ============================

const API_BASE = "http://localhost:4000";

let menuFromBackend = null;
let currentUser = null;
let authToken = null;

async function loadMenuFromBackend() {
  try {
    const res = await fetch(`${API_BASE}/api/products`);
    if (!res.ok) throw new Error("Error en respuesta de productos");
    const data = await res.json();
    if (Array.isArray(data) && data.length > 0) {
      menuFromBackend = data.map((p) => ({
        id: p._id || p.id,
        name: p.name,
        category: p.category,
        price: p.price,
        img: p.img || "",
        desc: p.desc || "",
        popular: !!p.popular,
      }));
      Store.set("blend_menu_backend", menuFromBackend);
    }
  } catch (err) {
    console.warn("No se pudo cargar el menú desde backend:", err.message);
    const cached = Store.get("blend_menu_backend", null);
    if (cached && Array.isArray(cached)) {
      menuFromBackend = cached;
    }
  }
}

function saveUserSession(token, user) {
  authToken = token;
  currentUser = user;

  Store.set("blend_token", token);
  Store.set("blend_user", {
    id: user.id,
    email: user.email,
    username: user.name,
    loyaltyStamps: user.loyaltyStamps,
    freeCoffees: user.freeCoffees
  });
}

function loadUserFromLocalStorage() {
  const token = Store.get("blend_token", null);
  const user = Store.get("blend_user", null);
  authToken = token;
  currentUser = user;
}

async function apiFetch(path, options = {}) {
  const headers = options.headers || {};
  if (!(options.body instanceof FormData)) {
    headers["Content-Type"] = headers["Content-Type"] || "application/json";
  }
  if (authToken) {
    headers["Authorization"] = `Bearer ${authToken}`;
  }
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers
  });
  return res;
}

// ============================
// Datos del MENÚ
// ============================
const MENU_BASE = [
  // Espresso Bar
  {id:"espresso",  category:"Espresso", name:"Espresso",  price:10, img:"https://plus.unsplash.com/premium_photo-1669687924558-386bff1a0469?q=80&w=688&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D", desc:"Shot de café intenso y vibrante.", popular:true},
  {id:"americano", category:"Espresso", name:"Americano", price:15, img:"https://images.unsplash.com/photo-1681026859292-58c3b2041bfd?q=80&w=688&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D", desc:"Espresso con agua caliente.", popular:true},
  {id:"macchiato", category:"Espresso", name:"Macchiato", price:12, img:"https://images.unsplash.com/photo-1563731649913-fab41907b535?q=80&w=564&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D", desc:"Espresso con espuma de leche."},
  {id:"cortado",   category:"Espresso", name:"Cortado",   price:14, img:"https://images.unsplash.com/photo-1599648918269-be678fd72631?q=80&w=1074&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D", desc:"Espresso con un toque de leche."},
  {id:"cappuccino",category:"Espresso", name:"Cappuccino",price:16, img:"https://images.unsplash.com/photo-1499961524705-bfd103e65a6d?q=80&w=1170&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D", desc:"Leche texturizada y espuma.", popular:true},
  {id:"flat-white",category:"Espresso", name:"Flat White",price:18, img:"https://images.unsplash.com/photo-1591200832454-2a4dc64780ec?q=80&w=1170&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D", desc:"Espresso doble y leche sedosa.", popular:true},

  // Lattes
  {id:"latte-tradicional", category:"Lattes", name:"Tradicional", price:18, img:"https://plus.unsplash.com/premium_photo-1664970900401-0756aa4d8459?q=80&w=687&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D", desc:"Espresso con leche texturizada."},
  {id:"moka-latte",        category:"Lattes", name:"Moka Latte",  price:20, img:"https://images.unsplash.com/photo-1554045687-794557ec6907?q=80&w=687&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D", desc:"Latte con chocolate.", popular:true},
  {id:"vanilatte",         category:"Lattes", name:"Vanilatte",   price:20, img:"https://images.unsplash.com/photo-1688683035298-2eff07d8c323?q=80&w=627&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D", desc:"Latte con vainilla."},
  {id:"caramelatte",       category:"Lattes", name:"Caramelatte", price:20, img:"https://images.unsplash.com/photo-1614770012860-56f6ec4c4a2c?q=80&w=626&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D", desc:"Latte con caramelo."},
  {id:"latte-avellana",    category:"Lattes", name:"Latte Avellana", price:20, img:"https://images.unsplash.com/photo-1614227373539-d763a95a31a3?q=80&w=688&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D", desc:"Latte con avellana."},
  {id:"latte-amaretto",    category:"Lattes", name:"Latte Amaretto", price:20, img:"https://images.unsplash.com/photo-1549492873-115c00bccfbf?q=80&w=1169&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D", desc:"Latte con amaretto."},
  {id:"chocolate-caliente",category:"Lattes", name:"Chocolate caliente", price:15, img:"https://images.unsplash.com/photo-1637572815755-c4b80092dce1?q=80&w=687&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D", desc:"Cacao caliente y cremoso.", popular:true},

  // Infusiones
  {id:"te-clasico",   category:"Infusiones", name:"Té clásico",   price:6, img:"https://images.unsplash.com/photo-1695542957672-3aadcf07390c?q=80&w=687&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D", desc:"Infusión tradicional."},
  {id:"te-negro",     category:"Infusiones", name:"Té negro",     price:8, img:"https://images.unsplash.com/photo-1610137312679-8de3a836b455?q=80&w=1533&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D", desc:"Aromático y con cuerpo."},
  {id:"te-verde",     category:"Infusiones", name:"Té verde",     price:8, img:"https://images.unsplash.com/photo-1627435601361-ec25f5b1d0e5?q=80&w=1170&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D", desc:"Suave y herbal."},
  {id:"manzanilla",   category:"Infusiones", name:"Manzanilla",   price:6, img:"https://images.unsplash.com/photo-1654713803623-3d2b9d39f6b3?q=80&w=687&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D", desc:"Relajante y floral."},
  {id:"anis",         category:"Infusiones", name:"Anís",         price:6, img:"https://media.istockphoto.com/id/1717262086/photo/cup-of-tea-with-anise.jpg?s=2048x2048&w=is&k=20&c=IQuAK2Ik3tJ44KCg3wzG6Gn5aENO1LT-tj8zs68YUvI=", desc:"Suave toque de anís."},
  {id:"trimate",      category:"Infusiones", name:"Trímate",      price:6, img:"https://images.unsplash.com/photo-1576092768241-dec231879fc3?q=80&w=687&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D", desc:"Mezcla de hierbas."},

  // Bebidas frías
  {id:"cappuccino-ice", category:"Bebidas frías", name:"Cappuccino Ice", price:18, img:"https://images.unsplash.com/photo-1609250144053-5a919b51af61?q=80&w=626&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D", desc:"Espresso, leche y vainilla con hielo."},
  {id:"mokaccino-ice",  category:"Bebidas frías", name:"Mocaccino Ice",  price:20, img:"https://images.unsplash.com/photo-1645243370550-be927ee941ab?q=80&w=686&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D", desc:"Espresso con chocolate sobre hielo."},
  {id:"ice-latte",      category:"Bebidas frías", name:"Ice Latte",      price:20, img:"https://images.unsplash.com/photo-1578643606776-4f870be81c40?q=80&w=735&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D", desc:"Espresso con leche fresca y hielo."},

  // Frappes
  {id:"frappe-clasico", category:"Frappes", name:"Clásico",        price:22, img:"https://images.unsplash.com/photo-1718267050202-9b1b6bfb8545?q=80&w=687&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D", desc:"Espresso, leche y hielo con crema."},
  {id:"frutos-rojos",   category:"Frappes", name:"Frutos rojos",  price:26, img:"https://images.unsplash.com/photo-1582756269830-4bfb452a1667?q=80&w=764&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D", desc:"Frutos rojos con base cremosa."},
  {id:"oreo",           category:"Frappes", name:"Oreo",          price:26, img:"https://chefeel.com/chefgeneralfiles/2022/08/beverage-g591632fb0_1920.jpg", desc:"Trozos de galleta Oreo."},
  {id:"dulce-de-leche", category:"Frappes", name:"Dulce de leche", price:26, img:"https://www.kerryfoodservice.com/cdn/shop/products/DVG_TastyTrends_Q4_OCT_4_1000x.jpg?v=1663867275", desc:"Cremoso con dulce de leche."},
];

function getMenuItems() {
  const base = menuFromBackend || MENU_BASE;
  const custom = Store.get("blend_custom_items", []);
  const ids = new Set(base.map((i) => i.id));
  return base.concat((custom || []).filter((c) => !ids.has(c.id)));
}

document.addEventListener("DOMContentLoaded", () => {
  updateYear();
  loadUserFromLocalStorage();
  initHeaderAuth();
  updateCartBadge();

  // Intentamos cargar el menú desde la BD y luego renderizamos
  loadMenuFromBackend()
    .finally(() => {
      renderMenuByCategories();
      renderMenuFallback();
    });

  renderCartIfNeeded();
  initCartGuards();
  initAuthForms();
  initComments();
  initContactForm();
  renderPaymentIfNeeded();
  renderHomeCarousel();
  renderLoyaltyCard(); // tarjeta en páginas que tengan loyaltyCard
});

// ============================
// Utils
// ============================
function updateYear() {
  const y = document.getElementById("year");
  if (y) y.textContent = new Date().getFullYear();
}
function escapeHtml(s = "") {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
const norm = (s) =>
  String(s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

function showAlert(msg, type = "error") {
  try {
    const bar = document.createElement("div");
    bar.className = "alert-bar " + type;
    bar.textContent = msg;
    document.body.appendChild(bar);
    requestAnimationFrame(() => bar.classList.add("visible"));
    setTimeout(() => {
      bar.classList.remove("visible");
      setTimeout(() => bar.remove(), 300);
    }, 3500);
  } catch {
    // no-op
  }
}
window.showAlert = showAlert;

// ============================
// Carrito
// ============================
function getCart() {
  return Store.get("blend_cart", []);
}
function saveCart(c) {
  Store.set("blend_cart", c);
  updateCartBadge();
}
function updateCartBadge() {
  const total = getCart().reduce((s, i) => s + (i.qty || 0), 0);
  document.querySelectorAll("#cartBadge").forEach((b) => (b.textContent = total));
}
function addToCart(item) {
  const c = getCart();
  const f = c.find((x) => x.id === item.id);
  if (f) f.qty = (f.qty || 1) + 1;
  else c.push({ ...item, qty: 1 });
  saveCart(c);
}
window.addEventListener("click", (e) => {
  const b = e.target.closest("button[data-add]");
  if (!b) return;
  addToCart({
    id: b.dataset.id,
    name: b.dataset.name,
    price: Number(b.dataset.price)
  });
});

function renderCartIfNeeded() {
  const wrap = document.getElementById("cartList");
  if (!wrap) return;
  const empty = document.getElementById("emptyCart");

  function render() {
    const cart = getCart();
    wrap.innerHTML = "";
    if (!cart.length) {
      if (empty) empty.textContent = "Tu carrito está vacío.";
      const t = document.getElementById("cartTotal");
      if (t) t.textContent = "Bs 0";
      return;
    }
    if (empty) empty.textContent = "";
    cart.forEach((it, idx) => {
      const row = document.createElement("div");
      row.className = "cart-item";
      row.innerHTML = `
        <div>
          <strong>${escapeHtml(it.name)}</strong>
          <div class="muted">Bs ${it.price} × ${it.qty} = Bs ${it.price * it.qty}</div>
        </div>
        <div>
          <button class="btn" data-qty dec data-idx="${idx}">-</button>
          <button class="btn" data-qty inc data-idx="${idx}">+</button>
          <button class="btn" data-qty rm data-idx="${idx}">Eliminar</button>
        </div>`;
      wrap.appendChild(row);
    });
    const total = cart.reduce((s, i) => s + i.price * i.qty, 0);
    const t = document.getElementById("cartTotal");
    if (t) t.textContent = "Bs " + total;
  }

  wrap.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-qty]");
    if (!b) return;
    const idx = Number(b.dataset.idx);
    const cart = getCart();
    if (!cart[idx]) return;
    if (b.hasAttribute("dec")) {
      cart[idx].qty--;
      if (cart[idx].qty <= 0) cart.splice(idx, 1);
    }
    if (b.hasAttribute("inc")) cart[idx].qty++;
    if (b.hasAttribute("rm")) cart.splice(idx, 1);
    saveCart(cart);
    render();
  });

  const clearBtn = document.getElementById("clearCartBtn");
  if (clearBtn) {
    clearBtn.addEventListener("click", () => {
      saveCart([]);
      render();
    });
  }

  render();
}

function initCartGuards() {
  const checkout =
    document.getElementById("checkoutBtn") ||
    document.getElementById("toPay") ||
    document.getElementById("btnGoPay");
  if (!checkout) return;
  checkout.addEventListener("click", (e) => {
    if (!Store.get("blend_user")) {
      e.preventDefault();
      window.location.href = "login.html";
    }
  });
}

// ============================
// Menú
// ============================
function menuCard(i) {
  const img =
    i.img ||
    "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?q=80&w=800&auto=format&fit=crop";
  return `
    <article class="menu-card">
      <img src="${img}" alt="${escapeHtml(i.name)}">
      <div class="menu-body">
        <h3>${escapeHtml(i.name)}</h3>
        <p class="desc">${escapeHtml(i.desc || "Café de la casa")}</p>
        <div class="menu-meta">
          <div class="price">Bs ${i.price}</div>
          <button class="btn"
            data-add
            data-id="${i.id}"
            data-name="${escapeHtml(i.name)}"
            data-price="${i.price}">
            Añadir
          </button>
        </div>
      </div>
    </article>`;
}
function renderMenuByCategories() {
  const espresso = document.getElementById("espressoGrid");
  const lattes = document.getElementById("lattesGrid");
  const infusiones = document.getElementById("infusionesGrid");
  const frias = document.getElementById("friasGrid");
  const frappes = document.getElementById("frappesGrid");
  const otros = document.getElementById("otrosGrid");

  if (!espresso && !lattes && !infusiones && !frias && !frappes && !otros) return;

  const items = getMenuItems();
  const known = new Set(["espresso", "lattes", "infusiones", "bebidas frias", "frappes"]);

  if (espresso)
    espresso.innerHTML = items
      .filter((i) => norm(i.category) === "espresso")
      .map(menuCard)
      .join("");
  if (lattes)
    lattes.innerHTML = items
      .filter((i) => norm(i.category) === "lattes")
      .map(menuCard)
      .join("");
  if (infusiones)
    infusiones.innerHTML = items
      .filter((i) => norm(i.category) === "infusiones")
      .map(menuCard)
      .join("");
  if (frias)
    frias.innerHTML = items
      .filter((i) => norm(i.category) === "bebidas frias")
      .map(menuCard)
      .join("");
  if (frappes)
    frappes.innerHTML = items
      .filter((i) => norm(i.category) === "frappes")
      .map(menuCard)
      .join("");
  if (otros)
    otros.innerHTML = items
      .filter((i) => !known.has(norm(i.category || "")))
      .map(menuCard)
      .join("");
}
function renderMenuFallback() {
  const grid = document.getElementById("menuGrid");
  const pop = document.getElementById("popularGrid");
  if (!grid && !pop) return;
  const items = getMenuItems();
  if (pop)
    pop.innerHTML = items
      .filter((i) => i.popular)
      .slice(0, 6)
      .map(menuCard)
      .join("");
  if (grid) grid.innerHTML = items.map(menuCard).join("");
}

// ============================
// Auth HEADER
// ============================
function initHeaderAuth() {
  const user = Store.get("blend_user");
  const loginBtns = document.querySelectorAll("#btnLoginHeader, #btnLoginMenu");
  const logoutBtns = document.querySelectorAll("#btnLogoutHeader, #btnLogoutMenu");

  loginBtns.forEach(
    (b) => b && b.addEventListener("click", () => (window.location.href = "login.html"))
  );

  logoutBtns.forEach((b) => {
    if (!b) return;
    if (user) {
      b.classList.remove("hidden");
      b.textContent = `Salir (${user.email})`;
      b.addEventListener("click", () => {
        Store.rm("blend_user");
        Store.rm("blend_token");
        window.location.href = "index.html";
      });
    } else {
      b.classList.add("hidden");
    }
  });
}

// ============================
// Auth Forms (login / registro)
// ============================
function initAuthForms() {
  // Registro
  const reg = document.getElementById("registerForm");
  if (reg) {
    reg.addEventListener("submit", async (e) => {
      e.preventDefault();

      const username = document.getElementById("username").value.trim();
      const email = document
        .getElementById("registerEmail")
        .value.trim()
        .toLowerCase();
      const password = document.getElementById("registerPassword").value.trim();
      const msg = document.getElementById("registerMessage");

      if (password.length < 4) {
        msg.textContent = "La contraseña debe tener al menos 4 caracteres.";
        msg.className = "error";
        return;
      }

      msg.textContent = "Creando cuenta...";
      msg.className = "muted";

      try {
        const res = await apiFetch("/api/auth/register", {
          method: "POST",
          body: JSON.stringify({ name: username, email, password })
        });
        const data = await res.json();

        if (!res.ok) {
          msg.textContent = data.message || "Error al registrar.";
          msg.className = "error";
          return;
        }

        msg.textContent = "Registro exitoso. Ahora puedes iniciar sesión.";
        msg.className = "success";
        reg.reset();
        setTimeout(() => {
          window.location.href = "login.html";
        }, 1200);
      } catch (err) {
        console.error(err);
        msg.textContent = "No se pudo conectar con el servidor.";
        msg.className = "error";
      }
    });
  }

  // Login
  const log = document.getElementById("loginForm");
  if (log) {
    log.addEventListener("submit", async (e) => {
      e.preventDefault();

      const email = document.getElementById("email").value.trim().toLowerCase();
      const password = document.getElementById("password").value.trim();
      const msg = document.getElementById("loginMessage");

      msg.textContent = "Ingresando...";
      msg.className = "muted";

      try {
        const res = await apiFetch("/api/auth/login", {
          method: "POST",
          body: JSON.stringify({ email, password })
        });
        const data = await res.json();

        if (!res.ok) {
          msg.textContent = data.message || "Credenciales incorrectas.";
          msg.className = "error";
          return;
        }

        saveUserSession(data.token, data.user);

        msg.textContent = "Inicio de sesión exitoso.";
        msg.className = "success";

        setTimeout(() => {
          window.location.href = "index.html";
        }, 1000);
      } catch (err) {
        console.error(err);
        msg.textContent = "No se pudo conectar con el servidor.";
        msg.className = "error";
      }
    });
  }
}

// ============================
// Comentarios
// ============================
function initComments() {
  const form = document.getElementById("commentForm");
  const list = document.getElementById("commentsList");
  if (!form || !list) return;

  function render() {
    const arr = Store.get("blend_comments", []);
    list.innerHTML = "";
    if (!arr.length) {
      list.innerHTML =
        '<li class="muted">Aún no hay comentarios. Sé el primero.</li>';
      return;
    }
    arr
      .slice()
      .reverse()
      .forEach((c) => {
        const li = document.createElement("li");
        li.className = "comment-item";
        li.innerHTML =
          `<strong>${escapeHtml(c.name)}</strong>` +
          `<div class="muted" style="font-size:.85em">${escapeHtml(
            c.when
          )}</div>` +
          `<div>${escapeHtml(c.text)}</div>`;
        list.appendChild(li);
      });
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = document.getElementById("commentText").value.trim();
    let name = document.getElementById("commentName").value.trim();
    if (!text) return;
    const user = Store.get("blend_user");
    if (user && !name) name = user.username || user.email;
    const arr = Store.get("blend_comments", []);
    arr.push({ name: name || "Anónimo", text, when: new Date().toLocaleString() });
    Store.set("blend_comments", arr);
    form.reset();
    render();
  });

  render();
}

// ============================
// Contacto
// ============================
function initContactForm() {
  const form = document.getElementById("contactForm");
  if (!form) return;
  const res = document.getElementById("contactResult");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("ctName").value.trim();
    const msg = encodeURIComponent(
      (document.getElementById("ctMsg").value || "").trim()
    );
    const link = `https://wa.me/59170000000?text=${encodeURIComponent(
      "Hola, soy " + name + ". "
    )}${msg ? "%0A%0A" + msg : ""}`;
    window.open(link, "_blank");
    res.textContent = "Abriendo WhatsApp...";
    res.className = "success";
    form.reset();
  });
}

// ============================
// Tarjeta de fidelización (global)
// ============================
function renderLoyaltyCard() {
  const card = document.getElementById("loyaltyCard");
  if (!card) return;

  const user = Store.get("blend_user") || {};
  const LOYALTY_SIZE = 10;

  const rawStamps = user.loyaltyStamps ?? 0;
  const stamps = Math.max(0, Math.min(LOYALTY_SIZE, rawStamps));
  const free = user.freeCoffees ?? 0;

  const name =
    user.username ||
    user.name ||
    user.email ||
    "Cliente Blend";

  const stampsEl = card.querySelector("[data-stamps]");
  const freeEl = card.querySelector("[data-free]");
  const nameEl = card.querySelector("[data-loyalty-name]");
  const grid = card.querySelector(".loyalty-grid");

  if (stampsEl) stampsEl.textContent = `${stamps} / ${LOYALTY_SIZE}`;
  if (freeEl) freeEl.textContent = free;
  if (nameEl) nameEl.textContent = name;

  if (grid) {
    grid.innerHTML = "";
    const labels = ["1","2","3","4","5","6","7","8","9","FREE"];
    for (let i = 1; i <= LOYALTY_SIZE; i++) {
      const dot = document.createElement("div");
      const isFilled = i <= stamps;

      dot.className = "loyalty-stamp" + (isFilled ? " filled" : "");
      dot.textContent = labels[i - 1];

      grid.appendChild(dot);
    }
  }
}

// ============================
// Pago + fidelización (con backend)
// ============================
function renderPaymentIfNeeded() {
  const list = document.getElementById("payItems");
  const totalEl = document.getElementById("payTotal");
  if (!list || !totalEl) return;

  const cart = getCart();
  if (!cart.length) {
    list.textContent = "No hay artículos en el pedido.";
    totalEl.textContent = "Bs 0";
    return;
  }

  list.innerHTML = "";
  cart.forEach((it) => {
    const row = document.createElement("div");
    row.className = "muted";
    row.textContent = `${it.name} x${it.qty} — Bs ${it.price * it.qty}`;
    list.appendChild(row);
  });

  const total = cart.reduce((s, i) => s + i.price * i.qty, 0);
  totalEl.textContent = "Bs " + total;

  // Tarjeta de fidelización en pago.html (si existe)
  renderLoyaltyCard();

  async function sendOrder(paymentMethod, msgEl, successText) {
    const user = Store.get("blend_user");
    authToken = authToken || Store.get("blend_token");

    if (!user || !authToken) {
      msgEl.textContent = "Debes iniciar sesión para pagar.";
      msgEl.className = "error";
      return;
    }

    if (!cart || !cart.length) {
      msgEl.textContent = "Tu carrito está vacío.";
      msgEl.className = "error";
      return;
    }

    try {
      const payload = {
        items: cart.map((it) => ({
          id: it.id,
          name: it.name,
          qty: it.qty,
          price: it.price,
        })),
        total: cart.reduce((sum, it) => sum + it.price * it.qty, 0),
        paymentMethod,
      };

      const res = await fetch(`${API_BASE}/api/orders`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        msgEl.textContent =
          data?.message || "No se pudo procesar el pedido.";
        msgEl.className = "error";
        return;
      }

      if (data.user) {
        Store.set("blend_user", {
          id: data.user.id,
          email: data.user.email,
          username: data.user.name,
          loyaltyStamps: data.user.loyaltyStamps,
          freeCoffees: data.user.freeCoffees,
        });
        renderLoyaltyCard();
      }

      msgEl.textContent = successText;
      msgEl.className = "success";
      Store.set("blend_cart", []);
      updateCartBadge();

      setTimeout(() => {
        window.location.href = "index.html";
      }, 1200);
    } catch (err) {
      console.error(err);
      msgEl.textContent = "Error al conectar con el servidor.";
      msgEl.className = "error";
    }
  }

  // Forma de pago: secciones
  const methodRadios = document.querySelectorAll('input[name="payMethod"]');
  const sections = {
    efectivo: document.getElementById("payCash"),
    qr: document.getElementById("payQR"),
    tarjeta: document.getElementById("payCard")
  };
  function showSection(key) {
    Object.keys(sections).forEach((k) => {
      const sec = sections[k];
      if (sec) sec.classList.toggle("active", k === key);
    });
  }
  if (methodRadios.length) {
    methodRadios.forEach((r) => {
      r.addEventListener("change", () => {
        if (r.checked) showSection(r.value);
      });
    });
    const sel = [...methodRadios].find((r) => r.checked);
    showSection(sel ? sel.value : "efectivo");
  }

  // Botones efectivo / QR / tarjeta
  const cashBtn = document.getElementById("btnCash");
  if (cashBtn) {
    cashBtn.addEventListener("click", () => {
      const out = document.getElementById("cashMsg");
      if (!out) return;
      sendOrder("efectivo", out, "Pedido confirmado. Paga en caja. Gracias.");
    });
  }

  const qrBtn = document.getElementById("btnQR");
  if (qrBtn) {
    qrBtn.addEventListener("click", () => {
      const out = document.getElementById("qrMsg");
      if (!out) return;
      sendOrder("qr", out, "Pago confirmado. Gracias por tu compra.");
    });
  }

  const form = document.getElementById("paymentForm");
  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const out = document.getElementById("paymentMessage");
      const num = (document.getElementById("cardNumber").value || "").replace(
        /\s+/g,
        ""
      );
      const expiry = document.getElementById("expiry").value || "";
      const cvv = (document.getElementById("cvv").value || "").trim();

      if (!/^\d{12,19}$/.test(num)) {
        out.textContent = "Número de tarjeta inválido.";
        out.className = "error";
        return;
      }
      if (!luhn(num)) {
        out.textContent = "La tarjeta no pasó la validación.";
        out.className = "error";
        return;
      }
      if (!expiry) {
        out.textContent = "Fecha inválida.";
        out.className = "error";
        return;
      }
      const [y, m] = expiry.split("-").map(Number);
      const exp = new Date(y, m - 1, 1);
      exp.setMonth(exp.getMonth() + 1);
      if (exp <= new Date()) {
        out.textContent = "La tarjeta está vencida.";
        out.className = "error";
        return;
      }
      if (!/^\d{3,4}$/.test(cvv)) {
        out.textContent = "CVV inválido.";
        out.className = "error";
        return;
      }

      sendOrder("tarjeta", out, "Pago procesado. Gracias por tu compra.");
    });
  }
}

// Luhn para validar tarjeta
function luhn(num) {
  const arr = num.split("").reverse().map((n) => parseInt(n, 10));
  let sum = 0;
  for (let i = 0; i < arr.length; i++) {
    let v = arr[i];
    if (i % 2 === 1) {
      v *= 2;
      if (v > 9) v -= 9;
    }
    sum += v;
  }
  return sum % 10 === 0;
}

// ============================
// Carrusel Home simple
// ============================
function renderHomeCarousel() {
  const track = document.getElementById("consumidoTrack");
  const prev = document.querySelector("#consumidoCarousel .car-prev");
  const next = document.querySelector("#consumidoCarousel .car-next");
  if (!track) return;

  const ids = ["espresso", "americano", "cappuccino", "flat-white", "moka-latte", "chocolate-caliente"];
  const map = new Map(getMenuItems().map((i) => [i.id, i]));
  const list = ids.map((id) => map.get(id)).filter(Boolean);

  track.innerHTML = list
    .map(
      (i) => `
      <article class="car-slide">
        <div class="car-img">
          <img src="${i.img}" alt="${escapeHtml(i.name)}">
        </div>
        <div class="car-body">
          <h3>${escapeHtml(i.name)}</h3>
          <div class="muted">Bs ${i.price}</div>
          <button class="btn"
            data-add
            data-id="${i.id}"
            data-name="${escapeHtml(i.name)}"
            data-price="${i.price}">
            Añadir
          </button>
        </div>
      </article>`
    )
    .join("");

  let index = 0;
  function update() {
    const width = track.clientWidth;
    track.style.transform = `translateX(${-index * width}px)`;
  }
  function go(delta) {
    const total = track.children.length;
    index = (index + delta + total) % total;
    update();
  }

  if (prev) prev.addEventListener("click", () => go(-1));
  if (next) next.addEventListener("click", () => go(1));

  window.addEventListener("resize", update);
  update();
  setInterval(() => go(1), 5000);
}

// ============================
// Animaciones al hacer scroll
// ============================
(function initScrollAnimations() {
  const els = document.querySelectorAll(".fade-in[data-animate], .section.fade-in");

  if (!("IntersectionObserver" in window) || !els.length) return;

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("in-view");
          io.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.2 }
  );

  els.forEach((el) => io.observe(el));
})();
