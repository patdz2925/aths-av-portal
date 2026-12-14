const state = {
  activeTab: 'home',
  requestType: 'borrow',
  requesterRole: 'student',
  urgency: 'normal',
  selectedIssue: '',
  selectedItems: {}, // { itemId: qty }
  inventory: [],
  adminPin: sessionStorage.getItem('aths_av_pin') || '',
  adminFilter: 'all',
  adminRequests: [],
  lastTicketCode: '',
  lastTrackQuery: ''
};

const BLOCKED_TERMS = [
  'utot', 'tae', 'kalbo', 'tatay mo', 'nanay mo', 'mama mo', 'lolo mo', 'lola mo',
  'puta', 'putang', 'gago', 'gaga', 'tanga', 'bobo', 'boba', 'inutil', 'ulol',
  'tarantado', 'tarantada', 'pakyu', 'kantot', 'jakol', 'tite', 'titi', 'puke',
  'puki', 'bilat', 'burat', 'kupal', 'punyeta', 'leche', 'peste', 'yawa',
  'fuck', 'shit', 'bitch', 'asshole', 'bastard', 'dick', 'pussy', 'cock',
  'whore', 'slut', 'cunt', 'motherfucker', 'nigga', 'nigger', 'faggot', 'retard'
];

function containsInappropriateText(...values) {
  const combined = values
    .map((v) => String(v || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' '))
    .join(' ')
    .replace(/\s+/g, ' ');
  return BLOCKED_TERMS.some((term) => {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(^|\\s)${escaped}(\\s|$)`, 'i').test(combined) || (term.includes(' ') && combined.includes(term));
  });
}

function getSavedTickets() {
  try {
    return JSON.parse(localStorage.getItem('aths_my_tickets') || '[]');
  } catch {
    return [];
  }
}

function saveMyTicket(req) {
  const list = getSavedTickets().filter((t) => t.ticketCode !== req.ticketCode);
  list.unshift({
    ticketCode: req.ticketCode,
    idNumber: req.idNumber,
    fullName: req.fullName,
    type: req.type
  });
  localStorage.setItem('aths_my_tickets', JSON.stringify(list.slice(0, 8)));
  localStorage.setItem('aths_last_id', req.idNumber);
}

function renderSavedTicketsBar() {
  const bar = $('#saved-tickets-bar');
  if (!bar) return;
  const saved = getSavedTickets();
  if (saved.length === 0) {
    bar.classList.add('hidden');
    return;
  }
  bar.classList.remove('hidden');
  bar.innerHTML =
    `<span class="muted-text" style="align-self:center;font-weight:700;">My Recent Tickets:</span>` +
    saved
      .map(
        (t) =>
          `<button type="button" class="filter-pill" data-saved-code="${escapeHtml(t.ticketCode)}">${escapeHtml(t.ticketCode)} (${escapeHtml(t.idNumber)})</button>`
      )
      .join('');
}

// --- Helpers ---
function $(selector) {
  return document.querySelector(selector);
}
function $$(selector) {
  return Array.from(document.querySelectorAll(selector));
}
function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
function formatTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}
function formatStatus(status) {
  const map = {
    pending: 'Pending',
    approved: 'Approved',
    ready_pickup: 'Ready for Pick Up at AV Tech',
    borrowed: 'Borrowed Out',
    in_progress: 'Tech Dispatched',
    returned: 'Returned',
    resolved: 'Resolved',
    declined: 'Declined'
  };
  return map[status] || status;
}

// --- Navigation ---
function switchTab(tabName) {
  state.activeTab = tabName;
  $$('.tab-panel').forEach((p) => p.classList.remove('active'));
  $(`#tab-${tabName}`)?.classList.add('active');

  $$('.nav-btn, .mob-nav-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === tabName);
  });

  if (tabName === 'home' || tabName === 'request') {
    loadInventory();
  }
  if (tabName === 'admin' && state.adminPin) {
    loadAdminData();
  }
  if (tabName === 'track') {
    renderSavedTicketsBar();
    const saved = getSavedTickets();
    if (!state.lastTrackQuery && saved.length > 0) {
      $('#track-query').value = saved[0].ticketCode;
      runTrackSearch(saved[0].ticketCode);
    }
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function openRequestForm(type) {
  setRequestType(type);
  $('#ticket-success-card').classList.add('hidden');
  $('#av-request-form').closest('.form-card').classList.remove('hidden');
  switchTab('request');
}

// --- Inventory ---
async function loadInventory() {
  try {
    const res = await fetch('/api/inventory');
    const data = await res.json();
    state.inventory = data.inventory || [];
    renderHomeInventory();
    renderEquipmentSelector();
  } catch (err) {
    console.error('Failed to load inventory:', err);
  }
}

function renderHomeInventory() {
  const grid = $('#home-inventory-grid');
  const totalAvail = state.inventory.reduce((acc, item) => acc + item.availableQty, 0);
  $('#home-avail-count').textContent = totalAvail;
  $('#home-types-count').textContent = state.inventory.length;

  grid.innerHTML = state.inventory
    .map((item) => {
      const cls = item.availableQty === 0 ? 'none' : item.availableQty <= 2 ? 'low' : '';
      return `
        <div class="inv-chip">
          <span class="inv-chip-name">${escapeHtml(item.name)}</span>
          <span class="inv-chip-count ${cls}">${item.availableQty} / ${item.totalQty} available</span>
        </div>
      `;
    })
    .join('');
}

function renderEquipmentSelector() {
  const container = $('#equipment-selector');
  container.innerHTML = state.inventory
    .map((item) => {
      const qty = state.selectedItems[item.id] || 0;
      const disabledPlus = qty >= item.availableQty;
      const disabledMinus = qty <= 0;
      return `
        <div class="equip-item-row ${qty > 0 ? 'selected' : ''}">
          <div class="equip-info">
            <strong>${escapeHtml(item.name)}</strong>
            <span>${item.availableQty} available</span>
          </div>
          <div class="qty-stepper">
            <button type="button" class="qty-btn" data-qty-id="${item.id}" data-delta="-1" ${disabledMinus ? 'disabled' : ''}>-</button>
            <span class="qty-val">${qty}</span>
            <button type="button" class="qty-btn" data-qty-id="${item.id}" data-delta="1" ${disabledPlus ? 'disabled' : ''}>+</button>
          </div>
        </div>
      `;
    })
    .join('');
}

// --- Request Form ---
function setRequestType(type) {
  state.requestType = type;
  $$('.seg-btn').forEach((b) => b.classList.toggle('active', b.dataset.reqType === type));
  $('#borrow-fields').classList.toggle('hidden', type !== 'borrow');
  $('#troubleshoot-fields').classList.toggle('hidden', type !== 'troubleshoot');
}

function setRequesterRole(role) {
  state.requesterRole = role;
  $$('.role-pill').forEach((b) => b.classList.toggle('active', b.dataset.role === role));
  const sectionLabel = $('#section-label');
  const sectionInput = $('#section');
  const teacherStar = $('#teacher-req-star');
  const teacherInput = $('#teacherInCharge');

  if (role === 'student') {
    sectionLabel.innerHTML = 'Section <span class="req">*</span>';
    sectionInput.placeholder = '';
    teacherStar.classList.remove('hidden');
    teacherInput.required = true;
    teacherInput.placeholder = '';
  } else {
    sectionLabel.innerHTML = 'Department / Faculty <span class="req">*</span>';
    sectionInput.placeholder = '';
    teacherStar.classList.add('hidden');
    teacherInput.required = false;
    teacherInput.placeholder = 'Optional';
  }
}

async function handleRequestSubmit(e) {
  e.preventDefault();
  const errBox = $('#form-error');
  errBox.classList.add('hidden');

  const idNumber = $('#idNumber').value.trim();
  const section = $('#section').value.trim();
  const fullName = $('#fullName').value.trim();
  const teacherInCharge = $('#teacherInCharge').value.trim();
  const room = $('#room').value.trim();

  if (containsInappropriateText(idNumber, section, fullName, teacherInCharge, room, $('#purpose')?.value, $('#description')?.value)) {
    errBox.textContent = 'Please enter valid, respectful school information. Inappropriate words are not allowed.';
    errBox.classList.remove('hidden');
    return;
  }
  if (state.requesterRole === 'student' && !/^\d{2,4}-\d{3,6}$/.test(idNumber)) {
    errBox.textContent = 'Invalid Student ID format. Use XX-XXXX (e.g., 16-2116).';
    errBox.classList.remove('hidden');
    return;
  }
  if (state.requesterRole === 'teacher' && !/^(T-)?\d{2,4}(-\d{3,6})?$/i.test(idNumber)) {
    errBox.textContent = 'Invalid Faculty ID format (e.g., T-0412 or 16-2116).';
    errBox.classList.remove('hidden');
    return;
  }
  if (state.requesterRole === 'student' && !/^(7|8|9|10|11|12)\s*[-–]\s*[A-Za-z0-9.\s]{1,20}$/.test(section)) {
    errBox.textContent = 'Invalid Section format. Use Grade-Section (e.g., 12-2 or 11-STEM).';
    errBox.classList.remove('hidden');
    return;
  }
  if (!/^[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ\s'.-]{2,}$/.test(fullName) || fullName.split(/\s+/).length < 2) {
    errBox.textContent = 'Please enter your real Full Name (First and Last name, letters only).';
    errBox.classList.remove('hidden');
    return;
  }

  const payload = {
    type: state.requestType,
    requesterRole: state.requesterRole,
    idNumber,
    section,
    fullName,
    teacherInCharge,
    room
  };

  if (state.requestType === 'borrow') {
    const items = Object.entries(state.selectedItems)
      .filter(([, qty]) => qty > 0)
      .map(([id, qty]) => {
        const inv = state.inventory.find((i) => i.id === id);
        return { id, name: inv ? inv.name : id, qty };
      });
    payload.items = items;
    payload.returnTime = $('#returnTime').value.trim();
    payload.purpose = $('#purpose').value.trim();
  } else {
    payload.issueType = state.selectedIssue;
    payload.urgency = state.urgency;
    payload.description = $('#description').value.trim();
  }

  const submitBtn = $('#submit-request-btn');
  submitBtn.disabled = true;
  submitBtn.textContent = 'Submitting...';

  try {
    const res = await fetch('/api/requests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Could not submit request.');
    }

    state.lastTicketCode = data.request.ticketCode;
    saveMyTicket(data.request);
    renderSavedTicketsBar();
    $('#success-ticket-code').textContent = data.request.ticketCode;
    $('#success-summary').textContent = `${data.request.fullName} (${data.request.idNumber} • ${data.request.section}) — ${data.request.room}`;

    $('#av-request-form').reset();
    state.selectedItems = {};
    state.selectedIssue = '';
    $$('#issue-chips .chip-btn').forEach((c) => c.classList.remove('active'));
    setRequesterRole('student');
    renderEquipmentSelector();

    $('#av-request-form').closest('.form-card').classList.add('hidden');
    $('#ticket-success-card').classList.remove('hidden');
    loadInventory();
  } catch (err) {
    errBox.textContent = err.message;
    errBox.classList.remove('hidden');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Submit Request to AV Technicians';
  }
}

// --- Track Status ---
async function runTrackSearch(query) {
  const q = query.trim();
  if (!q) return;
  state.lastTrackQuery = q;
  const param = q.toUpperCase().startsWith('AV-')
    ? `code=${encodeURIComponent(q)}`
    : `idNumber=${encodeURIComponent(q)}`;

  try {
    const res = await fetch(`/api/requests/lookup?${param}`);
    const data = await res.json();
    renderRequestList($('#track-results'), data.requests || [], false);
  } catch (err) {
    console.error(err);
  }
}

// --- Shared Request Card Renderer ---
function renderRequestList(container, list, isAdminView) {
  if (!list || list.length === 0) {
    container.innerHTML = `<div class="empty-state"><p>No matching requests found.</p></div>`;
    return;
  }

  container.innerHTML = list
    .map((req) => {
      const detailsHtml =
        req.type === 'borrow'
          ? `<strong>Items:</strong> ${(req.items || []).map((i) => `${escapeHtml(i.name)} (x${i.qty})`).join(', ')}
             ${req.returnTime ? ` &bull; <strong>Return:</strong> ${escapeHtml(req.returnTime)}` : ''}
             ${req.purpose ? `<br/><strong>Purpose:</strong> ${escapeHtml(req.purpose)}` : ''}`
          : `<strong>Issue:</strong> ${escapeHtml(req.issueType)}
             ${req.description ? `<br/><strong>Notes:</strong> ${escapeHtml(req.description)}` : ''}`;

      const adminActionsHtml = isAdminView ? buildAdminActions(req) : '';

      return `
        <article class="request-card" data-req-id="${req.id}">
          <div class="req-card-top">
            <div class="ticket-badges">
              <span class="ticket-code">${escapeHtml(req.ticketCode)}</span>
              <span class="pill-badge blue-pill">${req.type === 'borrow' ? 'Borrow' : 'TV Troubleshoot'}</span>
              <span class="status-badge status-${req.status}">${formatStatus(req.status)}</span>
              ${req.urgency === 'urgent' ? '<span class="urgent-badge">URGENT</span>' : ''}
            </div>
            <span class="muted-text">${formatTime(req.createdAt)}</span>
          </div>

          <div class="req-meta-grid">
            <div class="req-meta-item"><span>Name</span><strong>${escapeHtml(req.fullName)}</strong></div>
            <div class="req-meta-item"><span>ID No. &amp; Section</span><strong>${escapeHtml(req.idNumber)} &bull; ${escapeHtml(req.section)}</strong></div>
            <div class="req-meta-item"><span>Teacher-in-Charge</span><strong>${escapeHtml(req.teacherInCharge || 'N/A')}</strong></div>
            <div class="req-meta-item"><span>Room / Location</span><strong>${escapeHtml(req.room)}</strong></div>
          </div>

          <div class="req-detail-box">${detailsHtml}</div>

          ${req.assignedTech || req.techNotes ? `
            <div class="muted-text" style="margin-bottom:8px;">
              ${req.assignedTech ? `<strong>Tech:</strong> ${escapeHtml(req.assignedTech)} ` : ''}
              ${req.techNotes ? `&bull; <strong>Remarks:</strong> ${escapeHtml(req.techNotes)}` : ''}
            </div>
          ` : ''}

          ${adminActionsHtml}
        </article>
      `;
    })
    .join('');
}

function buildAdminActions(req) {
  const btns = [];
  if (req.type === 'borrow') {
    if (req.status === 'pending') {
      btns.push(`<button class="action-chip action-ready" data-status="ready_pickup">Ready for Pick Up</button>`);
      btns.push(`<button class="action-chip action-approve" data-status="borrowed">Release Now</button>`);
      btns.push(`<button class="action-chip action-decline" data-status="declined">Decline</button>`);
    } else if (req.status === 'ready_pickup') {
      btns.push(`<button class="action-chip action-approve" data-status="borrowed">Mark Picked Up</button>`);
      btns.push(`<button class="action-chip action-decline" data-status="declined">Cancel</button>`);
    } else if (req.status === 'approved' || req.status === 'borrowed') {
      btns.push(`<button class="action-chip action-complete" data-status="returned">Mark Returned</button>`);
    }
  } else {
    if (req.status === 'pending') {
      btns.push(`<button class="action-chip action-approve" data-status="in_progress">Dispatch Tech</button>`);
      btns.push(`<button class="action-chip action-complete" data-status="resolved">Mark Resolved</button>`);
    } else if (req.status === 'in_progress') {
      btns.push(`<button class="action-chip action-complete" data-status="resolved">Mark Resolved</button>`);
    }
  }
  btns.push(`<button class="action-chip action-delete" data-delete="1">Delete</button>`);
  return `<div class="req-actions-row">${btns.join('')}</div>`;
}

// --- Admin Panel ---
async function verifyAdminPin(pin) {
  const errBox = $('#admin-login-error');
  errBox.classList.add('hidden');

  try {
    const res = await fetch('/api/admin/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin })
    });
    if (!res.ok) {
      throw new Error('Incorrect PIN. Default AV Tech PIN is 1970.');
    }
    state.adminPin = pin;
    sessionStorage.setItem('aths_av_pin', pin);
    $('#admin-login-card').classList.add('hidden');
    $('#admin-dashboard').classList.remove('hidden');
    loadAdminData();
    initQrGenerator();
  } catch (err) {
    errBox.textContent = err.message;
    errBox.classList.remove('hidden');
  }
}

async function loadAdminData() {
  if (!state.adminPin) return;
  try {
    const res = await fetch('/api/requests', {
      headers: { 'x-admin-pin': state.adminPin }
    });
    if (res.status === 401) {
      logoutAdmin();
      return;
    }
    const data = await res.json();
    state.adminRequests = data.requests || [];
    state.inventory = data.inventory || [];

    $('#stat-pending').textContent = data.stats.pendingCount;
    $('#stat-borrowed').textContent = data.stats.activeBorrowCount;
    $('#stat-trouble').textContent = data.stats.activeTroubleshootCount;
    $('#stat-completed').textContent = data.stats.completedCount;

    renderFilteredAdminRequests();
    renderAdminInventory();
  } catch (err) {
    console.error(err);
  }
}

function renderFilteredAdminRequests() {
  const f = state.adminFilter;
  const filtered = state.adminRequests.filter((r) => {
    if (f === 'all') return true;
    if (f === 'pending') return r.status === 'pending';
    if (f === 'borrow') return r.type === 'borrow';
    if (f === 'troubleshoot') return r.type === 'troubleshoot';
    if (f === 'active') return ['approved', 'ready_pickup', 'borrowed', 'in_progress'].includes(r.status);
    if (f === 'completed') return ['returned', 'resolved', 'declined'].includes(r.status);
    return true;
  });
  renderRequestList($('#admin-requests-list'), filtered, true);
}

function renderAdminInventory() {
  const grid = $('#admin-inventory-table');
  grid.innerHTML = state.inventory
    .map(
      (item) => `
      <div class="inv-admin-card" data-inv-id="${escapeHtml(item.id)}">
        <div class="inv-admin-top">
          <div>
            <span class="inv-chip-name">${escapeHtml(item.name)}</span>
            <span class="pill-badge blue-pill" style="margin-top:4px;font-size:10px;padding:3px 9px;">${escapeHtml(item.category || 'General')}</span>
          </div>
          <button type="button" class="inv-remove-btn" data-inv-remove="1">Remove</button>
        </div>

        <div class="muted-text">
          Out: <strong>${item.outQty}</strong> &bull;
          <span class="inv-chip-count ${item.availableQty === 0 ? 'none' : ''}">${item.availableQty} Available</span>
        </div>

        <div class="inv-qty-controls">
          <button type="button" class="qty-btn" data-inv-delta="-1" ${item.totalQty <= 0 ? 'disabled' : ''}>-</button>
          <input type="number" class="inv-qty-input" min="0" max="999" value="${item.totalQty}" aria-label="Daily total for ${escapeHtml(item.name)}" />
          <button type="button" class="qty-btn" data-inv-delta="1">+</button>
          <button type="button" class="action-chip action-approve" data-inv-save="1" style="margin-left:auto;">Save</button>
        </div>
      </div>
    `
    )
    .join('');
}

async function saveInventoryQty(id, totalQty) {
  const errBox = $('#inventory-error');
  errBox.classList.add('hidden');
  try {
    const res = await fetch(`/api/inventory/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-pin': state.adminPin
      },
      body: JSON.stringify({ totalQty })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Could not update inventory.');
    loadAdminData();
    loadInventory();
  } catch (err) {
    errBox.textContent = err.message;
    errBox.classList.remove('hidden');
  }
}

async function addInventoryItem(e) {
  e.preventDefault();
  const errBox = $('#inventory-error');
  errBox.classList.add('hidden');
  const name = $('#new-item-name').value.trim();
  const category = $('#new-item-category').value;
  const totalQty = Number($('#new-item-qty').value);

  try {
    const res = await fetch('/api/inventory', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-pin': state.adminPin
      },
      body: JSON.stringify({ name, category, totalQty })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Could not add item.');
    $('#add-inventory-form').reset();
    $('#new-item-qty').value = 1;
    loadAdminData();
    loadInventory();
  } catch (err) {
    errBox.textContent = err.message;
    errBox.classList.remove('hidden');
  }
}

async function removeInventoryItem(id) {
  if (!confirm('Remove this equipment item from the list?')) return;
  const errBox = $('#inventory-error');
  errBox.classList.add('hidden');
  try {
    const res = await fetch(`/api/inventory/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { 'x-admin-pin': state.adminPin }
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Could not remove item.');
    loadAdminData();
    loadInventory();
  } catch (err) {
    errBox.textContent = err.message;
    errBox.classList.remove('hidden');
  }
}

function logoutAdmin() {
  state.adminPin = '';
  sessionStorage.removeItem('aths_av_pin');
  $('#admin-dashboard').classList.add('hidden');
  $('#admin-login-card').classList.remove('hidden');
  $('#admin-pin-input').value = '';
}

async function updateRequestStatus(id, status) {
  let assignedTech;
  if (status === 'ready_pickup' || status === 'borrowed' || status === 'in_progress') {
    assignedTech = prompt('Enter AV Technician Name (optional):', 'ATecHS AV Tech') ?? '';
  }
  await fetch(`/api/requests/${id}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'x-admin-pin': state.adminPin
    },
    body: JSON.stringify({ status, assignedTech })
  });
  loadAdminData();
  loadInventory();
}

async function deleteRequest(id) {
  if (!confirm('Delete this request record?')) return;
  await fetch(`/api/requests/${id}`, {
    method: 'DELETE',
    headers: { 'x-admin-pin': state.adminPin }
  });
  loadAdminData();
  loadInventory();
}

// --- QR Code Generator ---
async function initQrGenerator() {
  const urlInput = $('#qr-url-input');
  if (!urlInput.value) {
    urlInput.value = window.location.origin;
  }
  renderQrCode(urlInput.value);

  try {
    const res = await fetch('/api/network-info');
    const info = await res.json();
    const lanContainer = $('#lan-suggestions');
    const chips = [
      `<button type="button" class="filter-pill" data-qr-url="${escapeHtml(window.location.origin)}">Current URL</button>`
    ];
    for (const addr of info.addresses || []) {
      const lanUrl = `http://${addr.address}:${info.port}`;
      chips.push(`<button type="button" class="filter-pill" data-qr-url="${escapeHtml(lanUrl)}">Wi-Fi: ${escapeHtml(addr.address)}</button>`);
    }
    lanContainer.innerHTML = chips.join('');
  } catch (err) {
    console.error(err);
  }
}

async function renderQrCode(url) {
  const img = $('#qr-image');
  if (!img) return;
  const targetUrl = (url || window.location.origin).trim();
  try {
    const res = await fetch(`/api/qr?text=${encodeURIComponent(targetUrl)}`);
    const data = await res.json();
    if (data.dataUrl) {
      img.src = data.dataUrl;
    }
  } catch (err) {
    console.error('Failed to render QR code:', err);
  }
}

// --- Event Listeners ---
document.addEventListener('DOMContentLoaded', () => {
  // Nav clicks
  $$('.nav-btn, .mob-nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });
  $$('[data-tab-jump]').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tabJump));
  });

  // Home CTA buttons
  $('#hero-borrow-btn').addEventListener('click', () => openRequestForm('borrow'));
  $('#hero-trouble-btn').addEventListener('click', () => openRequestForm('troubleshoot'));
  $$('[data-quick-request]').forEach((btn) => {
    btn.addEventListener('click', () => openRequestForm(btn.dataset.quickRequest));
  });

  // Request Form toggles
  $$('.seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => setRequestType(btn.dataset.reqType));
  });
  $$('.role-pill').forEach((btn) => {
    btn.addEventListener('click', () => setRequesterRole(btn.dataset.role));
  });
  $$('.urgency-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.urgency = btn.dataset.urgency;
      $$('.urgency-pill').forEach((b) => b.classList.toggle('active', b === btn));
    });
  });

  // Issue chips
  $('#issue-chips').addEventListener('click', (e) => {
    const btn = e.target.closest('.chip-btn');
    if (!btn) return;
    state.selectedIssue = btn.dataset.issue;
    $$('#issue-chips .chip-btn').forEach((b) => b.classList.toggle('active', b === btn));
  });

  // Equipment stepper
  $('#equipment-selector').addEventListener('click', (e) => {
    const btn = e.target.closest('.qty-btn');
    if (!btn) return;
    const id = btn.dataset.qtyId;
    const delta = Number(btn.dataset.delta);
    const inv = state.inventory.find((i) => i.id === id);
    const max = inv ? inv.availableQty : 10;
    const next = Math.max(0, Math.min(max, (state.selectedItems[id] || 0) + delta));
    state.selectedItems[id] = next;
    renderEquipmentSelector();
  });

  $('#av-request-form').addEventListener('submit', handleRequestSubmit);

  $('#submit-another-btn').addEventListener('click', () => {
    $('#ticket-success-card').classList.add('hidden');
    $('#av-request-form').closest('.form-card').classList.remove('hidden');
  });
  $('#track-new-ticket-btn').addEventListener('click', () => {
    $('#track-query').value = state.lastTicketCode;
    switchTab('track');
    runTrackSearch(state.lastTicketCode);
  });

  // Track form
  $('#track-form').addEventListener('submit', (e) => {
    e.preventDefault();
    runTrackSearch($('#track-query').value);
  });
  $('#saved-tickets-bar').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-saved-code]');
    if (!btn) return;
    $('#track-query').value = btn.dataset.savedCode;
    runTrackSearch(btn.dataset.savedCode);
  });

  // Admin login & controls
  $('#admin-login-form').addEventListener('submit', (e) => {
    e.preventDefault();
    verifyAdminPin($('#admin-pin-input').value.trim());
  });
  $('#admin-refresh-btn').addEventListener('click', loadAdminData);
  $('#admin-logout-btn').addEventListener('click', logoutAdmin);

  $$('.subnav-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const view = btn.dataset.adminView;
      $$('.subnav-btn').forEach((b) => b.classList.toggle('active', b === btn));
      $$('.admin-subview').forEach((v) => v.classList.add('hidden'));
      $(`#admin-view-${view}`).classList.remove('hidden');
      if (view === 'qr') initQrGenerator();
    });
  });

  $$('.filter-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.adminFilter = btn.dataset.filter;
      $$('.filter-pill').forEach((b) => b.classList.toggle('active', b === btn));
      renderFilteredAdminRequests();
    });
  });

  $('#admin-requests-list').addEventListener('click', (e) => {
    const card = e.target.closest('.request-card');
    if (!card) return;
    const id = card.dataset.reqId;
    const statusBtn = e.target.closest('[data-status]');
    const delBtn = e.target.closest('[data-delete]');
    if (statusBtn) updateRequestStatus(id, statusBtn.dataset.status);
    if (delBtn) deleteRequest(id);
  });

  // Inventory controls
  $('#add-inventory-form').addEventListener('submit', addInventoryItem);
  $('#admin-inventory-table').addEventListener('click', (e) => {
    const card = e.target.closest('.inv-admin-card');
    if (!card) return;
    const id = card.dataset.invId;
    const input = card.querySelector('.inv-qty-input');
    const deltaBtn = e.target.closest('[data-inv-delta]');
    const saveBtn = e.target.closest('[data-inv-save]');
    const removeBtn = e.target.closest('[data-inv-remove]');

    if (deltaBtn) {
      const next = Math.max(0, Math.min(999, Number(input.value || 0) + Number(deltaBtn.dataset.invDelta)));
      input.value = next;
      saveInventoryQty(id, next);
    } else if (saveBtn) {
      saveInventoryQty(id, Number(input.value));
    } else if (removeBtn) {
      removeInventoryItem(id);
    }
  });

  // QR controls
  $('#qr-url-input').addEventListener('input', (e) => renderQrCode(e.target.value));
  $('#lan-suggestions').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-qr-url]');
    if (!btn) return;
    $('#qr-url-input').value = btn.dataset.qrUrl;
    renderQrCode(btn.dataset.qrUrl);
  });
  $('#print-qr-btn').addEventListener('click', () => window.print());
  $('#download-qr-btn').addEventListener('click', () => {
    const img = $('#qr-image');
    if (!img || !img.src) return;
    const link = document.createElement('a');
    link.download = 'ATHS-AV-Portal-QR.png';
    link.href = img.src;
    link.click();
  });

  // Auto-unlock admin if already signed in during session
  if (state.adminPin) {
    $('#admin-login-card').classList.add('hidden');
    $('#admin-dashboard').classList.remove('hidden');
  }

  // Initial load & live sync
  loadInventory();
  renderSavedTicketsBar();
  initLiveSync();
});

function initLiveSync() {
  if (typeof EventSource !== 'undefined') {
    const es = new EventSource('/api/events');
    es.addEventListener('requests_updated', () => {
      loadInventory();
      if (state.adminPin) {
        loadAdminData();
      }
      if (state.activeTab === 'track' && state.lastTrackQuery) {
        runTrackSearch(state.lastTrackQuery);
      }
    });
  }
  setInterval(() => {
    if (state.adminPin && state.activeTab === 'admin') {
      loadAdminData();
    } else if (state.activeTab === 'track' && state.lastTrackQuery) {
      runTrackSearch(state.lastTrackQuery);
    }
  }, 15000);
}
