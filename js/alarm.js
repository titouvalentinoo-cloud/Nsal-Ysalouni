// ==========================================
// ALARM, WEB AUDIO & CAPACITOR NOTIFICATIONS
// ==========================================

const ALARM_CHANNEL_ID = 'nsal_ysalouni_alarms';

/**
 * Safely returns the @capacitor/local-notifications plugin if running inside
 * Capacitor (Android/iOS), or null when running in a standard web browser.
 */
function getCapacitorLocalNotifications() {
  try {
    if (
      window.Capacitor &&
      window.Capacitor.Plugins &&
      window.Capacitor.Plugins.LocalNotifications
    ) {
      return window.Capacitor.Plugins.LocalNotifications;
    }
  } catch (e) {
    console.warn('Capacitor LocalNotifications lookup failed:', e);
  }
  return null;
}

/**
 * Generates a deterministic positive 32-bit integer ID from a string
 * (required by Android NotificationManager).
 */
function hashNotificationId(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash) + str.charCodeAt(i);
    hash |= 0;
  }
  return (Math.abs(hash) % 2000000000) || 1;
}

/**
 * Parses a YYYY-MM-DD date string into a local Date at 09:00:00.
 */
function parseLocalAlarmDate(dateStr, hour = 9, minute = 0) {
  if (!dateStr) return null;
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return null;
  const [y, m, d] = parts;
  return new Date(y, m - 1, d, hour, minute, 0, 0);
}

/**
 * Initializes Capacitor LocalNotifications channel & listeners when available.
 */
async function initLocalNotifications(itemsList = []) {
  const LocalNotifications = getCapacitorLocalNotifications();
  if (!LocalNotifications) return;

  try {
    if (typeof LocalNotifications.createChannel === 'function') {
      await LocalNotifications.createChannel({
        id: ALARM_CHANNEL_ID,
        name: 'منبه نسال و يسالوني',
        description: 'تنبيهات مواعيد إرجاع الديون والأمانات',
        importance: 5,
        visibility: 1,
        sound: 'default',
        vibration: true
      });
    }

    if (typeof LocalNotifications.addListener === 'function') {
      LocalNotifications.addListener('localNotificationActionPerformed', () => {
        if (typeof triggerAlarmCheck === 'function') {
          triggerAlarmCheck(true);
        }
      });
    }

    const perm = await LocalNotifications.checkPermissions();
    if (perm && perm.display === 'granted') {
      await syncScheduledAlarms(itemsList);
    }
  } catch (e) {
    console.warn('Capacitor LocalNotifications init failed:', e);
  }
}

/**
 * Cancels stale scheduled notifications and schedules upcoming ones for all
 * active (unsettled) items so Android triggers them even when the app is closed.
 */
async function syncScheduledAlarms(itemsList = []) {
  const LocalNotifications = getCapacitorLocalNotifications();
  if (!LocalNotifications) return;

  try {
    const perm = await LocalNotifications.checkPermissions();
    if (!perm || perm.display !== 'granted') return;

    // Clear previously scheduled alarms to avoid stale/duplicate notifications
    const pending = await LocalNotifications.getPending();
    if (pending && Array.isArray(pending.notifications) && pending.notifications.length > 0) {
      await LocalNotifications.cancel({
        notifications: pending.notifications.map(n => ({ id: n.id }))
      });
    }

    const now = Date.now();
    const notifications = [];

    itemsList.forEach(item => {
      if (!item || item.settled) return;

      const qtyPart = item.quantity ? ` (الكمية: ${item.quantity})` : '';
      const rolePrefix = item.type === 'nsal' ? 'نسال لـ' : 'يسالني';

      // 1. Custom reminder date
      if (item.reminderDate) {
        const remDate = parseLocalAlarmDate(item.reminderDate, 9, 0);
        if (remDate && remDate.getTime() > now) {
          notifications.push({
            id: hashNotificationId(`${item.id}_rem`),
            title: `⏰ تذكير ${rolePrefix} ${item.name}`,
            body: `${item.thing}${qtyPart} • موعد الإرجاع: ${item.returnDate}`,
            schedule: { at: remDate, allowWhileIdle: true },
            channelId: ALARM_CHANNEL_ID,
            extra: { itemId: item.id, kind: 'reminder' }
          });
        }
      }

      // 2. Return due date (skip if identical to reminderDate to avoid double alert)
      if (item.returnDate && item.returnDate !== item.reminderDate) {
        const retDate = parseLocalAlarmDate(item.returnDate, 9, 0);
        if (retDate && retDate.getTime() > now) {
          notifications.push({
            id: hashNotificationId(`${item.id}_ret`),
            title: `🚨 موعد الإرجاع اليوم: ${rolePrefix} ${item.name}`,
            body: `${item.thing}${qtyPart} • حان وقت التسوية اليوم!`,
            schedule: { at: retDate, allowWhileIdle: true },
            channelId: ALARM_CHANNEL_ID,
            extra: { itemId: item.id, kind: 'return' }
          });
        }
      }
    });

    if (notifications.length > 0) {
      await LocalNotifications.schedule({ notifications });
    }
  } catch (e) {
    console.warn('Error syncing scheduled Capacitor alarms:', e);
  }
}

function playAlarmSound() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();

    const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.12);

      gain.gain.setValueAtTime(0.001, ctx.currentTime + idx * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + idx * 0.12 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.12 + 0.35);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.12);
      osc.stop(ctx.currentTime + idx * 0.12 + 0.38);
    });
  } catch (e) {
    console.warn('Web Audio API blocked or unavailable:', e);
  }
}

async function requestNotificationPermission() {
  const LocalNotifications = getCapacitorLocalNotifications();

  if (LocalNotifications) {
    try {
      let perm = await LocalNotifications.checkPermissions();
      if (perm.display !== 'granted') {
        perm = await LocalNotifications.requestPermissions();
      }
      await updateNotifButtonState();

      if (perm.display === 'granted') {
        await syncScheduledAlarms(typeof items !== 'undefined' ? items : []);
        await LocalNotifications.schedule({
          notifications: [
            {
              id: hashNotificationId('welcome_test_' + Date.now()),
              title: 'نسال و يسالوني',
              body: 'المنبه راهو خدام! راح نفكّرك في وقت الإرجاع حتى والتطبيق مغلق.',
              schedule: { at: new Date(Date.now() + 1000) },
              channelId: ALARM_CHANNEL_ID
            }
          ]
        });
        showToast('تم تفعيل إشعارات الأندرويد بنجاح 🔔');
      } else {
        showToast('تم رفض إذن الإشعارات 🔕');
      }
    } catch (e) {
      console.warn('Capacitor permission request error:', e);
      showToast('تعذّر تفعيل إشعارات النظام ⚠️');
    }
    return;
  }

  // Browser fallback
  if (!('Notification' in window)) {
    showToast('متصفحك لا يدعم الإشعارات الخارجية ⚠️');
    return;
  }
  Notification.requestPermission().then(permission => {
    updateNotifButtonState();
    if (permission === 'granted') {
      showToast('تم تفعيل الإشعارات بنجاح 🔔');
      new Notification('نسال و يسالوني', {
        body: 'المنبه راهو خدام! راح نفكّرك في وقت الإرجاع والتذكير.'
      });
    } else {
      showToast('تم رفض الإشعارات من المتصفح 🔕');
    }
  });
}

async function updateNotifButtonState() {
  const textEl = document.getElementById('notif-status-text');
  if (!textEl) return;

  const LocalNotifications = getCapacitorLocalNotifications();
  if (LocalNotifications) {
    try {
      const perm = await LocalNotifications.checkPermissions();
      if (perm && perm.display === 'granted') {
        textEl.textContent = 'الإشعارات مفعّلة ✓';
      }
    } catch (e) {
      console.warn('Failed checking Capacitor notification permissions:', e);
    }
    return;
  }

  if (!('Notification' in window)) return;
  if (Notification.permission === 'granted') {
    textEl.textContent = 'الإشعارات مفعّلة ✓';
  }
}

function getDueAlarms() {
  const todayStr = getTodayISO(0);
  return items.filter(item => {
    if (item.settled) return false;
    const status = getItemStatus(item);
    const isReminderToday = item.reminderDate === todayStr;
    const isRed = status.code === 'red';
    return isReminderToday || isRed;
  });
}

async function triggerAlarmCheck(manualClick = false) {
  const dueAlarms = getDueAlarms();
  const badge = document.getElementById('alarm-badge');

  if (badge) {
    if (dueAlarms.length > 0) {
      badge.textContent = dueAlarms.length;
      badge.classList.remove('hidden');
    } else {
      badge.classList.add('hidden');
    }
  }

  if (!manualClick) return;

  playAlarmSound();
  const listEl = document.getElementById('alarm-modal-list');

  if (dueAlarms.length === 0) {
    listEl.innerHTML = `
      <div class="text-center py-6 space-y-2">
        <div class="text-4xl">😴</div>
        <p class="font-extrabold text-slate-800">ما كاين حتى منبّه يصوني اليوم!</p>
        <p class="text-xs text-slate-500">كل المواعيد مازالها بعيدة أو تمت تسويتها.</p>
      </div>
    `;
  } else {
    listEl.innerHTML = dueAlarms.map(item => {
      const status = getItemStatus(item);
      const typeLabel = item.type === 'nsal' ? 'نسال لـ' : 'يسالني';
      const isRemToday = item.reminderDate === getTodayISO(0);
      return `
        <div class="p-3.5 rounded-2xl border ${status.code === 'red' ? 'bg-red-50 border-red-200' : 'bg-amber-50 border-amber-200'} space-y-1">
          <div class="flex items-center justify-between">
            <span class="text-xs font-extrabold px-2 py-0.5 rounded-lg ${item.type === 'nsal' ? 'bg-indigo-100 text-indigo-800' : 'bg-purple-100 text-purple-800'}">
              ${typeLabel} ${escapeHTML(item.name)}
            </span>
            <span class="text-xs font-extrabold text-red-700">${status.daysText}</span>
          </div>
          <p class="text-sm font-extrabold text-slate-900">
            ${escapeHTML(item.thing)} ${item.quantity ? `(الكمية: ${escapeHTML(item.quantity)})` : ''}
          </p>
          <p class="text-[11px] text-slate-600">
            تاريخ الإرجاع: <strong>${formatArabicDate(item.returnDate)}</strong>
            ${isRemToday ? ' • <span class="text-amber-700 font-bold">⏰ تذكير مبرمج لليوم</span>' : ''}
          </p>
        </div>
      `;
    }).join('');

    // Fire system notification (Capacitor first, browser fallback second)
    const LocalNotifications = getCapacitorLocalNotifications();
    if (LocalNotifications) {
      try {
        const perm = await LocalNotifications.checkPermissions();
        if (perm && perm.display === 'granted') {
          await LocalNotifications.schedule({
            notifications: [
              {
                id: hashNotificationId('manual_due_' + getTodayISO(0)),
                title: `منبه نسال و يسالوني (${dueAlarms.length})`,
                body: `عندك ${dueAlarms.length} مواعيد تحتاج انتباهك اليوم!`,
                schedule: { at: new Date(Date.now() + 800) },
                channelId: ALARM_CHANNEL_ID
              }
            ]
          });
        }
      } catch (e) {
        console.warn('Capacitor manual notification failed:', e);
      }
    } else if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(`منبه نسال و يسالوني (${dueAlarms.length})`, {
        body: `عندك ${dueAlarms.length} مواعيد تحتاج انتباهك اليوم!`
      });
    }
  }

  const modal = document.getElementById('alarm-modal');
  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

function closeAlarmModal() {
  const modal = document.getElementById('alarm-modal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}
