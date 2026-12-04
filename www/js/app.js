// ==========================================
// 1. STATE & CONSTANTS
// ==========================================
const STORAGE_KEY = 'nsal_ysalouni_items_v1';
let currentTab = 'nsal'; // 'nsal' | 'ysalouni'
let currentFilter = 'all'; // 'all' | 'green' | 'orange' | 'red' | 'settled'
let items = [];

// ==========================================
// 2. DATE HELPERS & STATUS LOGIC
// ==========================================
function getTodayISO(offsetDays = 0) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + offsetDays);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getDaysDiff(targetDateStr) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const [y, m, d] = targetDateStr.split('-').map(Number);
  const target = new Date(y, m - 1, d);
  target.setHours(0, 0, 0, 0);
  const diffTime = target.getTime() - today.getTime();
  return Math.round(diffTime / (1000 * 60 * 60 * 24));
}

function formatArabicDate(dateStr) {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('ar-DZ', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
}

/**
 * Determines color status based on days remaining:
 * > 3 days: 'green'
 * 1 to 3 days: 'orange'
 * <= 0 days (today or overdue): 'red'
 */
function getItemStatus(item) {
  if (item.settled) {
    return {
      code: 'settled',
      label: 'تمت التسوية',
      daysText: 'خالص ✅',
      daysDiff: 999
    };
  }
  const diff = getDaysDiff(item.returnDate);
  if (diff > 3) {
    return {
      code: 'green',
      label: 'في الأمان',
      daysText: `باقي ${diff} أيام`,
      daysDiff: diff
    };
  } else if (diff >= 1) {
    return {
      code: 'orange',
      label: 'قرّب الأجل',
      daysText: diff === 1 ? 'غدوة آخر أجل!' : `باقي ${diff} أيام`,
      daysDiff: diff
    };
  } else {
    return {
      code: 'red',
      label: diff === 0 ? 'اليوم آخر أجل!' : 'متأخر!',
      daysText: diff === 0 ? 'اليوم آخر أجل!' : `متأخر بـ ${Math.abs(diff)} ${Math.abs(diff) === 1 ? 'يوم' : 'أيام'}!`,
      daysDiff: diff
    };
  }
}

// ==========================================
// 3. INITIALIZATION & DEMO DATA
// ==========================================
function loadItems() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      items = JSON.parse(raw);
    } else {
      // Seed initial demo data so user immediately sees green, orange, red boxes
      items = [
        {
          id: 'demo-1',
          type: 'nsal',
          name: 'كريم (صاحب القهوة)',
          thing: '4000 دج',
          quantity: '',
          startDate: getTodayISO(-10),
          returnDate: getTodayISO(-2), // Red (overdue)
          reminderDate: getTodayISO(0),
          settled: false,
          isDemo: true
        },
        {
          id: 'demo-2',
          type: 'nsal',
          name: 'أمين ولد الجيران',
          thing: 'شارجور آيفون أصلي',
          quantity: '1',
          startDate: getTodayISO(-3),
          returnDate: getTodayISO(2), // Orange (2 days left)
          reminderDate: getTodayISO(1),
          settled: false,
          isDemo: true
        },
        {
          id: 'demo-3',
          type: 'nsal',
          name: 'سفيان',
          thing: '10,000 دج',
          quantity: '',
          startDate: getTodayISO(-1),
          returnDate: getTodayISO(9), // Green (9 days left)
          reminderDate: '',
          settled: false,
          isDemo: true
        },
        {
          id: 'demo-4',
          type: 'ysalouni',
          name: 'خويا الكبير مراد',
          thing: 'مفتاح البولون (Clé 13)',
          quantity: '2',
          startDate: getTodayISO(-5),
          returnDate: getTodayISO(0), // Red (due today)
          reminderDate: getTodayISO(0),
          settled: false,
          isDemo: true
        },
        {
          id: 'demo-5',
          type: 'ysalouni',
          name: 'ياسين',
          thing: '2500 دج (تاع العشاء)',
          quantity: '',
          startDate: getTodayISO(-2),
          returnDate: getTodayISO(6), // Green
          reminderDate: '',
          settled: false,
          isDemo: true
        }
      ];
      saveItems();
    }
  } catch (e) {
    console.error('Error loading items:', e);
    items = [];
  }
}

function saveItems() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    if (typeof syncScheduledAlarms === 'function') {
      syncScheduledAlarms(items);
    }
  } catch (e) {
    console.error('Error saving items:', e);
  }
}

function clearDemoData() {
  items = items.filter(item => !item.isDemo);
  saveItems();
  renderApp();
  showToast('تم مسح البيانات التجريبية بنجاح 🧹');
  updateAvatarQuote();
}

// ==========================================
// 4. JSON EXPORT / IMPORT BACKUP
// ==========================================
function openBackupModal() {
  const countEl = document.getElementById('backup-items-count');
  if (countEl) {
    countEl.textContent = items.length;
  }
  const modal = document.getElementById('backup-modal');
  if (modal) {
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  }
}

function closeBackupModal() {
  const modal = document.getElementById('backup-modal');
  if (modal) {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }
}

function exportBackupJSON() {
  try {
    const payload = {
      app: 'Nsal-Ysalouni',
      version: 1,
      exportedAt: new Date().toISOString(),
      items
    };
    const jsonStr = JSON.stringify(payload, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = `nsal-ysalouni-backup-${getTodayISO(0)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    showToast('تم تصدير النسخة الاحتياطية بنجاح 💾');
  } catch (e) {
    console.error('Export failed:', e);
    showToast('تعذّر تصدير النسخة الاحتياطية ⚠️');
  }
}

function triggerImportPicker() {
  const input = document.getElementById('backup-import-input');
  if (input) {
    input.value = '';
    input.click();
  }
}

function normalizeImportedItem(raw, index) {
  if (!raw || typeof raw !== 'object') return null;
  const name = String(raw.name || '').trim();
  const thing = String(raw.thing || '').trim();
  const startDate = String(raw.startDate || getTodayISO(0)).trim();
  const returnDate = String(raw.returnDate || getTodayISO(5)).trim();
  if (!name || !thing) return null;

  return {
    id: raw.id ? String(raw.id) : `imported-${Date.now()}-${index}`,
    type: raw.type === 'ysalouni' ? 'ysalouni' : 'nsal',
    name,
    thing,
    quantity: raw.quantity ? String(raw.quantity) : '',
    startDate,
    returnDate,
    reminderDate: raw.reminderDate ? String(raw.reminderDate) : '',
    settled: Boolean(raw.settled),
    isDemo: Boolean(raw.isDemo)
  };
}

function handleImportBackupFile(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;

  const mergeCheckbox = document.getElementById('backup-merge-mode');
  const shouldMerge = mergeCheckbox ? mergeCheckbox.checked : true;

  const reader = new FileReader();
  reader.onload = function (e) {
    try {
      const parsed = JSON.parse(e.target.result);
      const rawList = Array.isArray(parsed) ? parsed : parsed && Array.isArray(parsed.items) ? parsed.items : null;

      if (!rawList) {
        showToast('ملف JSON غير صالح! تأكد من اختيار نسخة احتياطية صحيحة ⚠️');
        return;
      }

      const validItems = rawList
        .map((entry, idx) => normalizeImportedItem(entry, idx))
        .filter(Boolean);

      if (shouldMerge) {
        const existingIds = new Set(items.map(i => i.id));
        let addedCount = 0;
        validItems.forEach(item => {
          if (!existingIds.has(item.id)) {
            items.push(item);
            existingIds.add(item.id);
            addedCount++;
          }
        });
        showToast(`تم دمج ${addedCount} سجل جديد بنجاح ✅`);
      } else {
        items = validItems;
        showToast(`تم استرجاع ${validItems.length} سجل بنجاح ✅`);
      }

      saveItems();
      renderApp();
      updateAvatarQuote();
      closeBackupModal();
    } catch (err) {
      console.error('Import error:', err);
      showToast('تعذّر قراءة الملف! تأكد أنه بصيغة JSON سليمة ⚠️');
    }
  };
  reader.readAsText(file, 'utf-8');
}

// ==========================================
// 5. TABS, FILTERS & RENDERING
// ==========================================
function switchTab(tab) {
  currentTab = tab;
  currentFilter = 'all';

  const tabNsal = document.getElementById('tab-nsal');
  const tabYsalouni = document.getElementById('tab-ysalouni');
  const secTitle = document.getElementById('section-title');
  const secSub = document.getElementById('section-subtitle');
  const addLabel = document.getElementById('add-btn-label');

  if (tab === 'nsal') {
    tabNsal.className = 'flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-2.5 py-3 px-4 rounded-xl font-extrabold text-base sm:text-lg transition-all duration-200 bg-indigo-600 text-white shadow-md';
    tabYsalouni.className = 'flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-2.5 py-3 px-4 rounded-xl font-extrabold text-base sm:text-lg transition-all duration-200 text-slate-600 hover:bg-slate-100';

    secTitle.textContent = 'حوايج ودراهم تسالهم للناس (نسال)';
    secSub.textContent = 'سجّل واش مدّيت للناس ووقتاش لازم يرجّعوهولك باش ما يروحش في الريح.';
    addLabel.textContent = 'إضافة "نسال" جديد';
  } else {
    tabYsalouni.className = 'flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-2.5 py-3 px-4 rounded-xl font-extrabold text-base sm:text-lg transition-all duration-200 bg-purple-600 text-white shadow-md';
    tabNsal.className = 'flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-2.5 py-3 px-4 rounded-xl font-extrabold text-base sm:text-lg transition-all duration-200 text-slate-600 hover:bg-slate-100';

    secTitle.textContent = 'حوايج ودراهم يسالوهم لك الناس (يسالوني)';
    secSub.textContent = 'سجّل أمانات الناس اللي عندك ووقتاش لازم ترجّعهم باش تبقى ديما وجهك أبيض.';
    addLabel.textContent = 'إضافة "يسالوني" جديد';
  }

  renderApp();
  updateAvatarQuote();
}

function setFilter(filter) {
  currentFilter = filter;
  renderApp();
}

function escapeHTML(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderApp() {
  // Update top tab counters (active items only)
  const activeNsalCount = items.filter(i => i.type === 'nsal' && !i.settled).length;
  const activeYsalouniCount = items.filter(i => i.type === 'ysalouni' && !i.settled).length;
  document.getElementById('count-nsal').textContent = activeNsalCount;
  document.getElementById('count-ysalouni').textContent = activeYsalouniCount;

  // Check demo button visibility
  const hasDemo = items.some(i => i.isDemo);
  const demoBtn = document.getElementById('btn-clear-demo');
  if (hasDemo) demoBtn.classList.remove('hidden');
  else demoBtn.classList.add('hidden');

  // Filter items for current tab
  const tabItems = items.filter(i => i.type === currentTab);

  // Compute status counts for current tab
  let greenCount = 0, orangeCount = 0, redCount = 0, settledCount = 0;
  tabItems.forEach(item => {
    const st = getItemStatus(item).code;
    if (st === 'green') greenCount++;
    else if (st === 'orange') orangeCount++;
    else if (st === 'red') redCount++;
    else if (st === 'settled') settledCount++;
  });

  document.getElementById('stat-all').textContent = tabItems.filter(i => !i.settled).length;
  document.getElementById('stat-green').textContent = greenCount;
  document.getElementById('stat-orange').textContent = orangeCount;
  document.getElementById('stat-red').textContent = redCount;
  document.getElementById('stat-settled').textContent = settledCount;

  // Update active filter pill styling
  document.querySelectorAll('.filter-pill').forEach(btn => {
    const f = btn.getAttribute('data-filter');
    if (f === currentFilter) {
      btn.classList.add('ring-2', 'ring-offset-1', 'ring-slate-900');
    } else {
      btn.classList.remove('ring-2', 'ring-offset-1', 'ring-slate-900');
    }
  });

  // Apply selected filter
  let filtered = tabItems.filter(item => {
    const st = getItemStatus(item).code;
    if (currentFilter === 'all') return !item.settled;
    return st === currentFilter;
  });

  // Sort by urgency (most urgent / overdue first)
  filtered.sort((a, b) => getItemStatus(a).daysDiff - getItemStatus(b).daysDiff);

  const grid = document.getElementById('items-grid');
  const emptyState = document.getElementById('empty-state');

  if (filtered.length === 0) {
    grid.innerHTML = '';
    emptyState.classList.remove('hidden');
  } else {
    emptyState.classList.add('hidden');
    grid.innerHTML = filtered.map(item => buildCardHTML(item)).join('');
  }

  // Refresh alarm badge
  triggerAlarmCheck(false);
}

function buildCardHTML(item) {
  const status = getItemStatus(item);
  const startLabel = item.type === 'nsal' ? 'تاريخ الإعطاء' : 'تاريخ الاستلام';

  // Color theme based on status (Green, Orange, Red, or Settled)
  let cardStyle = '';
  let badgeStyle = '';
  let headerAccent = '';

  if (status.code === 'green') {
    cardStyle = 'bg-emerald-50/90 border-emerald-400 shadow-sm hover:shadow-md';
    badgeStyle = 'bg-emerald-600 text-white';
    headerAccent = 'text-emerald-950';
  } else if (status.code === 'orange') {
    cardStyle = 'bg-amber-50/95 border-amber-400 shadow-sm hover:shadow-md';
    badgeStyle = 'bg-amber-500 text-white';
    headerAccent = 'text-amber-950';
  } else if (status.code === 'red') {
    cardStyle = 'bg-red-50/95 border-red-500 shadow-md animate-pulse-soft';
    badgeStyle = 'bg-red-600 text-white';
    headerAccent = 'text-red-950';
  } else {
    cardStyle = 'bg-slate-100 border-slate-300 opacity-80';
    badgeStyle = 'bg-slate-600 text-white';
    headerAccent = 'text-slate-700 line-through';
  }

  return `
    <article class="rounded-3xl border-2 ${cardStyle} p-4 sm:p-5 flex flex-col justify-between gap-4 transition-all">
      <!-- Top Row: Person Name & Countdown Badge -->
      <div class="space-y-2.5">
        <div class="flex items-start justify-between gap-2">
          <div>
            <span class="text-[11px] font-bold uppercase tracking-wide text-slate-500 block">
              ${item.type === 'nsal' ? 'المدين (تسالو):' : 'الدائن (يسالك):'}
            </span>
            <h3 class="text-lg font-black ${headerAccent} leading-snug">
              ${escapeHTML(item.name)}
            </h3>
          </div>

          <span class="shrink-0 px-3 py-1 rounded-full text-xs font-extrabold ${badgeStyle} shadow-sm">
            ${status.daysText}
          </span>
        </div>

        <!-- Thing & Quantity Box -->
        <div class="bg-white/80 rounded-2xl p-3 border border-black/5 flex items-center justify-between gap-2">
          <div>
            <span class="text-[11px] text-slate-500 block font-bold">الشيء / المبلغ:</span>
            <p class="text-base font-extrabold text-slate-900">${escapeHTML(item.thing)}</p>
          </div>
          ${item.quantity ? `
            <div class="bg-slate-100 px-3 py-1.5 rounded-xl text-center border border-slate-200">
              <span class="text-[10px] text-slate-500 block font-bold">الكمية</span>
              <span class="text-sm font-extrabold text-slate-800">${escapeHTML(item.quantity)}</span>
            </div>
          ` : ''}
        </div>

        <!-- Dates Grid -->
        <div class="grid grid-cols-2 gap-2 text-xs">
          <div class="bg-white/60 rounded-xl p-2.5 border border-black/5">
            <span class="text-slate-500 block font-semibold">${startLabel}:</span>
            <span class="font-extrabold text-slate-800">${formatArabicDate(item.startDate)}</span>
          </div>
          <div class="bg-white/60 rounded-xl p-2.5 border border-black/5">
            <span class="text-slate-500 block font-semibold">تاريخ الإرجاع:</span>
            <span class="font-extrabold text-slate-900">${formatArabicDate(item.returnDate)}</span>
          </div>
        </div>

        ${item.reminderDate ? `
          <div class="flex items-center gap-1.5 text-xs font-bold text-slate-700 bg-white/60 px-3 py-1.5 rounded-xl border border-black/5">
            <span>⏰</span>
            <span>منبّه التذكير: <strong>${formatArabicDate(item.reminderDate)}</strong></span>
          </div>
        ` : ''}
      </div>

      <!-- Card Footer Actions -->
      <div class="pt-2 border-t border-black/10 flex flex-wrap items-center justify-between gap-2">
        <!-- Settle / Unsettle Toggle -->
        <button onclick="toggleSettled('${item.id}')" class="flex-1 min-w-[120px] flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl font-extrabold text-xs sm:text-sm transition active:scale-95 ${
          item.settled
            ? 'bg-slate-700 hover:bg-slate-800 text-white'
            : 'bg-slate-900 hover:bg-slate-800 text-white shadow-sm'
        }">
          <span>${item.settled ? '↩️ إرجاع للقائمة' : '✅ تم الإرجاع / خلاص'}</span>
        </button>

        <!-- Reminder Share / Copy Button -->
        ${!item.settled ? `
          <button onclick="sendReminderMessage('${item.id}')" class="py-2 px-3 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-bold text-xs flex items-center gap-1 transition active:scale-95" title="نسخ رسالة تذكير ظريفة">
            <span>💬 تذكير</span>
          </button>
        ` : ''}

        <!-- Edit & Delete -->
        <div class="flex items-center gap-1">
          <button onclick="openItemModal('${item.id}')" class="p-2 rounded-xl bg-white/80 hover:bg-white text-slate-700 border border-slate-300 transition" title="تعديل">
            ✏️
          </button>
          <button onclick="deleteItem('${item.id}')" class="p-2 rounded-xl bg-white/80 hover:bg-red-100 text-red-600 border border-slate-300 transition" title="حذف">
            🗑️
          </button>
        </div>
      </div>
    </article>
  `;
}

// ==========================================
// 6. CRUD OPERATIONS & REMINDER GENERATOR
// ==========================================
function openItemModal(editId = null) {
  const modal = document.getElementById('item-modal');
  const form = document.getElementById('item-form');
  const headerBg = document.getElementById('modal-header-bg');
  const titleEl = document.getElementById('modal-title');
  const startLabel = document.getElementById('label-start-date');

  form.reset();
  document.getElementById('edit-item-id').value = editId || '';

  if (currentTab === 'nsal') {
    headerBg.className = 'bg-indigo-600 text-white px-6 py-4 flex items-center justify-between';
    titleEl.textContent = editId ? 'تعديل سجل "نسال"' : 'إضافة في قسم "نسال"';
    startLabel.innerHTML = 'تاريخ الإعطاء <span class="text-red-500">*</span>';
  } else {
    headerBg.className = 'bg-purple-600 text-white px-6 py-4 flex items-center justify-between';
    titleEl.textContent = editId ? 'تعديل سجل "يسالوني"' : 'إضافة في قسم "يسالوني"';
    startLabel.innerHTML = 'تاريخ الاستلام <span class="text-red-500">*</span>';
  }

  if (editId) {
    const existing = items.find(i => i.id === editId);
    if (existing) {
      document.getElementById('field-name').value = existing.name;
      document.getElementById('field-thing').value = existing.thing;
      document.getElementById('field-quantity').value = existing.quantity || '';
      document.getElementById('field-start-date').value = existing.startDate;
      document.getElementById('field-return-date').value = existing.returnDate;
      document.getElementById('field-reminder-date').value = existing.reminderDate || '';
    }
  } else {
    document.getElementById('field-start-date').value = getTodayISO(0);
    document.getElementById('field-return-date').value = getTodayISO(5);
  }

  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

function closeItemModal() {
  const modal = document.getElementById('item-modal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

function handleFormSubmit(e) {
  e.preventDefault();
  const editId = document.getElementById('edit-item-id').value;
  const name = document.getElementById('field-name').value.trim();
  const thing = document.getElementById('field-thing').value.trim();
  const quantity = document.getElementById('field-quantity').value.trim();
  const startDate = document.getElementById('field-start-date').value;
  const returnDate = document.getElementById('field-return-date').value;
  const reminderDate = document.getElementById('field-reminder-date').value;

  if (!name || !thing || !startDate || !returnDate) return;

  if (editId) {
    const idx = items.findIndex(i => i.id === editId);
    if (idx !== -1) {
      items[idx] = {
        ...items[idx],
        name,
        thing,
        quantity,
        startDate,
        returnDate,
        reminderDate,
        isDemo: false
      };
    }
    showToast('تم تعديل السجل بنجاح ✏️');
  } else {
    const newItem = {
      id: 'item-' + Date.now(),
      type: currentTab,
      name,
      thing,
      quantity,
      startDate,
      returnDate,
      reminderDate,
      settled: false,
      isDemo: false
    };
    items.unshift(newItem);
    showToast('تمت الإضافة بنجاح 💾');
    updateAvatarQuote(currentTab === 'nsal' ? 'on_add_nsal' : 'on_add_ysalouni');
  }

  saveItems();
  closeItemModal();
  renderApp();
}

function toggleSettled(id) {
  const idx = items.findIndex(i => i.id === id);
  if (idx === -1) return;
  items[idx].settled = !items[idx].settled;
  saveItems();
  renderApp();

  if (items[idx].settled) {
    playAlarmSound();
    showToast('مبروك! تم تسجيل التسوية بنجاح 🎉');
    updateAvatarQuote('on_settled');
  } else {
    showToast('تم إرجاع السجل إلى القائمة النشطة ↩️');
    updateAvatarQuote();
  }
}

function deleteItem(id) {
  items = items.filter(i => i.id !== id);
  saveItems();
  renderApp();
  showToast('تم حذف السجل 🗑️');
  updateAvatarQuote();
}

function sendReminderMessage(id) {
  const item = items.find(i => i.id === id);
  if (!item) return;

  const qtyText = item.quantity ? ` (الكمية: ${item.quantity})` : '';
  let msg = '';

  if (item.type === 'nsal') {
    msg = `السلام عليكم خويا ${item.name}، واش راك؟ حبيت برك نفكّرك بخصوص "${item.thing}"${qtyText} اللي تفاهمنا نرجّعوه بتاريخ ${formatArabicDate(item.returnDate)}. ربي يحفظك! 🤝`;
  } else {
    msg = `السلام عليكم ${item.name}، حبيت نأكّدلك بلي مانسيتش أمانتك "${item.thing}"${qtyText}، راني موجدها باش نرجّعهالك نهار ${formatArabicDate(item.returnDate)}. بارك الله فيك! 🙏`;
  }

  // Copy to clipboard using execCommand fallback for maximum compatibility
  const textarea = document.createElement('textarea');
  textarea.value = msg;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  try {
    document.execCommand('copy');
    showToast('تم نسخ رسالة التذكير! لصقها في واتساب أو ماسنجر 📋');
  } catch (err) {
    showToast('تعذّر النسخ التلقائي ⚠️');
  }
  document.body.removeChild(textarea);
}

// ==========================================
// 7. TOAST FEEDBACK
// ==========================================
let toastTimeout = null;
function showToast(message) {
  const toast = document.getElementById('toast');
  const msgEl = document.getElementById('toast-msg');
  if (!toast || !msgEl) return;

  msgEl.textContent = message;
  toast.classList.remove('hidden');
  toast.classList.add('flex');

  if (toastTimeout) clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    toast.classList.add('hidden');
    toast.classList.remove('flex');
  }, 3200);
}

// ==========================================
// 8. BOOTSTRAP ON LOAD
// ==========================================
window.addEventListener('DOMContentLoaded', () => {
  loadItems();
  if (typeof initLocalNotifications === 'function') {
    initLocalNotifications(items);
  }
  updateNotifButtonState();
  renderApp();
  updateAvatarQuote();
});
