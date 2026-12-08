import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getFirestore,
  doc,
  setDoc,
  getDoc,
  collection,
  addDoc,
  getDocs,
  query,
  where,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyD-t8LMeRMzzBq2aqbR-Nz_K3HRgJeN5Dw",
  authDomain: "meowquiz-3eaa6.firebaseapp.com",
  projectId: "meowquiz-3eaa6",
  storageBucket: "meowquiz-3eaa6.firebasestorage.app",
  messagingSenderId: "53060188950",
  appId: "1:53060188950:web:a999aca9fc9a415ab2ee37",
  measurementId: "G-W65ER7ZFW3"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const CATS = [
  { id: "classic", name: "الأساسي" },
  { id: "ginger", name: "البرتقالي" },
  { id: "tuxedo", name: "الرسمي" },
  { id: "calico", name: "الملون" }
];

const TARGET_QUESTION_COUNT = 10;

function expandBankTo40(baseList, modeLabel) {
  const result = [];
  const extraPrompts = [
    { suffix: " (تحدي إضافي)", flip: 1 },
    { suffix: " — لو خيروك مرة ثانية", flip: 2 },
    { suffix: " — في أوقات الروقان", flip: 3 }
  ];

  for (let i = 0; i < 40; i++) {
    const src = baseList[i % baseList.length];
    const round = Math.floor(i / baseList.length);
    const extra = round > 0 ? extraPrompts[(round - 1) % extraPrompts.length] : null;
    const text = extra ? `${src.text}${extra.suffix}` : src.text;
    const correctIndex = extra ? (src.correctIndex + extra.flip) % src.options.length : src.correctIndex;

    result.push({
      id: `${modeLabel}_${i + 1}`,
      text,
      options: src.options.map(o => ({ ...o })),
      correctIndex
    });
  }
  return result;
}

const RAW_QUESTIONS_BY_MODE = {
  tree: [
    {
      text: "لو انزنقت في آخر الشهر وما بقى معي إلا 20 ريال، وش أطلب؟",
      options: [
        { label: "شاورما وعصير", mediaKey: "burger" },
        { label: "قهوة سوداء", mediaKey: "coffee" },
        { label: "أطبخ في البيت", mediaKey: "home" },
        { label: "رز ودجاج", mediaKey: "kabsa" }
      ],
      correctIndex: 0
    },
    {
      text: "وش أكثر مشروب مستحيل أرفضه؟",
      options: [
        { label: "قهوة مختصة", mediaKey: "coffee" },
        { label: "شاي بالنعناع", mediaKey: "tea" },
        { label: "مشروب بارد", mediaKey: "burger" },
        { label: "أي شيء دافي", mediaKey: "home" }
      ],
      correctIndex: 0
    },
    {
      text: "لو قررت أسافر فجأة لحالي، وين تتوقع بروح؟",
      options: [
        { label: "أبها والجو البارد", mediaKey: "abha" },
        { label: "أجلس في البيت أريح", mediaKey: "home" },
        { label: "أطلع أتمشى وأتعشى", mediaKey: "burger" },
        { label: "كشتة وبر", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "إذا تضايقت أو عصبت، وش أسوي غالباً؟",
      options: [
        { label: "أنام وأسحب على الكل", mediaKey: "home" },
        { label: "أطلب أكل يروقني", mediaKey: "burger" },
        { label: "أشرب قهوة وأهدأ", mediaKey: "coffee" },
        { label: "أطلع أغير جو", mediaKey: "abha" }
      ],
      correctIndex: 0
    },
    {
      text: "وش أفضل قعدة عندي في الويكند؟",
      options: [
        { label: "البيت والجوال واللعب", mediaKey: "home" },
        { label: "عزيمة وغداء ثقيل", mediaKey: "kabsa" },
        { label: "كوفي وسوالف", mediaKey: "coffee" },
        { label: "طلعة بر وشاي", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "وش أكثر تطبيق أكون فيه أغلب وقتي؟",
      options: [
        { label: "تيك توك", mediaKey: "home" },
        { label: "مقاطع قهوة وسوالف", mediaKey: "coffee" },
        { label: "وصفات وأكل", mediaKey: "burger" },
        { label: "رحلات وسفر", mediaKey: "abha" }
      ],
      correctIndex: 0
    },
    {
      text: "إذا كنت طفشان مرة، وش أول شيء يخطر ببالي؟",
      options: [
        { label: "أنام وأريح راسي", mediaKey: "home" },
        { label: "أطلع أطلب وجبة", mediaKey: "burger" },
        { label: "أسوي كوب شاي", mediaKey: "tea" },
        { label: "أخطط لسفرة", mediaKey: "abha" }
      ],
      correctIndex: 0
    },
    {
      text: "وش الشيء اللي أعتبره خط أحمر وما أسمح فيه؟",
      options: [
        { label: "الأهل والكرامة", mediaKey: "home" },
        { label: "تأخير الغداء", mediaKey: "kabsa" },
        { label: "نقص القهوة", mediaKey: "coffee" },
        { label: "إلغاء الطلعة", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "لو عزمتني على غداء دسم، وش تختار لي؟",
      options: [
        { label: "كبسة وطبخ بيت", mediaKey: "kabsa" },
        { label: "برجر سريع", mediaKey: "burger" },
        { label: "شاي وخفايف", mediaKey: "tea" },
        { label: "قهوة وحلا", mediaKey: "coffee" }
      ],
      correctIndex: 0
    },
    {
      text: "وش أكثر شيء يروّق مزاجي في نص اليوم؟",
      options: [
        { label: "كوب قهوة", mediaKey: "coffee" },
        { label: "أبها والهواء العليل", mediaKey: "abha" },
        { label: "قعدة بيت هادئة", mediaKey: "home" },
        { label: "شاي في البراد", mediaKey: "tea" }
      ],
      correctIndex: 0
    }
  ],

  mask: [
    {
      text: "موقف سريع: أحد قاطعك في كلامك، وش ردة فعلك؟",
      options: [
        { label: "أرفع صوتي وأوضح موقفي", mediaKey: "home" },
        { label: "أسكت وأمشيها", mediaKey: "tea" },
        { label: "أغير الموضوع بهدوء", mediaKey: "coffee" },
        { label: "أطلع من المكان", mediaKey: "abha" }
      ],
      correctIndex: 0
    },
    {
      text: "موقف سريع: صحيت متأخر وعندك مشوار، وش أول خطوة؟",
      options: [
        { label: "أصحى بسرعة وأرتب أموري", mediaKey: "coffee" },
        { label: "أرجع أنام 5 دقايق", mediaKey: "home" },
        { label: "ألغي المشوار", mediaKey: "tea" },
        { label: "أطلب أكل في الطريق", mediaKey: "burger" }
      ],
      correctIndex: 0
    },
    {
      text: "موقف سريع: خويك سأل عن رأيه بصراحة، وش تقول؟",
      options: [
        { label: "أقول الصدق بدون لف ودوران", mediaKey: "coffee" },
        { label: "أجامله عشان ما يزعل", mediaKey: "tea" },
        { label: "أتهرب من الإجابة", mediaKey: "home" },
        { label: "أغير السالفة للأكل", mediaKey: "burger" }
      ],
      correctIndex: 0
    },
    {
      text: "موقف سريع: انقطع النت فجأة وأنت في وسط شغلك؟",
      options: [
        { label: "أجرب هوتسبوت الجوال فوراً", mediaKey: "home" },
        { label: "أستغلها وأنام", mediaKey: "home" },
        { label: "أقوم أسوي قهوة", mediaKey: "coffee" },
        { label: "أطلع أتمشى", mediaKey: "abha" }
      ],
      correctIndex: 0
    },
    {
      text: "موقف سريع: قالوا لك نطلع مول زحمة اليوم، وش تختار؟",
      options: [
        { label: "أقعد في البيت على جهازي", mediaKey: "home" },
        { label: "أروح معهم مضطر", mediaKey: "burger" },
        { label: "أقترح مكان هادي", mediaKey: "abha" },
        { label: "أقول لهم لاحقاً", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "موقف سريع: جاع بطنك فجأة وما في شيء جاهز؟",
      options: [
        { label: "آكل أي شيء متوفر قدامي", mediaKey: "burger" },
        { label: "أطلب توصيل سريع", mediaKey: "kabsa" },
        { label: "أشرب قهوة وأصبر", mediaKey: "coffee" },
        { label: "أنام لين أصحى", mediaKey: "home" }
      ],
      correctIndex: 0
    },
    {
      text: "موقف سريع: أحد لمس خط أحمر بالنسبة لك؟",
      options: [
        { label: "أوقف عند حده فوراً", mediaKey: "home" },
        { label: "أعطيه نظرة عتاب", mediaKey: "coffee" },
        { label: "أنسحب بهدوء", mediaKey: "abha" },
        { label: "أرد عليه ببرود", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "موقف سريع: جاتك إجازة يومين فجأة؟",
      options: [
        { label: "أسافر أبها لو قدرت", mediaKey: "abha" },
        { label: "أقضيها نوم وراحة", mediaKey: "home" },
        { label: "أرتب طلعة مع الشباب", mediaKey: "burger" },
        { label: "أروق على قهوة وروقان", mediaKey: "coffee" }
      ],
      correctIndex: 0
    },
    {
      text: "موقف سريع: ضاع عليك وقت طويل في شيء بسيط؟",
      options: [
        { label: "أعصب شوي ثم أرجع أكمل", mediaKey: "coffee" },
        { label: "أقفل الجهاز وأرتاح", mediaKey: "home" },
        { label: "أطلب شيء يعدل المزاج", mediaKey: "burger" },
        { label: "أضحك على الموقف", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "موقف سريع: سألوك عن أكثر شيء يصحيك بدري؟",
      options: [
        { label: "الالتزام أو القهوة", mediaKey: "coffee" },
        { label: "صوت المنبه المزعج", mediaKey: "home" },
        { label: "طلعة الصباح", mediaKey: "abha" },
        { label: "الجوع", mediaKey: "kabsa" }
      ],
      correctIndex: 0
    }
  ],

  squad: [
    {
      text: "تحدي الشلة: مين أكثر واحد فينا يعرف مزاجي بسرعة؟",
      options: [
        { label: "أقرب واحد يلاحظ طبعي", mediaKey: "home" },
        { label: "اللي دايم نسولف معه", mediaKey: "coffee" },
        { label: "اللي نطلع معه كثير", mediaKey: "burger" },
        { label: "كل الشلة نفس الشيء", mediaKey: "kabsa" }
      ],
      correctIndex: 0
    },
    {
      text: "تحدي الشلة: لو بنختار مكان يجمعنا كلنا، وش يكون؟",
      options: [
        { label: "مكان هادي ومريح للجميع", mediaKey: "home" },
        { label: "كوفي رايق", mediaKey: "coffee" },
        { label: "مطعم أكل", mediaKey: "burger" },
        { label: "رحلة أو سفرة", mediaKey: "abha" }
      ],
      correctIndex: 0
    },
    {
      text: "تحدي الشلة: أكثر شيء أضحك عليه معكم؟",
      options: [
        { label: "قفشات ومواقف فجائية", mediaKey: "home" },
        { label: "سوالف السهر", mediaKey: "tea" },
        { label: "مقالب خفيفة", mediaKey: "burger" },
        { label: "ذكريات الطلعات", mediaKey: "abha" }
      ],
      correctIndex: 0
    },
    {
      text: "تحدي الشلة: لو تأخرت عليكم في الرد، وش السبب الغالب؟",
      options: [
        { label: "مشغول أو نايم أو على جهازي", mediaKey: "home" },
        { label: "طالع مشوار", mediaKey: "abha" },
        { label: "أشرب قهوة", mediaKey: "coffee" },
        { label: "أتغدى أو أتعشى", mediaKey: "kabsa" }
      ],
      correctIndex: 0
    },
    {
      text: "تحدي الشلة: وش أكثر شيء يميزني في الشلة؟",
      options: [
        { label: "الصراحة والوضوح", mediaKey: "coffee" },
        { label: "الروقان والهدوء", mediaKey: "tea" },
        { label: "خفة الدم", mediaKey: "burger" },
        { label: "الوفاء للصحبة", mediaKey: "home" }
      ],
      correctIndex: 0
    },
    {
      text: "تحدي الشلة: لو سوينا تصويت على الأكل، وش أختار؟",
      options: [
        { label: "اللي متوفر وأنا جيعان", mediaKey: "burger" },
        { label: "كبسة وطبخ دسم", mediaKey: "kabsa" },
        { label: "قهوة وحلا", mediaKey: "coffee" },
        { label: "شاي وفطاير", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "تحدي الشلة: متى أكون في قمة نشاطي؟",
      options: [
        { label: "إذا كان مزاجي رايق", mediaKey: "coffee" },
        { label: "في الطلعات والسفر", mediaKey: "abha" },
        { label: "بعد النوم الكافي", mediaKey: "home" },
        { label: "وقت الفعاليات", mediaKey: "burger" }
      ],
      correctIndex: 0
    },
    {
      text: "تحدي الشلة: أكثر جملة أقولها إذا طفشت؟",
      options: [
        { label: "بروح أنام أبرك", mediaKey: "home" },
        { label: "وش نسوي الحين؟", mediaKey: "coffee" },
        { label: "نطلع نغير جو؟", mediaKey: "abha" },
        { label: "جيعان وش نطلب؟", mediaKey: "burger" }
      ],
      correctIndex: 0
    },
    {
      text: "تحدي الشلة: لو غبت فترة عن القروب، وش تتوقعون؟",
      options: [
        { label: "مأخذ بريك من الجوال", mediaKey: "home" },
        { label: "مسافر أو مشغول", mediaKey: "abha" },
        { label: "عندي ضغط أيام", mediaKey: "coffee" },
        { label: "راجع بقوة قريب", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "تحدي الشلة: كم تتوقعون تجيبون في هذا التحدي؟",
      options: [
        { label: "الدرجة الكاملة أو قريب منها", mediaKey: "coffee" },
        { label: "فوق النص بشوي", mediaKey: "tea" },
        { label: "نص ونص", mediaKey: "burger" },
        { label: "بنشوف من يبدع", mediaKey: "kabsa" }
      ],
      correctIndex: 0
    }
  ],

  pick: [
    {
      text: "اختر عني: وش الخيار الأقرب لمزاجي مع القهوة؟",
      options: [
        { label: "كوب قهوة", mediaKey: "coffee" },
        { label: "برجر سريع", mediaKey: "burger" },
        { label: "كبسة غداء", mediaKey: "kabsa" },
        { label: "شاي دافي", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "اختر عني: لو بختار وجهة سفر من الصور، وش أختار؟",
      options: [
        { label: "أبها", mediaKey: "abha" },
        { label: "البيت", mediaKey: "home" },
        { label: "مطعم برجر", mediaKey: "burger" },
        { label: "مكان شاي", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "اختر عني: وش صورة الراحة بالنسبة لي؟",
      options: [
        { label: "البيت", mediaKey: "home" },
        { label: "أبها", mediaKey: "abha" },
        { label: "قهوة", mediaKey: "coffee" },
        { label: "كبسة", mediaKey: "kabsa" }
      ],
      correctIndex: 0
    },
    {
      text: "اختر عني: لو جيعان وأبي وجبة سريعة، وش تختار لي؟",
      options: [
        { label: "برجر", mediaKey: "burger" },
        { label: "كبسة", mediaKey: "kabsa" },
        { label: "قهوة", mediaKey: "coffee" },
        { label: "شاي", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "اختر عني: وش المشروب الساخن البديل للقهوة عندي؟",
      options: [
        { label: "شاي", mediaKey: "tea" },
        { label: "قهوة", mediaKey: "coffee" },
        { label: "برجر", mediaKey: "burger" },
        { label: "كبسة", mediaKey: "kabsa" }
      ],
      correctIndex: 0
    },
    {
      text: "اختر عني: لو عزومة غداء رسمية ودسمة، وش الصورة المناسبة؟",
      options: [
        { label: "كبسة", mediaKey: "kabsa" },
        { label: "برجر", mediaKey: "burger" },
        { label: "قهوة", mediaKey: "coffee" },
        { label: "شاي", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "اختر عني: وين أفضل أقعد لو أبي هدوء بعيد عن الزحمة؟",
      options: [
        { label: "البيت", mediaKey: "home" },
        { label: "أبها", mediaKey: "abha" },
        { label: "قهوة", mediaKey: "coffee" },
        { label: "شاي", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "اختر عني: وش الصورة اللي تمثل جو السفر والطبيعة؟",
      options: [
        { label: "أبها", mediaKey: "abha" },
        { label: "البيت", mediaKey: "home" },
        { label: "كبسة", mediaKey: "kabsa" },
        { label: "برجر", mediaKey: "burger" }
      ],
      correctIndex: 0
    },
    {
      text: "اختر عني: وش أكثر صورة تكرر في يومي؟",
      options: [
        { label: "البيت", mediaKey: "home" },
        { label: "قهوة", mediaKey: "coffee" },
        { label: "برجر", mediaKey: "burger" },
        { label: "شاي", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "اختر عني: لو بختم التحدي بصورة تروّق، وش تختار؟",
      options: [
        { label: "قهوة", mediaKey: "coffee" },
        { label: "أبها", mediaKey: "abha" },
        { label: "شاي", mediaKey: "tea" },
        { label: "البيت", mediaKey: "home" }
      ],
      correctIndex: 0
    }
  ]
};

const QUESTIONS_BY_MODE = {
  tree: expandBankTo40(RAW_QUESTIONS_BY_MODE.tree, "tree"),
  mask: expandBankTo40(RAW_QUESTIONS_BY_MODE.mask, "mask"),
  squad: expandBankTo40(RAW_QUESTIONS_BY_MODE.squad, "squad"),
  pick: expandBankTo40(RAW_QUESTIONS_BY_MODE.pick, "pick")
};

function getBankForMode(mode) {
  const list = QUESTIONS_BY_MODE[mode] || QUESTIONS_BY_MODE.tree;
  return JSON.parse(JSON.stringify(list));
}

function getDefaultSelectedTen(bank) {
  return JSON.parse(JSON.stringify(bank.slice(0, TARGET_QUESTION_COUNT)));
}

const savedQuizCode = localStorage.getItem("meowquiz_active_code") || "";

let state = {
  quizCode: savedQuizCode,
  creatorName: "",
  creatorCat: "classic",
  mode: "tree",
  bankQuestions: getBankForMode("tree"),
  selectedQuestions: getDefaultSelectedTen(getBankForMode("tree")),
  editingIndices: new Set(),
  questions: getDefaultSelectedTen(getBankForMode("tree")),
  friendName: "",
  friendCat: "ginger",
  currentQ: 0,
  score: 0,
  timer: null,
  attempts: JSON.parse(localStorage.getItem("meowquiz_attempts") || "[]")
};

function renderImgWithFallback(src, alt, fallbackText) {
  return `<img src="${src}" alt="${alt}" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" />
          <div class="cat-fallback" style="display:none;">${fallbackText}</div>`;
}

function initSelectors() {
  const renderGrid = (containerId, selectedId, onSelectFn) => {
    const el = document.getElementById(containerId);
    if (!el) return;
    el.innerHTML = CATS.map(c => `
      <div class="cat-item ${c.id === selectedId ? 'selected' : ''}" onclick="${onSelectFn}('${c.id}')">
        ${renderImgWithFallback(STATIC_MEDIA.cats[c.id], c.name, c.name[0])}
        <div>${c.name}</div>
      </div>
    `).join("");
  };
  renderGrid("catSelector", state.creatorCat, "selectCreatorCat");
  renderGrid("friendCatSelector", state.friendCat, "selectFriendCat");
  updateBadge();
}

function selectCreatorCat(id) { state.creatorCat = id; initSelectors(); }
function selectFriendCat(id) { state.friendCat = id; initSelectors(); }

function selectMode(mode, el) {
  state.mode = mode;
  state.bankQuestions = getBankForMode(mode);
  state.selectedQuestions = getDefaultSelectedTen(state.bankQuestions);
  state.editingIndices.clear();
  document.querySelectorAll(".mode-card").forEach(c => c.classList.remove("selected"));
  el.classList.add("selected");
}

function switchView(viewId) {
  document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
  document.getElementById(viewId).classList.add("active");
}

function goHome() {
  clearInterval(state.timer);
  switchView("view-home");
}

function startSetup() {
  const name = document.getElementById("creatorNameInput").value.trim();
  if (!name) return alert("اكتب اسمك أولاً!");
  state.creatorName = name;
  if (!state.bankQuestions || state.bankQuestions.length !== 40) {
    state.bankQuestions = getBankForMode(state.mode);
  }
  if (!Array.isArray(state.selectedQuestions) || state.selectedQuestions.length === 0) {
    state.selectedQuestions = getDefaultSelectedTen(state.bankQuestions);
  }
  renderQuestionsEditor();
  switchView("view-setup");
}

function escapeAttr(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;");
}

function escapeHtml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function isQuestionSelected(bankItem) {
  return state.selectedQuestions.some(q => q.id === bankItem.id);
}

function toggleBankQuestionSelection(bankIdx) {
  const bankItem = state.bankQuestions[bankIdx];
  if (!bankItem) return;

  const existingIdx = state.selectedQuestions.findIndex(q => q.id === bankItem.id);
  if (existingIdx !== -1) {
    state.selectedQuestions.splice(existingIdx, 1);
    state.editingIndices.clear();
    renderQuestionsEditor();
    return;
  }

  if (state.selectedQuestions.length >= TARGET_QUESTION_COUNT) {
    return alert(`الحد الأقصى ${TARGET_QUESTION_COUNT} أسئلة! احذف سؤالاً من المختارة أولاً لتبديله.`);
  }

  state.selectedQuestions.push(JSON.parse(JSON.stringify(bankItem)));
  renderQuestionsEditor();
}

function autoPickTenQuestions() {
  state.selectedQuestions = getDefaultSelectedTen(state.bankQuestions);
  state.editingIndices.clear();
  renderQuestionsEditor();
}

function clearSelectedQuestions() {
  state.selectedQuestions = [];
  state.editingIndices.clear();
  renderQuestionsEditor();
}

function toggleEditQuestion(qIdx) {
  if (state.editingIndices.has(qIdx)) {
    state.editingIndices.delete(qIdx);
  } else {
    state.editingIndices.add(qIdx);
  }
  renderQuestionsEditor();
}

function removeSelectedQuestion(qIdx) {
  state.selectedQuestions.splice(qIdx, 1);
  state.editingIndices.clear();
  renderQuestionsEditor();
}

function renderQuestionsEditor() {
  const container = document.getElementById("questionsEditor");
  const selectedCount = state.selectedQuestions.length;
  const isFull = selectedCount >= TARGET_QUESTION_COUNT;

  const selectedHtml = `
    <div class="q-box" style="margin-bottom:18px;">
      <div class="section-header" style="margin-bottom:10px;">
        <div>
          <strong>الأسئلة المختارة للتحدي (${selectedCount} / ${TARGET_QUESTION_COUNT})</strong>
          <div style="font-size:0.85rem; color:#6b7280;">اختر 10 أسئلة ثم اضغط "تعديل" على أي سؤال تبي تغيّر نصه أو خياراته أو إجابته الصحيحة.</div>
        </div>
        <div class="actions-row" style="gap:6px;">
          <button type="button" class="btn-ghost" onclick="autoPickTenQuestions()">اختيار 10 تلقائياً</button>
          ${selectedCount > 0 ? `<button type="button" class="btn-ghost" onclick="clearSelectedQuestions()">إلغاء التحديد</button>` : ""}
        </div>
      </div>

      ${selectedCount === 0
        ? `<p class="subtitle center" style="margin:12px 0;">لم تختر أي سؤال بعد. حدد ${TARGET_QUESTION_COUNT} أسئلة من القائمة بالأسفل.</p>`
        : state.selectedQuestions.map((q, qIdx) => {
            const isEditing = state.editingIndices.has(qIdx);
            const correctOpt = q.options[q.correctIndex] || q.options[0];
            return `
              <div class="q-box" style="margin-bottom:10px;">
                <div class="section-header" style="align-items:center; margin-bottom:${isEditing ? '12px' : '0'};">
                  <div>
                    <span class="badge">سؤال ${qIdx + 1}</span>
                    <div style="font-weight:600; margin-top:4px;">${escapeHtml(q.text || "سؤال بدون نص")}</div>
                    <div style="font-size:0.82rem; color:#059669; margin-top:2px;">الإجابة الصحيحة: ${escapeHtml(correctOpt ? correctOpt.label : "")}</div>
                  </div>
                  <div class="actions-row" style="gap:6px;">
                    <button type="button" class="btn-secondary" style="padding:7px 12px; font-size:0.85rem;" onclick="toggleEditQuestion(${qIdx})">
                      ${isEditing ? "إغلاق التعديل" : "تعديل"}
                    </button>
                    <button type="button" class="btn-ghost" style="padding:7px 10px; font-size:0.85rem;" onclick="removeSelectedQuestion(${qIdx})">
                      إزالة
                    </button>
                  </div>
                </div>

                ${isEditing ? `
                  <input
                    type="text"
                    value="${escapeAttr(q.text)}"
                    oninput="updateQuestionText(${qIdx}, this.value)"
                    placeholder="اكتب نص السؤال..."
                  />
                  <div class="q-options-edit">
                    ${q.options.map((opt, oIdx) => `
                      <div class="opt-edit-row ${q.correctIndex === oIdx ? 'active' : ''}">
                        <button
                          type="button"
                          class="opt-check-btn"
                          onclick="setCorrectOption(${qIdx}, ${oIdx})"
                          title="تحديد كإجابة صحيحة"
                        >
                          ${q.correctIndex === oIdx ? '✔' : '○'}
                        </button>
                        <input
                          type="text"
                          class="opt-text-input"
                          value="${escapeAttr(opt.label)}"
                          oninput="updateOptionLabel(${qIdx}, ${oIdx}, this.value)"
                          placeholder="الخيار ${oIdx + 1}"
                        />
                      </div>
                    `).join("")}
                  </div>
                ` : ""}
              </div>
            `;
          }).join("")
      }
    </div>
  `;

  const bankHtml = `
    <div class="q-box">
      <div class="section-header" style="margin-bottom:12px;">
        <div>
          <strong>بنك الأسئلة (${state.bankQuestions.length} سؤال)</strong>
          <div style="font-size:0.85rem; color:#6b7280;">المحدد: ${selectedCount} من ${TARGET_QUESTION_COUNT} أسئلة</div>
        </div>
        <span class="badge ${selectedCount === TARGET_QUESTION_COUNT ? 'success' : ''}">${selectedCount} / ${TARGET_QUESTION_COUNT}</span>
      </div>

      ${state.bankQuestions.map((item, idx) => {
        const checked = isQuestionSelected(item);
        const disabled = !checked && isFull;
        return `
          <div class="leader-row" style="margin-bottom:8px; opacity:${disabled ? '0.55' : '1'};">
            <div style="flex:1; padding-left:10px;">
              <div style="font-weight:600; font-size:0.92rem;">${idx + 1}. ${escapeHtml(item.text)}</div>
              <div style="font-size:0.78rem; color:#6b7280;">الخيارات: ${item.options.map(o => escapeHtml(o.label)).join(" • ")}</div>
            </div>
            <button
              type="button"
              class="${checked ? 'btn-primary' : 'btn-secondary'}"
              style="padding:7px 12px; font-size:0.82rem; flex-shrink:0;"
              ${disabled ? 'disabled' : ''}
              onclick="toggleBankQuestionSelection(${idx})"
            >
              ${checked ? "مختار ✓" : "اختيار"}
            </button>
          </div>
        `;
      }).join("")}
    </div>
  `;

  container.innerHTML = selectedHtml + bankHtml;
}

function updateQuestionText(qIdx, val) {
  state.selectedQuestions[qIdx].text = val;
}

function updateOptionLabel(qIdx, oIdx, val) {
  state.selectedQuestions[qIdx].options[oIdx].label = val;
}

function setCorrectOption(qIdx, oIdx) {
  state.selectedQuestions[qIdx].correctIndex = oIdx;
  renderQuestionsEditor();
}

async function finishQuizSetup() {
  if (state.selectedQuestions.length !== TARGET_QUESTION_COUNT) {
    return alert(`اختر ${TARGET_QUESTION_COUNT} أسئلة بالضبط قبل إنشاء التحدي (المحدد حالياً: ${state.selectedQuestions.length}).`);
  }

  state.questions = JSON.parse(JSON.stringify(state.selectedQuestions));

  const randomCode = Math.random().toString(36).substring(2, 7).toUpperCase();
  state.quizCode = randomCode;
  localStorage.setItem("meowquiz_active_code", randomCode);

  try {
    await setDoc(doc(db, "quizzes", randomCode), {
      code: randomCode,
      creatorName: state.creatorName,
      creatorCat: state.creatorCat,
      mode: state.mode,
      questions: state.questions,
      createdAt: serverTimestamp()
    });
  } catch (err) {
    console.error("خطأ أثناء حفظ التحدي في Firestore:", err);
  }

  document.getElementById("shareUrlInput").value = `${window.location.origin}/?quiz=${randomCode}`;
  await refreshAttemptsFromCloud();
  switchView("view-share");
}

function copyShareLink() {
  const input = document.getElementById("shareUrlInput");
  input.select();
  navigator.clipboard.writeText(input.value);
  alert("تم نسخ الرابط!");
}

function startFriendPlay() {
  document.getElementById("targetCreatorName").innerText = state.creatorName || "صاحبك";
  document.getElementById("friendIntro").style.display = "block";
  document.getElementById("playArena").style.display = "none";
  switchView("view-play");
}

function beginQuestions() {
  const fname = document.getElementById("friendNameInput").value.trim();
  if (!fname) return alert("اكتب اسمك عشان نعرف كم بتجيب!");
  state.friendName = fname;
  state.currentQ = 0;
  state.score = 0;
  document.getElementById("friendIntro").style.display = "none";
  document.getElementById("playArena").style.display = "block";
  renderPlayQuestion();
}

function renderPlayQuestion() {
  clearInterval(state.timer);
  const q = state.questions[state.currentQ];
  document.getElementById("questionCounter").innerText = `سؤال ${state.currentQ + 1} من ${state.questions.length}`;
  document.getElementById("currentQuestionText").innerText = q.text;

  const timerEl = document.getElementById("timerBadge");
  if (state.mode === "mask") {
    let sec = 10;
    timerEl.style.display = "inline-block";
    timerEl.innerText = `${sec}ث`;
    state.timer = setInterval(() => {
      sec--;
      timerEl.innerText = `${sec}ث`;
      if (sec <= 0) {
        clearInterval(state.timer);
        submitAnswer(-1);
      }
    }, 1000);
  } else {
    timerEl.style.display = "none";
  }

  const grid = document.getElementById("playOptionsGrid");
  grid.innerHTML = q.options.map((opt, idx) => {
    const imgSrc = STATIC_MEDIA.pickOptions[opt.mediaKey];
    const showImg = state.mode === "pick" && imgSrc ? `<img src="${imgSrc}" alt="${opt.label}" onerror="this.style.display='none'" />` : "";
    return `
      <div class="play-opt" onclick="submitAnswer(${idx})">
        ${showImg}
        <div>${opt.label}</div>
      </div>
    `;
  }).join("");
}

function submitAnswer(selectedIndex) {
  clearInterval(state.timer);
  const q = state.questions[state.currentQ];
  if (selectedIndex === q.correctIndex) state.score++;

  state.currentQ++;
  if (state.currentQ < state.questions.length) {
    renderPlayQuestion();
  } else {
    finishFriendAttempt();
  }
}

async function finishFriendAttempt() {
  const total = state.questions.length;
  const ratio = state.score / total;

  let rankTitle = "يبيلك قعدة معه";
  let tierImg = STATIC_MEDIA.tree.low;
  if (ratio >= 0.8) {
    rankTitle = "حافظك صم";
    tierImg = STATIC_MEDIA.tree.top;
  } else if (ratio >= 0.5) {
    rankTitle = "نص ونص";
    tierImg = STATIC_MEDIA.tree.mid;
  }

  document.getElementById("resultRankTitle").innerText = rankTitle;
  document.getElementById("finalScoreText").innerText = `${state.score}/${total}`;
  document.getElementById("resultSubtext").innerText = `نتيجة ${state.friendName} في تحدي ${state.creatorName || "صاحبك"}`;

  document.getElementById("treeVisualBox").innerHTML = `
    <img src="${tierImg}" alt="${rankTitle}" onerror="this.style.display='none'" />
    <div><strong>المستوى:</strong> ${rankTitle}</div>
  `;

  const attemptRecord = {
    quizCode: state.quizCode || "DEFAULT",
    friendName: state.friendName,
    friendCat: state.friendCat,
    score: state.score,
    total: total,
    rank: rankTitle,
    date: new Date().toLocaleTimeString("ar-SA", { hour: "2-digit", minute: "2-digit" }),
    createdAtMs: Date.now()
  };

  try {
    await addDoc(collection(db, "attempts"), {
      ...attemptRecord,
      createdAt: serverTimestamp()
    });
  } catch (err) {
    console.error("خطأ أثناء إرسال النتيجة إلى Firebase:", err);
  }

  state.attempts.unshift(attemptRecord);
  localStorage.setItem("meowquiz_attempts", JSON.stringify(state.attempts));
  updateBadge();
  switchView("view-result");
}

async function refreshAttemptsFromCloud() {
  if (!state.quizCode) return;
  try {
    const q = query(collection(db, "attempts"), where("quizCode", "==", state.quizCode));
    const snap = await getDocs(q);
    const cloudAttempts = snap.docs.map(d => d.data());
    cloudAttempts.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
    state.attempts = cloudAttempts;
    localStorage.setItem("meowquiz_attempts", JSON.stringify(state.attempts));
    updateBadge();
  } catch (err) {
    console.error("خطأ أثناء جلب النتائج من Firebase:", err);
  }
}

function updateBadge() {
  document.getElementById("attemptsCountBadge").innerText = state.attempts.length;
}

async function showDashboard() {
  await refreshAttemptsFromCloud();
  const list = document.getElementById("leaderboardList");
  if (state.attempts.length === 0) {
    list.innerHTML = `<p class="subtitle center">ما فيه أحد جاوب على تحديك للحين.</p>`;
  } else {
    list.innerHTML = state.attempts.map(a => `
      <div class="leader-row">
        <div class="leader-info">
          <img src="${STATIC_MEDIA.cats[a.friendCat]}" alt="${a.friendName}" onerror="this.style.display='none'" />
          <div>
            <strong>${a.friendName}</strong>
            <div style="font-size:0.8rem; color:#6b7280;">${a.rank} • ${a.date}</div>
          </div>
        </div>
        <span class="badge">${a.score}/${a.total}</span>
      </div>
    `).join("");
  }
  switchView("view-dashboard");
}

async function loadQuizFromUrlIfPresent() {
  const params = new URLSearchParams(window.location.search);
  const urlCode = params.get("quiz");
  if (!urlCode) {
    if (state.quizCode) {
      await refreshAttemptsFromCloud();
    }
    return;
  }

  state.quizCode = urlCode;
  try {
    const docSnap = await getDoc(doc(db, "quizzes", urlCode));
    if (docSnap.exists()) {
      const data = docSnap.data();
      state.creatorName = data.creatorName || "صاحبك";
      state.creatorCat = data.creatorCat || "classic";
      state.mode = data.mode || "tree";
      if (Array.isArray(data.questions) && data.questions.length > 0) {
        state.questions = data.questions;
      } else {
        state.questions = getDefaultSelectedTen(getBankForMode(state.mode));
      }
      document.getElementById("targetCreatorName").innerText = state.creatorName;
      document.getElementById("friendIntro").style.display = "block";
      document.getElementById("playArena").style.display = "none";
      switchView("view-play");
    }
  } catch (err) {
    console.error("خطأ أثناء تحميل التحدي من الرابط:", err);
  }
}

Object.assign(window, {
  goHome,
  showDashboard,
  selectMode,
  startSetup,
  finishQuizSetup,
  copyShareLink,
  startFriendPlay,
  beginQuestions,
  selectCreatorCat,
  selectFriendCat,
  toggleBankQuestionSelection,
  autoPickTenQuestions,
  clearSelectedQuestions,
  toggleEditQuestion,
  removeSelectedQuestion,
  updateQuestionText,
  updateOptionLabel,
  setCorrectOption,
  submitAnswer
});

initSelectors();
loadQuizFromUrlIfPresent();

window.addEventListener("DOMContentLoaded", () => {
  const splash = document.getElementById("intro-splash");
  if (splash) {
    setTimeout(() => {
      splash.classList.add("hide");
    }, 1650);
  }
});
