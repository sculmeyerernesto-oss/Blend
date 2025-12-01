// app.js — Lógica de carrito, menú, auth, comentarios y pago

const Store = {
  get(k, def=null){
    try{
      const raw = localStorage.getItem(k);
      return raw !== null ? JSON.parse(raw) : def;
    }catch{ return def }
  },
  set(k,v){ localStorage.setItem(k, JSON.stringify(v)) },
  rm(k){ localStorage.removeItem(k) }
};

// ---------- Estado base del menú ----------
const DEFAULT_ITEMS = [
  {id:'latte',     name:'Latte',      price:14, img:'https://images.unsplash.com/photo-1505755293465-5c1b9c56b1a8?q=80&w=800&auto=format&fit=crop', popular:true},
  {id:'espresso',  name:'Espresso',   price:12, img:'https://plus.unsplash.com/premium_photo-1669687924558-386bff1a0469?q=80&w=688&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D', popular:true},
  {id:'cappuccino',name:'Cappuccino', price:15, img:'https://images.unsplash.com/photo-1509042239860-f550ce710b93?q=80&w=800&auto=format&fit=crop', popular:true},
  {id:'mocha',     name:'Mocca',      price:17, img:'https://imgs.search.brave.com/zU6WRuTQ3m02FypGZvtIsdjzKOlllqKZgJA9rV9tFPs/rs:fit:860:0:0:0/g:ce/aHR0cHM6Ly9tZWRp/YS5nZXR0eWltYWdl/cy5jb20vaWQvMTU3/NzIxMDIzL2VzL2Zv/dG8vdW4tY2FwdWNo/aW5vLmpwZz9zPTYx/Mng2MTImdz0wJms9/MjAmYz1WNDAwaC11/a2ZQSUR3dU1BSmhT/R0VpRUw4VVJDYkZX/SGtNVUtTRV9QUkQ4/PQ'}
];

function getMenuItems(){
  const custom = Store.get('blend_custom_items', []);
  const base = (typeof MENU_FROM_IMAGE !== 'undefined' && Array.isArray(MENU_FROM_IMAGE) && MENU_FROM_IMAGE.length)
    ? MENU_FROM_IMAGE
    : DEFAULT_ITEMS;
  const ids = new Set(base.map(i=>i.id));
  return base.concat(custom.filter(c=>!ids.has(c.id)));
}

// ---------- Init global ----------
document.addEventListener('DOMContentLoaded', () => {
  updateYear();
  initHeaderAuth();
  updateCartBadge();

  renderMenuIfNeeded();
  renderMenuByCategories2();
  hookAddMenuForm();
  renderCartIfNeeded();
  initCartControls();
  initAuthForms();
  initComments();
  initContactForm();
  renderPaymentIfNeeded();
  renderHomeConsumidoCarousel();
});

// ---------- Utilidades ----------
function updateYear(){ const y = document.getElementById('year'); if(y) y.textContent = new Date().getFullYear(); }
function escapeHtml(s=''){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

// ---------- Carrito ----------
function getCart(){ return Store.get('blend_cart', []); }
function saveCart(c){ Store.set('blend_cart', c); updateCartBadge(); }
function updateCartBadge(){
  const total = getCart().reduce((s,i)=>s + (i.qty||0), 0);
  document.querySelectorAll('#cartBadge, #cartBadge2, #cartBadge3').forEach(b=>{ if(b) b.textContent = total; });
}

function addToCart(item){
  const cart = getCart();
  const found = cart.find(x => x.id === item.id);
  if(found) found.qty = (found.qty||1) + 1;
  else cart.push({...item, qty:1});
  saveCart(cart);
}
window.addEventListener('click', (e)=>{
  const addBtn = e.target.closest('button[data-add]');
  if(!addBtn) return;
  const id = addBtn.dataset.id;
  const name = addBtn.dataset.name;
  const price = Number(addBtn.dataset.price);
  addToCart({id, name, price});
});

// Render carrito en carrito.html
function renderCartIfNeeded(){
  const wrap = document.getElementById('cartList');
  if(!wrap) return;
  const empty = document.getElementById('emptyCart');
  function render(){
    const cart = getCart();
    wrap.innerHTML = '';
    if(!cart.length){
      if(empty) empty.textContent = 'Tu carrito está vacío.';
      const t = document.getElementById('cartTotal'); if(t) t.textContent = 'Bs 0';
      return;
    }
    if(empty) empty.textContent = '';
    cart.forEach((it, idx)=>{
      const row = document.createElement('div');
      row.className = 'cart-item';
      row.innerHTML = `
        <div><strong>${escapeHtml(it.name)}</strong>
          <div class="muted">Bs ${it.price} — ${it.qty} = Bs ${it.price*it.qty}</div>
        </div>
        <div>
          <button class="btn" data-qty dec data-idx="${idx}" type="button">-</button>
          <button class="btn" data-qty inc data-idx="${idx}" type="button">+</button>
          <button class="btn" data-qty rm  data-idx="${idx}" type="button">Eliminar</button>
        </div>`;
      wrap.appendChild(row);
    });
    const total = cart.reduce((s,i)=>s + (i.price*i.qty),0);
    const t = document.getElementById('cartTotal'); if(t) t.textContent = 'Bs ' + total;
  }
  wrap.addEventListener('click',(e)=>{
    const btn = e.target.closest('button[data-qty]');
    if(!btn) return;
    const idx = Number(btn.dataset.idx);
    const cart = getCart();
    if(!cart[idx]) return;
    if(btn.hasAttribute('dec')) { cart[idx].qty--; if(cart[idx].qty<=0) cart.splice(idx,1); }
    if(btn.hasAttribute('inc')) { cart[idx].qty++; }
    if(btn.hasAttribute('rm'))  { cart.splice(idx,1); }
    saveCart(cart); render();
  });
  const clearBtn = document.getElementById('clearCartBtn');
  if(clearBtn) clearBtn.addEventListener('click', ()=>{ saveCart([]); render(); });
  render();
}
function initCartControls(){
  const checkout = document.getElementById('checkoutBtn') || document.getElementById('toPay') || document.getElementById('btnGoPay');
  if(!checkout) return;
  checkout.addEventListener('click',(e)=>{
    if(!Store.get('blend_user')){ e.preventDefault(); window.location.href='login.html'; }
  });
}

// ---------- Menú: render dinámico ----------
function renderMenuIfNeeded(){
  const grid = document.getElementById('menuGrid');
  const popularGrid = document.getElementById('popularGrid');
  if(!grid && !popularGrid) return;

  const items = getMenuItems();

  function card(i){
    const img = i.img || 'https://images.unsplash.com/photo-1521017432531-fbd92d768814?q=80&w=1170&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D';
    return `
      <article class="menu-card">
        <img src="${img}" alt="${escapeHtml(i.name)}">
        <div class="menu-body">
          <h3>${escapeHtml(i.name)}</h3>
          <p class="desc">${escapeHtml(i.desc || 'Café de la casa')}</p>
          <div class="menu-meta">
            <div class="price">Bs ${i.price}</div>
            <button class="btn" data-add data-id="${i.id}" data-name="${escapeHtml(i.name)}" data-price="${i.price}" type="button">Añadir</button>
          </div>
        </div>
      </article>
    `;
  }

  if(popularGrid){
    popularGrid.innerHTML = items.filter(i=>i.popular).map(card).join('');
  }
  if(grid){
    grid.innerHTML = items.map(card).join('');
  }
}

// Form para agregar nuevos ítems (guarda en localStorage)
function hookAddMenuForm(){
  const form = document.getElementById('addItemForm'); if(!form) return;
  const msg = document.getElementById('addItemMsg');
  form.addEventListener('submit',(e)=>{
    e.preventDefault();
    const name = document.getElementById('addName').value.trim();
    const price = Number(document.getElementById('addPrice').value);
    const img = document.getElementById('addImg').value.trim();
    if(!name || !price){ msg.textContent = 'Completa nombre y precio.'; msg.className='error'; return; }
    const id = name.toLowerCase().replace(/\s+/g,'-').replace(/[^a-z0-9\-]/g,'');
    const custom = Store.get('blend_custom_items', []);
    if(custom.find(x=>x.id===id)){ msg.textContent = 'Ya existe un ítem con ese nombre.'; msg.className='error'; return; }
    custom.push({id, name, price, img});
    Store.set('blend_custom_items', custom);
    msg.textContent = 'Ítem agregado al menú.'; msg.className='success';
    form.reset();
    renderMenuIfNeeded();
  });
}

// ---------- Auth (login / registro / header) ----------
function initHeaderAuth(){
  const user = Store.get('blend_user');
  const loginBtns = document.querySelectorAll('#btnLoginHeader, #btnLoginMenu');
  const logoutBtns = document.querySelectorAll('#btnLogoutHeader, #btnLogoutMenu');
  loginBtns.forEach(b=>{ if(b) b.addEventListener('click', ()=> window.location.href='login.html'); });
  logoutBtns.forEach(b=>{
    if(!b) return;
    if(user){
      b.classList.remove('hidden');
      b.textContent = `Salir (${user.email})`;
      b.addEventListener('click', ()=>{ Store.rm('blend_user'); window.location.href='index.html'; });
    } else {
      b.classList.add('hidden');
    }
  });
}

function initAuthForms(){
  // registro
  const reg = document.getElementById('registerForm');
  if(reg){
    reg.addEventListener('submit',(e)=>{
      e.preventDefault();
      const username = document.getElementById('username').value.trim();
      const email = document.getElementById('registerEmail').value.trim().toLowerCase();
      const password = document.getElementById('registerPassword').value.trim();
      const msg = document.getElementById('registerMessage');
      if(password.length < 4){ msg.textContent='La contraseña debe tener al menos 4 caracteres.'; msg.className='error'; return; }
      const users = Store.get('blend_users', []);
      if(users.find(u=>u.email===email)){ msg.textContent='Ese correo ya está registrado.'; msg.className='error'; return; }
      users.push({username, email, password});
      Store.set('blend_users', users);
      msg.textContent='Registro exitoso. Ahora puedes iniciar sesión.'; msg.className='success';
      reg.reset();
    });
  }
  // login
  const log = document.getElementById('loginForm');
  if(log){
    log.addEventListener('submit',(e)=>{
      e.preventDefault();
      const email = document.getElementById('email').value.trim().toLowerCase();
      const password = document.getElementById('password').value.trim();
      const msg = document.getElementById('loginMessage');
      const users = Store.get('blend_users', []);
      const u = users.find(x=>x.email===email);
      if(!u){ msg.textContent='Usuario no encontrado. Regístrate.'; msg.className='error'; return; }
      if(u.password !== password){ msg.textContent='Contraseña incorrecta.'; msg.className='error'; return; }
      Store.set('blend_user', {email:u.email, username:u.username});
      window.location.href='index.html';
    });
  }
}

// ---------- Comentarios ----------
function initComments(){
  const form = document.getElementById('commentForm');
  const list = document.getElementById('commentsList');
  if(!form || !list) return;
  function render(){
    const arr = Store.get('blend_comments', []);
    list.innerHTML = '';
    if(!arr.length){ list.innerHTML = '<li class="muted">Aún no hay comentarios. Sé el primero.</li>'; return; }
    arr.slice().reverse().forEach(c=>{
      const li = document.createElement('li');
      li.className = 'comment-item';
      li.innerHTML = `<strong>${escapeHtml(c.name)}</strong>
        <div class="muted" style="font-size:.85em">${escapeHtml(c.when)}</div>
        <div>${escapeHtml(c.text)}</div>`;
      list.appendChild(li);
    });
  }
  form.addEventListener('submit',(e)=>{
    e.preventDefault();
    const text = document.getElementById('commentText').value.trim();
    let name = document.getElementById('commentName').value.trim();
    if(!text) return;
    const user = Store.get('blend_user');
    if(user) name = user.username || user.email;
    const arr = Store.get('blend_comments', []);
    arr.push({name: name || 'Anónimo', text, when: new Date().toLocaleString()});
    Store.set('blend_comments', arr);
    form.reset(); render();
  });
  render();
}

// ---------- Contacto (WhatsApp) ----------
function initContactForm(){
  const form = document.getElementById('contactForm'); if(!form) return;
  const res = document.getElementById('contactResult');
  form.addEventListener('submit',(e)=>{
    e.preventDefault();
    const name = document.getElementById('ctName').value.trim();
    const msg  = encodeURIComponent(document.getElementById('ctMsg').value.trim());
    const link = `https://api.whatsapp.com/send?phone=%2B59177313128&fbclid=IwVERTSAMsiPdleHRuA2FlbQIxMAABHg00KpCi6Nnaw475yL1yd5qC5pepD1xaei9jPxffy0KW03rVtc7XQvrBGP6U_aem_sYHoGwZlnRGCNLdpnzF4iw&sfnsn=wa${encodeURIComponent('Hola, soy ' + name + '. ')}${msg ? '%0A%0A' + msg : ''}`;
    window.open(link, '_blank');
    res.textContent = 'Abriendo WhatsApp...';
    res.className = 'success';
    form.reset();
  });
}

// ---------- Pago ----------
function renderPaymentIfNeeded(){
  const list = document.getElementById('payItems');
  const totalEl = document.getElementById('payTotal');
  const form = document.getElementById('paymentForm');
  if(!list || !totalEl) return;

  const cart = getCart();
  if(!cart.length){
    list.textContent = 'No hay artículos en el pedido.'; totalEl.textContent = 'Bs 0'; return;
  }
  list.innerHTML = '';
  cart.forEach(it=>{
    const d = document.createElement('div'); d.className='muted'; d.textContent = `${it.name} x${it.qty} — Bs ${it.price*it.qty}`; list.appendChild(d);
  });
  totalEl.textContent = 'Bs ' + cart.reduce((s,i)=>s + i.price*i.qty, 0);

  if(form){
    form.addEventListener('submit',(e)=>{
      e.preventDefault();
      const num = (document.getElementById('cardNumber').value || '').replace(/\s+/g,'');
      const expiry = document.getElementById('expiry').value || '';
      const cvv = (document.getElementById('cvv').value || '').trim();
      const out = document.getElementById('paymentMessage');

      if(!/^\d{12,19}$/.test(num)){ out.textContent='Número de tarjeta inválido.'; out.className='error'; return; }
      if(!luhn(num)){ out.textContent='La tarjeta no pasó la validación.'; out.className='error'; return; }
      if(!expiry){ out.textContent='Fecha inválida.'; out.className='error'; return; }
      const [y,m] = expiry.split('-').map(Number);
      const exp = new Date(y, m-1, 1); exp.setMonth(exp.getMonth()+1);
      if(exp <= new Date()){ out.textContent='La tarjeta está vencida.'; out.className='error'; return; }
      if(!/^\d{3,4}$/.test(cvv)){ out.textContent='CVV inválido.'; out.className='error'; return; }
      if(!Store.get('blend_user')){ out.textContent='Debes iniciar sesión para pagar.'; out.className='error'; return; }

      out.textContent='Pago procesado. ¡Gracias por tu compra!'; out.className='success';
      Store.set('blend_cart', []); updateCartBadge();
      setTimeout(()=> window.location.href='index.html', 1200);
    });
  }
}
function luhn(num){
  const arr = num.split('').reverse().map(n=>parseInt(n,10));
  let sum=0;
  for(let i=0;i<arr.length;i++){
    let v = arr[i];
    if(i%2===1){ v*=2; if(v>9) v-=9; }
    sum+=v;
  }
  return sum%10===0;
}

// Versión robusta del render por categorías (tolerante a acentos)
function renderMenuByCategories2(){
  const espressoGrid   = document.getElementById('espressoGrid');
  const lattesGrid     = document.getElementById('lattesGrid');
  const infusionesGrid = document.getElementById('infusionesGrid');
  const friasGrid      = document.getElementById('friasGrid');
  const frappesGrid    = document.getElementById('frappesGrid');
  const otrosGrid      = document.getElementById('otrosGrid');
  if(!espressoGrid && !lattesGrid && !otrosGrid && !infusionesGrid && !friasGrid && !frappesGrid) return;

  const items = getMenuItems();
  const norm = (s)=>{ try{ return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(); }catch{ return String(s||'').toLowerCase(); } };
  const known = new Set(['espresso','lattes','infusiones','bebidas frias','frappes']);

  function card(i){
    const img = i.img || 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?q=80&w=800&auto=format&fit=crop';
    return `
      <article class="menu-card">
        <img src="${img}" alt="${escapeHtml(i.name)}">
        <div class="menu-body">
          <h3>${escapeHtml(i.name)}</h3>
          <p class="desc">${escapeHtml(i.desc || 'Café de la casa')}</p>
          <div class="menu-meta">
            <div class="price">Bs ${i.price}</div>
            <button class="btn" data-add data-id="${i.id}" data-name="${escapeHtml(i.name)}" data-price="${i.price}" type="button">Añadir</button>
          </div>
        </div>
      </article>`;
  }

  if(espressoGrid){   espressoGrid.innerHTML   = items.filter(i=>norm(i.category)==='espresso').map(card).join(''); }
  if(lattesGrid){     lattesGrid.innerHTML     = items.filter(i=>norm(i.category)==='lattes').map(card).join(''); }
  if(infusionesGrid){ infusionesGrid.innerHTML = items.filter(i=>norm(i.category)==='infusiones').map(card).join(''); }
  if(friasGrid){      friasGrid.innerHTML      = items.filter(i=>norm(i.category)==='bebidas frias').map(card).join(''); }
  if(frappesGrid){    frappesGrid.innerHTML    = items.filter(i=>norm(i.category)==='frappes').map(card).join(''); }
  if(otrosGrid){      otrosGrid.innerHTML      = items.filter(i=>!known.has(norm(i.category||''))).map(card).join(''); }
}

// ---------- Menú por categorías (Espresso/Lattes) ----------
function renderMenuByCategories(){
  const espressoGrid   = document.getElementById('espressoGrid');
  const lattesGrid     = document.getElementById('lattesGrid');
  const infusionesGrid = document.getElementById('infusionesGrid');
  const friasGrid      = document.getElementById('friasGrid');
  const frappesGrid    = document.getElementById('frappesGrid');
  const otrosGrid      = document.getElementById('otrosGrid');
  if(!espressoGrid && !lattesGrid && !otrosGrid && !infusionesGrid && !friasGrid && !frappesGrid) return;

  const items = getMenuItems();
  const known = new Set(['Espresso','Lattes','Infusiones','Bebidas frías','Frappes']);

  function card(i){
    const img = i.img || 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?q=80&w=800&auto=format&fit=crop';
    return `
      <article class="menu-card">
        <img src="${img}" alt="${escapeHtml(i.name)}">
        <div class="menu-body">
          <h3>${escapeHtml(i.name)}</h3>
          <p class="desc">${escapeHtml(i.desc || 'Café de la casa')}</p>
          <div class="menu-meta">
            <div class="price">Bs ${i.price}</div>
            <button class="btn" data-add data-id="${i.id}" data-name="${escapeHtml(i.name)}" data-price="${i.price}" type="button">Añadir</button>
          </div>
        </div>
      </article>`;
  }

  if(espressoGrid){   espressoGrid.innerHTML   = items.filter(i=>i.category==='Espresso').map(card).join(''); }
  if(lattesGrid){     lattesGrid.innerHTML     = items.filter(i=>i.category==='Lattes').map(card).join(''); }
  if(infusionesGrid){ infusionesGrid.innerHTML = items.filter(i=>i.category==='Infusiones').map(card).join(''); }
  if(friasGrid){      friasGrid.innerHTML      = items.filter(i=>i.category==='Bebidas frías').map(card).join(''); }
  if(frappesGrid){    frappesGrid.innerHTML    = items.filter(i=>i.category==='Frappes').map(card).join(''); }
  if(otrosGrid){      otrosGrid.innerHTML      = items.filter(i=>!known.has(i.category||'')).map(card).join(''); }
}

// ---------- Menú (override desde imagen) ----------
const MENU_FROM_IMAGE = [
  {id:'espresso',  category:'Espresso', name:'Espresso',  price:10, img:'https://www.google.com/url?sa=i&url=https%3A%2F%2Fwww.thespruceeats.com%2Fwhat-is-espresso-765702&psig=AOvVaw16Gy-OvLxQjZcz2vJFJFuo&ust=1757556702138000&source=images&cd=vfe&opi=89978449&ved=0CBUQjRxqFwoTCOCApJ2PzY8DFQAAAAAdAAAAABAj', desc:'La base de todo. Shot de café intenso y vibrante.', popular:true},
  {id:'espresso',  category:'Espresso', name:'Espresso',  price:10, img:'', desc:'La base de todo. Shot de café intenso y vibrante.', popular:true},
  {id:'americano', category:'Espresso', name:'Americano', price:15, img:'https://images.unsplash.com/photo-1470337458703-46ad1756a187?q=80&w=800&auto=format&fit=crop', desc:'Espresso diluido con agua caliente: simple y refrescante.', popular:true},
  {id:'macchiato', category:'Espresso', name:'Macchiato', price:12, img:'https://images.unsplash.com/photo-1461988625982-7e46a099bf4f?q=80&w=800&auto=format&fit=crop', desc:'Espresso doble con una delicada espuma de leche.'},
  {id:'cortado',   category:'Espresso', name:'Cortado',   price:14, img:'https://images.unsplash.com/photo-1485808191679-5f86510681a2?q=80&w=800&auto=format&fit=crop', desc:'Espresso doble con la cantidad justa de leche.'},
  {id:'cappuccino',category:'Espresso', name:'Cappuccino',price:16, img:'https://images.unsplash.com/photo-1509042239860-f550ce710b93?q=80&w=800&auto=format&fit=crop', desc:'Con leche texturizada y una capa generosa de espuma.', popular:true},
  {id:'mokaccino', category:'Espresso', name:'Mokaccino', price:18, img:'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?q=80&w=800&auto=format&fit=crop', desc:'Nuestro cappuccino con un toque de chocolate.'},
  {id:'flat-white',category:'Espresso', name:'Flat White',price:18, img:'https://images.unsplash.com/photo-1504754524776-8f4f37790ca0?q=80&w=800&auto=format&fit=crop', desc:'Espresso doble con una capa fina y sedosa de leche.', popular:true},

  {id:'latte-tradicional', category:'Lattes', name:'Tradicional', price:18, img:'https://images.unsplash.com/photo-1505755293465-5c1b9c56b1a8?q=80&w=800&auto=format&fit=crop', desc:'Espresso con leche texturizada, ideal para amantes del sabor suave.'},
  {id:'moka-latte',        category:'Lattes', name:'Moka Latte',  price:20, img:'https://images.unsplash.com/photo-1557800636-894a64c1696f?q=80&w=800&auto=format&fit=crop', desc:'Latte con chocolate.', popular:true},
  {id:'vanilatte',         category:'Lattes', name:'Vanilatte',   price:20, img:'https://images.unsplash.com/photo-1481391032119-d89fee407e44?q=80&w=800&auto=format&fit=crop', desc:'Latte con delicado toque de vainilla.'},
  {id:'caramelatte',       category:'Lattes', name:'Caramelatte', price:20, img:'https://images.unsplash.com/photo-1527515545085-bf0cc3e4ee0c?q=80&w=800&auto=format&fit=crop', desc:'Latte con caramelo cremoso.'},
  {id:'latte-avellana',    category:'Lattes', name:'Latte Avellana', price:20, img:'https://images.unsplash.com/photo-1528784351875-d797d86873a1?q=80&w=800&auto=format&fit=crop', desc:'Latte aromatizado con avellana.'},
  {id:'latte-amaretto',    category:'Lattes', name:'Latte Amaretto', price:20, img:'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?q=80&w=800&auto=format&fit=crop', desc:'Latte con toque de amaretto.'},
  {id:'chocolate-caliente',category:'Lattes', name:'Chocolate caliente', price:15, img:'https://images.unsplash.com/photo-1541167760496-1628856ab772?q=80&w=800&auto=format&fit=crop', desc:'Bebida de cacao caliente y cremosa.', popular:true},
  // Infusiones
  {id:'te-clasico',   category:'Infusiones', name:'Té clásico',   price:6, img:'https://images.unsplash.com/photo-1498654077810-12c21d4d7d5b?q=80&w=800&auto=format&fit=crop', desc:'Infusión tradicional.'},
  {id:'te-negro',     category:'Infusiones', name:'Té negro',     price:8, img:'https://images.unsplash.com/photo-1513475382585-d06e58bcb0ea?q=80&w=800&auto=format&fit=crop', desc:'Aromático y con cuerpo.'},
  {id:'te-verde',     category:'Infusiones', name:'Té verde',     price:8, img:'https://images.unsplash.com/photo-1451748266019-5d95e3e1f2e4?q=80&w=800&auto=format&fit=crop', desc:'Suave y herbal.'},
  {id:'manzanilla',   category:'Infusiones', name:'Manzanilla',   price:6, img:'https://images.unsplash.com/photo-1524594224031-9bd9f3f1df5e?q=80&w=800&auto=format&fit=crop', desc:'Relajante y floral.'},
  {id:'anis',         category:'Infusiones', name:'Anís',         price:6, img:'https://images.unsplash.com/photo-1605977773622-18d6d15b4fae?q=80&w=800&auto=format&fit=crop', desc:'Suave toque de anís.'},
  {id:'trimate',      category:'Infusiones', name:'Trímate',      price:6, img:'https://images.unsplash.com/photo-1505483531331-8325e5d4f1aa?q=80&w=800&auto=format&fit=crop', desc:'Mezcla de hierbas.'},
  // Bebidas frías
  {id:'cappuccino-ice', category:'Bebidas frías', name:'Cappuccino Ice', price:18, img:'https://images.unsplash.com/photo-1524181564460-1d616125d6b9?q=80&w=800&auto=format&fit=crop', desc:'Espresso intenso, leche espumosa y vainilla, servido sobre hielo.'},
  {id:'mokaccino-ice',  category:'Bebidas frías', name:'Mocaccino Ice',  price:20, img:'https://images.unsplash.com/photo-1567620832903-9fc6debc209f?q=80&w=800&auto=format&fit=crop', desc:'Espresso con chocolate cremoso y leche fresca, sobre hielo.'},
  {id:'ice-latte',      category:'Bebidas frías', name:'Ice Latte',      price:20, img:'https://images.unsplash.com/photo-1521302080371-b7aa772d893e?q=80&w=800&auto=format&fit=crop', desc:'Espresso con leche fresca y hielo; suave y equilibrado.'},
  // Frappes
  {id:'frappe-clasico', category:'Frappes', name:'Clásico',        price:22, img:'https://images.unsplash.com/photo-1509042239860-f550ce710b93?q=80&w=800&auto=format&fit=crop', desc:'Espresso, leche y hielo decorado con crema.'},
  {id:'frutos-rojos',   category:'Frappes', name:'Frutos rojos',  price:26, img:'https://images.unsplash.com/photo-1497534446932-c925b458314e?q=80&w=800&auto=format&fit=crop', desc:'Selección de frutos rojos con base cremosa y jalea de fresa.'},
  {id:'oreo',           category:'Frappes', name:'Oreo',          price:26, img:'https://images.unsplash.com/photo-1541782814453-1d1c1b0b9a3b?q=80&w=800&auto=format&fit=crop', desc:'Trozos de galleta Oreo en mezcla helada y cremosa.'},
  {id:'dulce-de-leche', category:'Frappes', name:'Dulce de leche', price:26, img:'https://images.unsplash.com/photo-1511920170033-f8396924c348?q=80&w=800&auto=format&fit=crop', desc:'Café con base cremosa y dulce de leche.'},
];

// ---------- Home: carrusel "Lo más consumido" ----------
function renderHomeConsumidoCarousel(){
  const track = document.getElementById('consumidoTrack');
  const prev  = document.querySelector('#consumidoCarousel .car-prev');
  const next  = document.querySelector('#consumidoCarousel .car-next');
  if(!track) return;

  const ids = ['espresso','americano','cappuccino','flat-white','moka-latte','chocolate-caliente'];
  const map = new Map(getMenuItems().map(i=>[i.id,i]));
  const items = ids.map(id=>map.get(id)).filter(Boolean);
  const list = items.length ? items : getMenuItems().slice(0,6);
  track.innerHTML = list.map(i=>`\
    <article class=\"car-slide\">\
      <img src=\"${
        i.id==='espresso'
          ? 'https://plus.unsplash.com/premium_photo-1669687924558-386bff1a0469?q=80&w=688&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D'
          : (i.id==='americano'
              ? 'https://images.unsplash.com/photo-1681026859292-58c3b2041bfd?q=80&w=688&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D'
              : (i.id==='cappuccino'
                  ? 'https://images.unsplash.com/photo-1499961524705-bfd103e65a6d?q=80&w=1170&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D'
                  : (i.id==='flat-white'
                      ? 'https://images.unsplash.com/photo-1591200832454-2a4dc64780ec?q=80&w=1170&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D'
                      : (i.id==='moka-latte'
                          ? 'https://images.unsplash.com/photo-1554045687-794557ec6907?q=80&w=687&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D'
                          : (i.id==='chocolate-caliente'
                              ? 'https://images.unsplash.com/photo-1637572815755-c4b80092dce1?q=80&w=687&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D'
                              : (i.img || 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?q=80&w=800&auto=format&fit=crop'))))))
      }\" alt=\"${escapeHtml(i.name)}\" referrerpolicy=\"no-referrer\" loading=\"lazy\" onerror=\"this.onerror=null;this.src='https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?q=80&w=800&auto=format&fit=crop'\" />\
      <div class=\"car-body\">\
        <h3>${escapeHtml(i.name)}</h3>\
        <div class=\"muted\">Bs ${i.price}</div>\
        <button class=\"btn\" data-add data-id=\"${i.id}\" data-name=\"${escapeHtml(i.name)}\" data-price=\"${i.price}\" type=\"button\">Añadir</button>\
      </div>\
    </article>`).join('');
  const page = ()=> Math.max(260, Math.round(track.clientWidth*0.9));
  const atStart = ()=> track.scrollLeft <= 4;
  const atEnd = ()=> (track.scrollLeft + track.clientWidth) >= (track.scrollWidth - 4);
  const scrollByDir = (dir)=> track.scrollBy({left: dir * page(), behavior:'smooth'});
  if(prev) prev.addEventListener('click', ()=>{
    if(atStart()) track.scrollLeft = track.scrollWidth; // wrap al final
    scrollByDir(-1);
  });
  if(next) next.addEventListener('click', ()=>{
    if(atEnd()) track.scrollLeft = 0; // wrap al inicio
    scrollByDir(1);
  });
}
