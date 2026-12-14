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
    fullName: req.fullName,
    type: req.type,
    cancelToken: req.cancelToken || ''
  });
  localStorage.setItem('aths_my_tickets', JSON.stringify(list.slice(0, 8)));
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
          `<button type="button" class="filter-pill" data-saved-code="${escapeHtml(t.ticketCode)}">${escapeHtml(t.ticketCode)}${t.fullName ? ` (${escapeHtml(t.fullName)})` : ''}</button>`
      )
      .join('');
}

let audioCtx = null;
const alertedBorrowIds = new Set();
const alertedBorrowCodes = new Set();
let adminInitialLoaded = false;

function unlockAlertAudio() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  if (!audioCtx) audioCtx = new Ctx();
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
}

async function playBorrowAlertSound() {
  if (!state.adminPin) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') {
      await audioCtx.resume().catch(() => {});
    }
    const now = audioCtx.currentTime;
    const notes = [880, 1174.66, 1567.98];
    notes.forEach((freq, idx) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.13);
      gain.gain.setValueAtTime(0.001, now + idx * 0.13);
      gain.gain.exponentialRampToValueAtTime(0.35, now + idx * 0.13 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.13 + 0.34);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now + idx * 0.13);
      osc.stop(now + idx * 0.13 + 0.36);
    });
  } catch {
    // Ignore audio errors if browser blocks autoplay before user interaction
  }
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
    declined: 'Declined',
    cancelled: 'Cancelled'
  };
  return map[status] || status;
}

// --- Navigation ---
function switchTab(tabName) {
  state.activeTab = tabName;
  $$('.tab-panel').forEach((p) => p.classList.remove('active'));
  $(`#tab-${tabName}`)?.classList.add('active');

  $$('.nav-btn, .mob-nav-btn').forEach((btn) => {
    const isActive = btn.dataset.tab === tabName;
    btn.classList.toggle('active', isActive);
    if (isActive) btn.setAttribute('aria-current', 'page');
    else btn.removeAttribute('aria-current');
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
    if (!res.ok) throw new Error('Unable to load equipment inventory.');
    const data = await res.json();
    state.inventory = data.inventory || [];
    renderHomeInventory();
    renderEquipmentSelector();
  } catch (err) {
    console.error('Failed to load inventory:', err);
    const retryHtml = `<div class="empty-state"><p>Could not load equipment list. Please check your connection.</p><button type="button" class="btn-secondary btn-sm" style="margin-top:8px;" onclick="loadInventory()">Try Again</button></div>`;
    if ($('#home-inventory-grid')) $('#home-inventory-grid').innerHTML = retryHtml;
    if ($('#equipment-selector')) $('#equipment-selector').innerHTML = retryHtml;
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
      const outOfStock = item.availableQty === 0 && qty === 0;
      return `
        <div class="equip-item-row ${qty > 0 ? 'selected' : ''} ${outOfStock ? 'out-of-stock' : ''}">
          <div class="equip-info">
            <strong>${escapeHtml(item.name)}</strong>
            <span>${outOfStock ? 'Out of stock' : `${item.availableQty} available`}</span>
          </div>
          <div class="qty-stepper">
            <button type="button" class="qty-btn" data-qty-id="${item.id}" data-delta="-1" aria-label="Decrease quantity of ${escapeHtml(item.name)}" ${disabledMinus ? 'disabled' : ''}>-</button>
            <span class="qty-val">${qty}</span>
            <button type="button" class="qty-btn" data-qty-id="${item.id}" data-delta="1" aria-label="Increase quantity of ${escapeHtml(item.name)}" ${disabledPlus ? 'disabled' : ''}>+</button>
          </div>
        </div>
      `;
    })
    .join('');
}

// --- Request Form ---
function setRequestType(type) {
  state.requestType = type;
  $$('.seg-btn').forEach((b) => {
    const active = b.dataset.reqType === type;
    b.classList.toggle('active', active);
    b.setAttribute('aria-selected', String(active));
  });
  $('#borrow-fields').classList.toggle('hidden', type !== 'borrow');
  $('#troubleshoot-fields').classList.toggle('hidden', type !== 'troubleshoot');
}

function setRequesterRole(role) {
  state.requesterRole = role;
  $$('.role-pill').forEach((b) => {
    const active = b.dataset.role === role;
    b.classList.toggle('active', active);
    b.setAttribute('aria-pressed', String(active));
  });
  const sectionLabel = $('#section-label');
  const sectionInput = $('#section');
  const teacherStar = $('#teacher-req-star');
  const teacherInput = $('#teacherInCharge');

  if (role === 'student') {
    sectionLabel.innerHTML = 'Section <span class="req">*</span>';
    sectionInput.placeholder = 'e.g. 11-3 STEM';
    teacherStar.classList.remove('hidden');
    teacherInput.required = true;
    teacherInput.placeholder = 'e.g. Mr. Dela Cruz';
  } else {
    sectionLabel.innerHTML = 'Department / Faculty <span class="req">*</span>';
    sectionInput.placeholder = 'e.g. SHS Faculty';
    teacherStar.classList.add('hidden');
    teacherInput.required = false;
    teacherInput.placeholder = 'Optional';
  }
}

function clearFormFieldErrors() {
  $$('#av-request-form .input-invalid').forEach((el) => {
    el.classList.remove('input-invalid');
    el.removeAttribute('aria-invalid');
  });
}

function showFormError(message, fieldEl) {
  const errBox = $('#form-error');
  errBox.textContent = message;
  errBox.classList.remove('hidden');
  if (fieldEl) {
    fieldEl.classList.add('input-invalid');
    fieldEl.setAttribute('aria-invalid', 'true');
    fieldEl.focus({ preventScroll: false });
    fieldEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}

async function handleRequestSubmit(e) {
  e.preventDefault();
  const errBox = $('#form-error');
  errBox.classList.add('hidden');
  clearFormFieldErrors();

  const sectionEl = $('#section');
  const nameEl = $('#fullName');
  const teacherEl = $('#teacherInCharge');
  const roomEl = $('#room');

  const section = sectionEl.value.trim();
  const fullName = nameEl.value.trim();
  const teacherInCharge = teacherEl.value.trim();
  const room = roomEl.value.trim();

  if (containsInappropriateText(section, fullName, teacherInCharge, room, $('#purpose')?.value, $('#description')?.value)) {
    showFormError('Please enter valid, respectful school information. Inappropriate words are not allowed.');
    return;
  }
  if (state.requesterRole === 'student' && !/^(7|8|9|10|11|12)\s*[-–]\s*[A-Za-z0-9.\s]{1,20}$/.test(section)) {
    showFormError('Invalid Section format. Use Grade-Section (e.g., 11-3 STEM).', sectionEl);
    return;
  }
  if (state.requesterRole === 'teacher' && !section) {
    showFormError('Please enter your Department / Faculty.', sectionEl);
    return;
  }
  if (!/^[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ\s'.-]{2,}$/.test(fullName) || fullName.split(/\s+/).length < 2) {
    showFormError('Please enter your real Full Name (First and Last name, letters only).', nameEl);
    return;
  }
  if (state.requesterRole === 'student' && !teacherInCharge) {
    showFormError('Please enter the Teacher-in-Charge.', teacherEl);
    return;
  }
  if (!room) {
    showFormError('Please enter the Room or Location.', roomEl);
    return;
  }

  const payload = {
    type: state.requestType,
    requesterRole: state.requesterRole,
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
    if (items.length === 0) {
      showFormError('Please select at least 1 piece of equipment to borrow.');
      return;
    }
    payload.items = items;
    payload.returnTime = $('#returnTime').value.trim();
    payload.purpose = $('#purpose').value.trim();
  } else {
    if (!state.selectedIssue) {
      showFormError('Please select a TV / AV Issue Type.');
      return;
    }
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
    $('#success-summary').textContent = `${data.request.fullName} (${data.request.section}) — ${data.request.room}`;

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
    : `name=${encodeURIComponent(q)}`;

  const resultsEl = $('#track-results');
  const searchBtn = $('#track-search-btn');
  if (searchBtn) searchBtn.disabled = true;
  resultsEl.innerHTML = `<div class="empty-state"><p>Searching for requests...</p></div>`;

  try {
    const res = await fetch(`/api/requests/lookup?${param}`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Could not search requests.');
    renderRequestList(resultsEl, data.requests || [], false);
  } catch (err) {
    console.error(err);
    resultsEl.innerHTML = `<div class="empty-state"><p>${escapeHtml(err.message || 'Network error while searching.')}</p><button type="button" class="btn-secondary btn-sm" style="margin-top:8px;" onclick="runTrackSearch(state.lastTrackQuery)">Try Again</button></div>`;
  } finally {
    if (searchBtn) searchBtn.disabled = false;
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
      const headline =
        req.type === 'borrow'
          ? (req.items || []).map((i) => `${escapeHtml(i.name)} ×${i.qty}`).join(', ')
          : escapeHtml(req.issueType);

      const subDetails =
        req.type === 'borrow'
          ? [
              req.returnTime ? `Return by ${escapeHtml(req.returnTime)}` : '',
              req.purpose ? escapeHtml(req.purpose) : ''
            ]
              .filter(Boolean)
              .join(' · ')
          : escapeHtml(req.description || '');

      const showTeacher =
        req.teacherInCharge &&
        req.teacherInCharge.trim().toLowerCase() !== req.fullName.trim().toLowerCase();

      const whoParts = [
        `${escapeHtml(req.fullName)} (${escapeHtml(req.section)})`,
        showTeacher ? `Teacher: ${escapeHtml(req.teacherInCharge)}` : ''
      ].filter(Boolean);

      const adminActionsHtml = isAdminView ? buildAdminActions(req) : buildStudentActions(req);

      return `
        <article class="request-card ${req.urgency === 'urgent' ? 'is-urgent' : ''}" data-req-id="${req.id}">
          <div class="req-card-top">
            <div class="req-title-group">
              <strong class="req-room">${escapeHtml(req.room)}</strong>
              <span class="req-sep" aria-hidden="true">&middot;</span>
              <span class="ticket-code">${escapeHtml(req.ticketCode)}</span>
              <span class="req-type-label">${req.type === 'borrow' ? 'Borrow' : 'TV Troubleshoot'}</span>
            </div>
            <div class="req-status-group">
              ${req.urgency === 'urgent' ? '<span class="urgent-tag">Urgent</span>' : ''}
              <span class="status-badge status-${req.status}">${formatStatus(req.status)}</span>
              <span class="req-time">${formatTime(req.createdAt)}</span>
            </div>
          </div>

          <div class="req-body">
            <p class="req-headline">${headline}</p>
            ${subDetails ? `<p class="req-notes">${subDetails}</p>` : ''}
            <p class="req-who">${whoParts.join(' &middot; ')}</p>
            ${req.assignedTech || req.techNotes ? `
              <p class="req-tech-line">
                ${req.assignedTech ? `<strong>Tech:</strong> ${escapeHtml(req.assignedTech)}` : ''}
                ${req.assignedTech && req.techNotes ? ' &middot; ' : ''}
                ${req.techNotes ? `<strong>Remarks:</strong> ${escapeHtml(req.techNotes)}` : ''}
              </p>
            ` : ''}
          </div>

          ${adminActionsHtml}
        </article>
      `;
    })
    .join('');
}

function buildStudentActions(req) {
  if (req.status !== 'pending' && req.status !== 'ready_pickup') return '';
  const saved = getSavedTickets().find((t) => t.ticketCode === req.ticketCode && t.cancelToken);
  if (!saved) return '';
  return `<div class="req-actions-row">
    <button type="button" class="action-chip action-decline" data-cancel-request="1" data-ticket="${escapeHtml(req.ticketCode)}" data-cancel-token="${escapeHtml(saved.cancelToken)}">Cancel Request</button>
    <span class="muted-text">No longer need it? Cancel so the gear or technician is free for others.</span>
  </div>`;
}

async function cancelOwnRequest(id, cancelToken, ticketCode, btn) {
  if (!btn.dataset.confirming) {
    btn.dataset.confirming = '1';
    const orig = btn.textContent;
    btn.textContent = 'Tap again to confirm';
    setTimeout(() => {
      if (btn.isConnected && btn.dataset.confirming) {
        delete btn.dataset.confirming;
        btn.textContent = orig;
      }
    }, 4000);
    return;
  }
  btn.disabled = true;
  btn.textContent = 'Cancelling...';
  try {
    const res = await fetch(`/api/requests/${encodeURIComponent(id)}/cancel`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cancelToken, ticketCode })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Could not cancel this request.');
    loadInventory();
    if (state.lastTrackQuery) runTrackSearch(state.lastTrackQuery);
  } catch (err) {
    btn.disabled = false;
    delete btn.dataset.confirming;
    btn.textContent = 'Cancel Request';
    const row = btn.closest('.req-actions-row');
    if (row && !row.querySelector('.cancel-error')) {
      const msg = document.createElement('p');
      msg.className = 'cancel-error muted-text';
      msg.setAttribute('role', 'alert');
      msg.style.color = '#b91c1c';
      msg.textContent = err.message;
      row.appendChild(msg);
    }
  }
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
  const loginBtn = $('#admin-login-btn');
  errBox.classList.add('hidden');
  if (loginBtn) {
    loginBtn.disabled = true;
    loginBtn.textContent = 'Unlocking...';
  }

  try {
    const res = await fetch('/api/admin/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin })
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || 'Incorrect PIN. Contact ATecHS officers for access.');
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
  } finally {
    if (loginBtn) {
      loginBtn.disabled = false;
      loginBtn.textContent = 'Unlock Panel';
    }
  }
}

async function loadAdminData() {
  if (!state.adminPin) return;
  const errBox = $('#admin-requests-error');
  if (errBox) errBox.classList.add('hidden');
  try {
    const res = await fetch('/api/requests', {
      headers: { 'x-admin-pin': state.adminPin }
    });
    if (res.status === 401) {
      logoutAdmin();
      return;
    }
    if (!res.ok) throw new Error('Could not load admin queue.');
    const data = await res.json();
    state.adminRequests = data.requests || [];
    state.inventory = data.inventory || [];

    if (!adminInitialLoaded) {
      state.adminRequests.forEach((r) => {
        alertedBorrowIds.add(r.id);
        alertedBorrowCodes.add(r.ticketCode);
      });
      adminInitialLoaded = true;
    } else {
      let hasNewBorrow = false;
      for (const r of state.adminRequests) {
        if (!alertedBorrowIds.has(r.id)) {
          alertedBorrowIds.add(r.id);
          const alreadyAlerted = alertedBorrowCodes.has(r.ticketCode);
          alertedBorrowCodes.add(r.ticketCode);
          if (!alreadyAlerted && r.type === 'borrow' && r.status === 'pending') {
            hasNewBorrow = true;
          }
        }
      }
      if (hasNewBorrow) {
        playBorrowAlertSound();
      }
    }

    $('#stat-pending').textContent = data.stats.pendingCount;
    $('#stat-borrowed').textContent = data.stats.activeBorrowCount;
    $('#stat-trouble').textContent = data.stats.activeTroubleshootCount;
    $('#stat-completed').textContent = data.stats.completedCount;

    renderFilteredAdminRequests();
    renderAdminInventory();
  } catch (err) {
    console.error(err);
    if (errBox) {
      errBox.textContent = err.message || 'Network error loading requests.';
      errBox.classList.remove('hidden');
    }
  }
}

function renderFilteredAdminRequests() {
  const f = state.adminFilter;
  const q = ($('#admin-queue-search')?.value || '').trim().toLowerCase();
  const filtered = state.adminRequests.filter((r) => {
    if (f === 'pending' && r.status !== 'pending') return false;
    if (f === 'borrow' && r.type !== 'borrow') return false;
    if (f === 'troubleshoot' && r.type !== 'troubleshoot') return false;
    if (f === 'active' && !['approved', 'ready_pickup', 'borrowed', 'in_progress'].includes(r.status)) return false;
    if (f === 'completed' && !['returned', 'resolved', 'declined', 'cancelled'].includes(r.status)) return false;
    if (q) {
      const hay = `${r.ticketCode} ${r.fullName} ${r.section} ${r.room} ${r.teacherInCharge || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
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
          <button type="button" class="qty-btn" data-inv-delta="-1" aria-label="Decrease total for ${escapeHtml(item.name)}" ${item.totalQty <= 0 ? 'disabled' : ''}>-</button>
          <input type="number" class="inv-qty-input" min="0" max="999" value="${item.totalQty}" aria-label="Daily total for ${escapeHtml(item.name)}" />
          <button type="button" class="qty-btn" data-inv-delta="1" aria-label="Increase total for ${escapeHtml(item.name)}">+</button>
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
  const submitBtn = e.target.querySelector('button[type="submit"]');
  errBox.classList.add('hidden');
  const name = $('#new-item-name').value.trim();
  const category = $('#new-item-category').value;
  const totalQty = Number($('#new-item-qty').value);

  if (submitBtn) submitBtn.disabled = true;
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
  } finally {
    if (submitBtn) submitBtn.disabled = false;
  }
}

async function removeInventoryItem(id, btn) {
  if (btn && !btn.dataset.confirming) {
    btn.dataset.confirming = '1';
    const orig = btn.textContent;
    btn.textContent = 'Confirm?';
    setTimeout(() => {
      if (btn.isConnected && btn.dataset.confirming) {
        delete btn.dataset.confirming;
        btn.textContent = orig;
      }
    }, 3000);
    return;
  }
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
  adminInitialLoaded = false;
  alertedBorrowIds.clear();
  sessionStorage.removeItem('aths_av_pin');
  $('#admin-dashboard').classList.add('hidden');
  $('#admin-login-card').classList.remove('hidden');
  $('#admin-pin-input').value = '';
}

let pendingAdminAction = null;

function openAdminActionModal(id, status) {
  const req = state.adminRequests.find((r) => r.id === id);
  pendingAdminAction = { id, status };
  $('#admin-modal-title').textContent = `${req ? req.ticketCode + ' — ' : ''}${formatStatus(status)}`;
  $('#admin-tech-name').value = req?.assignedTech || 'ATecHS AV Tech';
  $('#admin-tech-notes').value = req?.techNotes || '';
  $('#admin-action-modal').classList.remove('hidden');
  $('#admin-tech-name').focus();
}

function closeAdminActionModal() {
  pendingAdminAction = null;
  $('#admin-action-modal').classList.add('hidden');
}

async function submitRequestStatus(id, status, assignedTech, techNotes) {
  const errBox = $('#admin-requests-error');
  if (errBox) errBox.classList.add('hidden');
  try {
    const res = await fetch(`/api/requests/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-pin': state.adminPin
      },
      body: JSON.stringify({ status, assignedTech, techNotes })
    });
    if (res.status === 401) {
      logoutAdmin();
      return;
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Could not update request status.');
    loadAdminData();
    loadInventory();
  } catch (err) {
    if (errBox) {
      errBox.textContent = err.message || 'Network error updating request.';
      errBox.classList.remove('hidden');
    }
  }
}

function updateRequestStatus(id, status) {
  if (status === 'ready_pickup' || status === 'borrowed' || status === 'in_progress') {
    openAdminActionModal(id, status);
    return;
  }
  submitRequestStatus(id, status);
}

async function deleteRequest(id, btn) {
  if (btn && !btn.dataset.confirming) {
    btn.dataset.confirming = '1';
    const orig = btn.textContent;
    btn.textContent = 'Confirm Delete?';
    setTimeout(() => {
      if (btn.isConnected && btn.dataset.confirming) {
        delete btn.dataset.confirming;
        btn.textContent = orig;
      }
    }, 3000);
    return;
  }
  const errBox = $('#admin-requests-error');
  if (errBox) errBox.classList.add('hidden');
  try {
    const res = await fetch(`/api/requests/${id}`, {
      method: 'DELETE',
      headers: { 'x-admin-pin': state.adminPin }
    });
    if (res.status === 401) {
      logoutAdmin();
      return;
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Could not delete request.');
    loadAdminData();
    loadInventory();
  } catch (err) {
    if (errBox) {
      errBox.textContent = err.message || 'Network error deleting request.';
      errBox.classList.remove('hidden');
    }
  }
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
      $$('.urgency-pill').forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-pressed', String(active));
      });
    });
  });

  // Issue chips
  $('#issue-chips').addEventListener('click', (e) => {
    const btn = e.target.closest('.chip-btn');
    if (!btn) return;
    state.selectedIssue = btn.dataset.issue;
    $$('#issue-chips .chip-btn').forEach((b) => {
      const active = b === btn;
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', String(active));
    });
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

  $('#av-request-form').addEventListener('input', (e) => {
    if (e.target.classList?.contains('input-invalid')) {
      e.target.classList.remove('input-invalid');
      e.target.removeAttribute('aria-invalid');
    }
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
  $('#track-results').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-cancel-request]');
    if (!btn) return;
    const card = btn.closest('.request-card');
    if (card) cancelOwnRequest(card.dataset.reqId, btn.dataset.cancelToken, btn.dataset.ticket, btn);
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
    unlockAlertAudio();
    verifyAdminPin($('#admin-pin-input').value.trim());
  });
  document.addEventListener('pointerdown', () => {
    if (state.adminPin) unlockAlertAudio();
  }, { passive: true });
  $('#admin-sound-btn')?.addEventListener('click', () => {
    unlockAlertAudio();
    playBorrowAlertSound();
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
      $$('.filter-pill').forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      renderFilteredAdminRequests();
    });
  });

  $('#admin-queue-search')?.addEventListener('input', renderFilteredAdminRequests);

  $('#admin-modal-close')?.addEventListener('click', closeAdminActionModal);
  $('#admin-modal-cancel')?.addEventListener('click', closeAdminActionModal);
  $('#admin-action-modal')?.addEventListener('click', (e) => {
    if (e.target.id === 'admin-action-modal') closeAdminActionModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !$('#admin-action-modal')?.classList.contains('hidden')) {
      closeAdminActionModal();
    }
  });
  $('#admin-action-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!pendingAdminAction) return;
    const { id, status } = pendingAdminAction;
    const assignedTech = $('#admin-tech-name').value.trim();
    const techNotes = $('#admin-tech-notes').value.trim();
    closeAdminActionModal();
    await submitRequestStatus(id, status, assignedTech, techNotes);
  });

  $('#admin-requests-list').addEventListener('click', (e) => {
    const card = e.target.closest('.request-card');
    if (!card) return;
    const id = card.dataset.reqId;
    const statusBtn = e.target.closest('[data-status]');
    const delBtn = e.target.closest('[data-delete]');
    if (statusBtn) updateRequestStatus(id, statusBtn.dataset.status);
    if (delBtn) deleteRequest(id, delBtn);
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
      removeInventoryItem(id, removeBtn);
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
    loadAdminData();
  }

  // Initial load & live sync
  loadInventory();
  renderSavedTicketsBar();
  initLiveSync();
});

function initLiveSync() {
  if (typeof EventSource !== 'undefined') {
    const es = new EventSource('/api/events');
    es.addEventListener('requests_updated', (e) => {
      try {
        const payload = JSON.parse(e.data || '{}');
        if (
          state.adminPin &&
          payload.action === 'created' &&
          payload.requestType === 'borrow' &&
          payload.ticketCode &&
          !alertedBorrowCodes.has(payload.ticketCode)
        ) {
          alertedBorrowCodes.add(payload.ticketCode);
          playBorrowAlertSound();
        }
      } catch {
        // Ignore malformed SSE payload
      }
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
