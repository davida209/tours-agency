/* ═══════════════════════════════════════════════════════════════
   YUCATÁN EXPLORER TOURS — main.js
   Manejo del catálogo, modal, formulario de contacto y nav
═══════════════════════════════════════════════════════════════ */

'use strict';

// ─── Estado global ────────────────────────────────────────────
let allTours = [];
let currentFilter = 'all';
let currentSort = '';

// ─── Iconos por categoría ─────────────────────────────────────
const categoryIcons = {
  arqueologia: '🏛️',
  naturaleza:  '🦩',
  aventura:    '💧',
  cultura:     '🌮',
};

const categoryLabels = {
  arqueologia: 'Arqueología',
  naturaleza:  'Naturaleza',
  aventura:    'Aventura',
  cultura:     'Cultura',
};

const difficultyColors = {
  'Fácil':    '#2d7a4f',
  'Moderado': '#b8922a',
  'Activo':   '#c02c2c',
};

// ─── Utils ────────────────────────────────────────────────────
const escapeHtml = (str) => {
  const div = document.createElement('div');
  div.appendChild(document.createTextNode(String(str)));
  return div.innerHTML;
};

const formatPrice = (price) =>
  new Intl.NumberFormat('es-MX', { minimumFractionDigits: 0 }).format(price);

const renderStars = (rating) => {
  const full = Math.floor(rating);
  const half = rating % 1 >= 0.5 ? 1 : 0;
  return '★'.repeat(full) + (half ? '½' : '') + '☆'.repeat(5 - full - half);
};

// ─── NAV: scroll & mobile toggle ─────────────────────────────
const header = document.getElementById('header');
const navToggle = document.getElementById('navToggle');
const navLinks = document.getElementById('navLinks');

window.addEventListener('scroll', () => {
  header.classList.toggle('scrolled', window.scrollY > 40);
}, { passive: true });

navToggle?.addEventListener('click', () => {
  const isOpen = navLinks.classList.toggle('open');
  navToggle.classList.toggle('open', isOpen);
  navToggle.setAttribute('aria-expanded', isOpen);
});

// Cerrar menú al hacer click en un enlace
navLinks?.querySelectorAll('a').forEach(link => {
  link.addEventListener('click', () => {
    navLinks.classList.remove('open');
    navToggle?.classList.remove('open');
    navToggle?.setAttribute('aria-expanded', 'false');
  });
});

// Cerrar menú al hacer click fuera
document.addEventListener('click', (e) => {
  if (!header.contains(e.target)) {
    navLinks?.classList.remove('open');
    navToggle?.classList.remove('open');
  }
});

// ─── CARGAR TOURS ─────────────────────────────────────────────
async function loadTours(filter = 'all', sort = '') {
  const grid = document.getElementById('toursGrid');
  const loading = document.getElementById('toursLoading');
  const empty = document.getElementById('toursEmpty');

  // Mostrar loading
  if (loading) { loading.style.display = ''; }
  empty?.classList.add('hidden');

  // Limpiar cards anteriores (no el loader)
  grid?.querySelectorAll('.tour-card').forEach(c => c.remove());

  try {
    const params = new URLSearchParams();
    if (filter !== 'all') params.set('category', filter);
    if (sort) params.set('sort', sort);

    const res = await fetch(`/api/tours?${params}`, {
      headers: { 'Content-Type': 'application/json' },
    });

    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();

    if (loading) loading.style.display = 'none';
    allTours = data.data || [];

    if (!allTours.length) {
      empty?.classList.remove('hidden');
      return;
    }

    allTours.forEach(tour => {
      const card = buildTourCard(tour);
      grid?.appendChild(card);
    });

  } catch (err) {
    console.error('Error cargando tours:', err);
    if (loading) loading.style.display = 'none';
    if (grid) {
      const msg = document.createElement('p');
      msg.style.cssText = 'grid-column:1/-1;text-align:center;color:var(--c-text-lt);padding:60px 0;';
      msg.textContent = 'Error al cargar los tours. Recarga la página.';
      grid.appendChild(msg);
    }
  }
}

// ─── CONSTRUIR CARD ───────────────────────────────────────────
function buildTourCard(tour) {
  const card = document.createElement('article');
  card.className = 'tour-card';
  card.setAttribute('role', 'button');
  card.setAttribute('tabindex', '0');
  card.setAttribute('aria-label', `Ver detalles de ${tour.name}`);

  const badgeText = tour.featured ? 'Destacado' : categoryLabels[tour.category] || tour.category;
  const badgeClass = tour.featured ? 'tour-badge--featured' : `tour-badge--${tour.category}`;

  card.innerHTML = `
    <div class="tour-card-img">
      <div class="tour-card-img-placeholder">
        <span class="card-img-icon">${categoryIcons[tour.category] || '🌴'}</span>
        <span class="card-img-label">${escapeHtml(categoryLabels[tour.category] || '')}</span>
      </div>
      <span class="tour-badge ${badgeClass}">${escapeHtml(badgeText)}</span>
    </div>
    <div class="tour-card-body">
      <h3 class="tour-card-name">${escapeHtml(tour.name)}</h3>
      <p class="tour-card-desc">${escapeHtml(tour.shortDesc)}</p>
      <div class="tour-card-meta">
        <span class="meta-item">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
          ${escapeHtml(tour.duration)}
        </span>
        <span class="meta-item">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>
          ${escapeHtml(tour.groupSize)}
        </span>
        <span class="meta-item" style="color:${difficultyColors[tour.difficulty] || 'inherit'}">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
          ${escapeHtml(tour.difficulty)}
        </span>
      </div>
      <div class="tour-card-footer">
        <div class="tour-price">
          <span class="price-from">desde</span>
          <span class="price-amount">$${formatPrice(tour.price)}</span>
          <span class="price-unit">MXN / persona</span>
        </div>
        <div class="tour-rating">
          <span class="rating-star">★</span>
          <strong>${tour.rating}</strong>
          <span style="color:var(--c-text-lt)">(${tour.reviews})</span>
        </div>
        <button class="tour-card-btn" data-id="${escapeHtml(tour.id)}">Ver detalles</button>
      </div>
    </div>
  `;

  // Click en toda la card (excepto botón)
  card.addEventListener('click', (e) => {
    if (!e.target.closest('.tour-card-btn')) openModal(tour.id);
  });

  card.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openModal(tour.id);
    }
  });

  card.querySelector('.tour-card-btn')?.addEventListener('click', (e) => {
    e.stopPropagation();
    openModal(tour.id);
  });

  return card;
}

// ─── FILTROS ─────────────────────────────────────────────────
document.getElementById('filters')?.addEventListener('click', (e) => {
  const btn = e.target.closest('.filter-btn');
  if (!btn) return;

  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  currentFilter = btn.dataset.filter || 'all';
  loadTours(currentFilter, currentSort);
});

document.getElementById('filterSort')?.addEventListener('change', (e) => {
  currentSort = e.target.value;
  loadTours(currentFilter, currentSort);
});

function resetFilters() {
  currentFilter = 'all';
  currentSort = '';
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  document.querySelector('[data-filter="all"]')?.classList.add('active');
  const sortSelect = document.getElementById('filterSort');
  if (sortSelect) sortSelect.value = '';
  loadTours();
}
window.resetFilters = resetFilters;

// ─── MODAL ────────────────────────────────────────────────────
const modal = document.getElementById('tourModal');
const modalBody = document.getElementById('modalBody');
const modalClose = document.getElementById('modalClose');
let lastFocusedElement = null;

async function openModal(id) {
  lastFocusedElement = document.activeElement;

  try {
    // Primero buscar en los datos ya cargados
    let tour = allTours.find(t => t.id === id);

    if (!tour) {
      // Si no está en la lista, fetch individual
      const res = await fetch(`/api/tours/${encodeURIComponent(id)}`);
      if (!res.ok) throw new Error('Tour no encontrado');
      const data = await res.json();
      tour = data.data;
    }

    renderModal(tour);
    modal?.classList.add('open');
    document.body.style.overflow = 'hidden';
    modalClose?.focus();
  } catch (err) {
    console.error('Error abriendo modal:', err);
  }
}

function closeModal() {
  modal?.classList.remove('open');
  document.body.style.overflow = '';
  lastFocusedElement?.focus();
}

function renderModal(tour) {
  const includesList = (tour.includes || [])
    .map(i => `<li><span class="tick">✓</span>${escapeHtml(i)}</li>`).join('');
  const notIncludesList = (tour.notIncludes || [])
    .map(i => `<li><span class="cross">✗</span>${escapeHtml(i)}</li>`).join('');

  modalBody.innerHTML = `
    <div class="modal-header">
      <span class="modal-category">${escapeHtml(categoryLabels[tour.category] || tour.category)}</span>
      <h2 class="modal-title" id="modalTitle">${escapeHtml(tour.name)}</h2>
      <div class="modal-price-block">
        <div class="modal-price">$${formatPrice(tour.price)}<small>MXN / persona</small></div>
        <div class="modal-rating">
          <span style="color:var(--c-gold-dk)">★</span>
          <strong>${tour.rating}</strong>
          <span style="color:var(--c-text-lt)">${tour.reviews} opiniones</span>
        </div>
      </div>
    </div>

    <div class="modal-info-grid">
      <div class="modal-info-item"><div class="label">Duración</div><div class="value">${escapeHtml(tour.duration)}</div></div>
      <div class="modal-info-item"><div class="label">Tamaño de grupo</div><div class="value">${escapeHtml(tour.groupSize)}</div></div>
      <div class="modal-info-item"><div class="label">Dificultad</div><div class="value" style="color:${difficultyColors[tour.difficulty]||'inherit'}">${escapeHtml(tour.difficulty)}</div></div>
      <div class="modal-info-item"><div class="label">Horario</div><div class="value">${escapeHtml(tour.schedule)}</div></div>
    </div>

    <div class="modal-section">
      <h4>Descripción</h4>
      <p class="modal-desc">${escapeHtml(tour.description)}</p>
    </div>

    ${tour.includes?.length ? `
    <div class="modal-section">
      <h4>¿Qué incluye?</h4>
      <ul class="modal-list">${includesList}</ul>
    </div>` : ''}

    ${tour.notIncludes?.length ? `
    <div class="modal-section">
      <h4>No incluye</h4>
      <ul class="modal-list">${notIncludesList}</ul>
    </div>` : ''}

    <div class="modal-section">
      <h4>Punto de encuentro</h4>
      <p class="modal-desc">${escapeHtml(tour.meetingPoint)}</p>
    </div>

    <div class="modal-cta">
      <a href="#contacto" class="btn btn-primary" onclick="closeModal(); setTimeout(()=>{ document.getElementById('tour').value='${escapeHtml(tour.id)}'; }, 100)">
        Reservar este tour
      </a>
      <a href="https://wa.me/529991234567?text=${encodeURIComponent('Hola, me interesa el tour: ' + tour.name)}"
         target="_blank" rel="noopener noreferrer"
         class="btn btn-outline">
        Consultar por WhatsApp
      </a>
    </div>
  `;
}

modalClose?.addEventListener('click', closeModal);

modal?.addEventListener('click', (e) => {
  if (e.target === modal) closeModal();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && modal?.classList.contains('open')) closeModal();
});

window.closeModal = closeModal;

// ─── FORMULARIO DE CONTACTO ───────────────────────────────────
const form = document.getElementById('contactForm');
const submitBtn = document.getElementById('submitBtn');
const formStatus = document.getElementById('formStatus');
const messageInput = document.getElementById('message');
const charCount = document.getElementById('charCount');

// Contador de caracteres en textarea
messageInput?.addEventListener('input', () => {
  const len = messageInput.value.length;
  const max = 1000;
  if (charCount) {
    charCount.textContent = `${len}/${max}`;
    charCount.classList.toggle('near', len >= 800 && len < max);
    charCount.classList.toggle('at-limit', len >= max);
  }
});

// Validación en tiempo real al salir del campo
form?.querySelectorAll('input, select, textarea').forEach(field => {
  field.addEventListener('blur', () => validateField(field));
  field.addEventListener('input', () => {
    if (field.classList.contains('error')) validateField(field);
  });
});

function validateField(field) {
  const errorEl = document.getElementById(`${field.id}Error`);
  let error = '';

  if (field.name === 'honeypot') return true; // Ignorar honeypot

  const value = field.value.trim();

  switch (field.name) {
    case 'name':
      if (!value) error = 'El nombre es obligatorio.';
      else if (value.length < 2) error = 'Debe tener al menos 2 caracteres.';
      else if (value.length > 100) error = 'Máximo 100 caracteres.';
      else if (!/^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s'\-]+$/.test(value)) error = 'Solo letras y espacios.';
      break;
    case 'email':
      if (!value) error = 'El correo es obligatorio.';
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) error = 'Ingresa un correo válido.';
      break;
    case 'phone':
      if (value && !/^[\d\s+\-()]{7,20}$/.test(value)) error = 'Formato de teléfono inválido.';
      break;
    case 'message':
      if (!value) error = 'El mensaje es obligatorio.';
      else if (value.length < 10) error = 'Mínimo 10 caracteres.';
      else if (value.length > 1000) error = 'Máximo 1000 caracteres.';
      break;
  }

  field.classList.toggle('error', !!error);
  if (errorEl) errorEl.textContent = error;
  return !error;
}

function validateForm() {
  const fields = form?.querySelectorAll('input:not([name="honeypot"]), select, textarea');
  let valid = true;
  fields?.forEach(f => { if (!validateField(f)) valid = false; });
  return valid;
}

// Envío del formulario
form?.addEventListener('submit', async (e) => {
  e.preventDefault();

  if (!validateForm()) return;

  const btnText = submitBtn?.querySelector('.btn-text');
  const btnLoading = submitBtn?.querySelector('.btn-loading');

  // UI: estado de carga
  if (submitBtn) submitBtn.disabled = true;
  btnText?.classList.add('hidden');
  btnLoading?.classList.remove('hidden');
  formStatus?.classList.add('hidden');

  try {
    const body = {
      name:     form.querySelector('[name="name"]').value.trim(),
      email:    form.querySelector('[name="email"]').value.trim(),
      phone:    form.querySelector('[name="phone"]').value.trim(),
      tour:     form.querySelector('[name="tour"]').value,
      message:  form.querySelector('[name="message"]').value.trim(),
      honeypot: form.querySelector('[name="honeypot"]').value,
    };

    const res = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    const data = await res.json();

    if (data.success) {
      formStatus.className = 'form-status success';
      formStatus.innerHTML = `
        <strong>✓ ¡Mensaje enviado con éxito!</strong><br>
        ${escapeHtml(data.message)}<br>
        <small style="opacity:0.7">Referencia: ${escapeHtml(data.refId || '')}</small>
      `;
      form.reset();
      if (charCount) charCount.textContent = '0/1000';
    } else {
      // Errores de validación del servidor
      if (data.errors?.length) {
        data.errors.forEach(({ field, message }) => {
          const input = form.querySelector(`[name="${field}"]`);
          const errEl = document.getElementById(`${field}Error`);
          if (input) input.classList.add('error');
          if (errEl) errEl.textContent = message;
        });
        formStatus.className = 'form-status error';
        formStatus.innerHTML = `<strong>Por favor corrige los errores arriba.</strong>`;
      } else {
        formStatus.className = 'form-status error';
        formStatus.innerHTML = `<strong>Error:</strong> ${escapeHtml(data.message || 'Ocurrió un error. Inténtalo de nuevo.')}`;
      }
    }

  } catch (err) {
    formStatus.className = 'form-status error';
    formStatus.innerHTML = '<strong>Error de conexión.</strong> Inténtalo de nuevo o contáctanos por WhatsApp.';
    console.error('Error enviando formulario:', err);
  } finally {
    formStatus.classList.remove('hidden');
    if (submitBtn) submitBtn.disabled = false;
    btnText?.classList.remove('hidden');
    btnLoading?.classList.add('hidden');
    formStatus.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
});

// ─── INIT ─────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  // Iniciar con header scrolled si ya está abajo al cargar
  if (window.scrollY > 40) header?.classList.add('scrolled');
  
  // Cargar tours
  loadTours();
});
