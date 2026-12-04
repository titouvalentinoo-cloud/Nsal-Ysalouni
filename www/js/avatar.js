// ==========================================
// SARCASTIC AVATAR ENGINE ("عمّي الحاج")
// ==========================================

const QUOTES = {
  nsal_red: [
    "دراهمك راهم يربّيو في الريش عند الناس، وأنت قاعد تتفرج! نوض طالب بحقك!",
    "هذاك السيد نساك ونسا دراهمك، روح فكّرو قبل ما يبدل النيميرو!",
    "راك داير روحك جمعية خيرية؟ التاريخ فات والسيد راهو يحوّس بدراهمك!",
    "لوكان تسالهم الكبدة راهم هضموها! ابعثلو تذكير درك ولا أنساهم."
  ],
  ysalouni_red: [
    "ياخي حالة! الناس تسالك وأنت عايش حياتك نورمال؟ رجّع أمانات الناس!",
    "تليفونك يصوني؟ هاذاك مول الشي جاي يطالب بحقو، وجّد روحك!",
    "الناس راهم يدعيو عليك في كل صلاة، رجّع الأمانة قبل ما تندم!",
    "راك متأخر في الإرجاع! زعما راك ناسي ولا راك تدير في روحك ما شفتش؟"
  ],
  nsal_orange: [
    "قرب الأجل! وجّد رسالة تذكير ظريفة قبل ما يدير روحو ناسي.",
    "بقاو أيام قليلة برك، فكّرو بالتي هي أحسن قبل ما يجي نهار الصح.",
    "العداد راهو يجري... نشوفو إذا صاحبك قدّ الكلمة ولا غير هدرة."
  ],
  ysalouni_orange: [
    "أحممم... قرب موعد الإرجاع! وجّد روحك باش ما تتحشمش قدام الناس.",
    "ما بقالكش بزاف باش ترجّع الأمانة، ما تخلّيش الناس تهدر في ظهرك!",
    "تنبيه خفيف: جيبك راهو مهدد بالانقراض خلال أيام قليلة."
  ],
  all_green: [
    "ما شاء الله، أمورك مريغلة في الأخضر... بصح ما تفرحش بزاف، الأيام تجري!",
    "الوضع تحت السيطرة حالياً، نشوفو شكون يغدر في اللحظة الأخيرة.",
    "كلش أخضر ويفتح النفس، الله يدومها نعمة وما يتبدلوش الوجوه."
  ],
  empty: [
    "جيبك صافي وقلبك هاني! لا تسال لا يسالوك... بصح بيناتنا، راك مفلس؟",
    "القائمة فارغة! يا إما راك حريص بزاف، يا إما حتى واحد ما يثيق فيك!"
  ],
  on_add_nsal: [
    "زيد فرّق زيد! راك داير روحك بنك التنمية المحلية!",
    "سجّلناها... بصح بيناتنا، عندك أمل يرجّعهملك في الوقت؟"
  ],
  on_add_ysalouni: [
    "تسلّف برك، ومن بعد كي يلحق وقت الخلاص ابدا تبكي!",
    "مبروك عليك الدَين الجديد! نتمنى تكون قدّ كلمتك برك."
  ],
  on_settled: [
    "أخيراً! الحمد لله كي تهنّينا من هاذ الحكاية، عقبال الباقي!",
    "يا سلام! هكذا نبغيك، كل واحد ياخذ حقو."
  ]
};

function renderAvatarSVG(mood = 'neutral') {
  const container = document.getElementById('avatar-container');
  if (!container) return;

  let eyebrows = '';
  let mouth = '';
  let eyes = '';

  if (mood === 'angry') {
    eyebrows = `
      <path d="M26 34 L42 40" stroke="#1e293b" stroke-width="4" stroke-linecap="round"/>
      <path d="M74 34 L58 40" stroke="#1e293b" stroke-width="4" stroke-linecap="round"/>
    `;
    eyes = `
      <circle cx="35" cy="46" r="5" fill="#1e293b"/>
      <circle cx="65" cy="46" r="5" fill="#1e293b"/>
      <circle cx="36" cy="44" r="1.5" fill="#fff"/>
      <circle cx="66" cy="44" r="1.5" fill="#fff"/>
    `;
    mouth = `<path d="M34 72 Q50 58 66 72" stroke="#991b1b" stroke-width="4.5" fill="none" stroke-linecap="round"/>`;
  } else if (mood === 'worried') {
    eyebrows = `
      <path d="M26 38 Q35 32 43 37" stroke="#1e293b" stroke-width="3.5" fill="none" stroke-linecap="round"/>
      <path d="M74 38 Q65 32 57 37" stroke="#1e293b" stroke-width="3.5" fill="none" stroke-linecap="round"/>
    `;
    eyes = `
      <circle cx="35" cy="47" r="5.5" fill="#1e293b"/>
      <circle cx="65" cy="47" r="5.5" fill="#1e293b"/>
      <circle cx="36" cy="45" r="2" fill="#fff"/>
      <circle cx="66" cy="45" r="2" fill="#fff"/>
    `;
    mouth = `<path d="M36 70 Q44 64 50 70 Q56 76 64 68" stroke="#1e293b" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
  } else if (mood === 'happy') {
    eyebrows = `
      <path d="M27 35 Q35 30 43 35" stroke="#1e293b" stroke-width="3.5" fill="none" stroke-linecap="round"/>
      <path d="M57 35 Q65 30 73 35" stroke="#1e293b" stroke-width="3.5" fill="none" stroke-linecap="round"/>
    `;
    eyes = `
      <path d="M29 47 Q35 40 41 47" stroke="#1e293b" stroke-width="4" fill="none" stroke-linecap="round"/>
      <path d="M59 47 Q65 40 71 47" stroke="#1e293b" stroke-width="4" fill="none" stroke-linecap="round"/>
    `;
    mouth = `<path d="M33 63 Q50 80 67 63 Z" fill="#ef4444" stroke="#1e293b" stroke-width="3"/>`;
  } else {
    eyebrows = `
      <path d="M26 37 L42 35" stroke="#1e293b" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M58 31 Q66 27 74 34" stroke="#1e293b" stroke-width="3.5" fill="none" stroke-linecap="round"/>
    `;
    eyes = `
      <circle cx="35" cy="46" r="5" fill="#1e293b"/>
      <circle cx="65" cy="46" r="5" fill="#1e293b"/>
      <circle cx="33" cy="45" r="1.8" fill="#fff"/>
      <circle cx="63" cy="45" r="1.8" fill="#fff"/>
    `;
    mouth = `<path d="M35 67 Q52 73 66 62" stroke="#1e293b" stroke-width="3.8" fill="none" stroke-linecap="round"/>`;
  }

  container.innerHTML = `
    <svg viewBox="0 0 100 100" class="w-full h-full">
      <!-- Traditional Chechia / Tarbouche hat -->
      <path d="M28 24 C28 10, 72 10, 72 24 Z" fill="#dc2626"/>
      <rect x="25" y="21" width="50" height="5" rx="2.5" fill="#991b1b"/>
      <path d="M70 18 Q82 24 80 36" stroke="#1e293b" stroke-width="2.5" fill="none" stroke-linecap="round"/>
      <!-- Glasses -->
      <circle cx="35" cy="46" r="11" stroke="#334155" stroke-width="2.5" fill="rgba(255,255,255,0.2)"/>
      <circle cx="65" cy="46" r="11" stroke="#334155" stroke-width="2.5" fill="rgba(255,255,255,0.2)"/>
      <line x1="46" y1="46" x2="54" y2="46" stroke="#334155" stroke-width="2.5"/>
      <!-- Mustache -->
      <path d="M34 59 Q43 53 50 58 Q57 53 66 59 Q58 62 50 59 Q42 62 34 59 Z" fill="#475569"/>
      ${eyebrows}
      ${eyes}
      ${mouth}
    </svg>
  `;
}

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function updateAvatarQuote(customCategory = null) {
  const quoteEl = document.getElementById('avatar-quote');
  const moodTagEl = document.getElementById('avatar-mood-tag');
  if (!quoteEl || !moodTagEl) return;

  const tabItems = items.filter(i => i.type === currentTab && !i.settled);

  const redCount = tabItems.filter(i => getItemStatus(i).code === 'red').length;
  const orangeCount = tabItems.filter(i => getItemStatus(i).code === 'orange').length;

  let quote = '';
  let mood = 'smug';
  let tagText = 'مراقب الوضع 👀';

  if (customCategory && QUOTES[customCategory]) {
    quote = pickRandom(QUOTES[customCategory]);
    if (customCategory === 'on_settled') {
      mood = 'happy';
      tagText = 'فرحان ليك 🎉';
    } else {
      mood = 'smug';
      tagText = 'يقصف فيك 🎯';
    }
  } else if (tabItems.length === 0) {
    quote = pickRandom(QUOTES.empty);
    mood = 'smug';
    tagText = 'حالة جفاف 🏜️';
  } else if (redCount > 0) {
    quote = currentTab === 'nsal' ? pickRandom(QUOTES.nsal_red) : pickRandom(QUOTES.ysalouni_red);
    mood = 'angry';
    tagText = `حالة طوارئ (${redCount} متأخر) 🚨`;
  } else if (orangeCount > 0) {
    quote = currentTab === 'nsal' ? pickRandom(QUOTES.nsal_orange) : pickRandom(QUOTES.ysalouni_orange);
    mood = 'worried';
    tagText = `على أعصابو (${orangeCount} قريب) ⏳`;
  } else {
    quote = pickRandom(QUOTES.all_green);
    mood = 'happy';
    tagText = 'رايق ومطمئن 😎';
  }

  quoteEl.textContent = quote;
  moodTagEl.textContent = tagText;
  renderAvatarSVG(mood);
}

function roastUser(animate = false) {
  if (animate) {
    const btn = document.getElementById('avatar-container');
    if (btn) {
      btn.classList.remove('animate-wiggle');
      void btn.offsetWidth; // trigger reflow
      btn.classList.add('animate-wiggle');
    }
  }
  updateAvatarQuote();
}
