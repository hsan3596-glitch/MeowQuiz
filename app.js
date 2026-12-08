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

const DEFAULT_QUESTIONS = [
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
  }
];

const savedQuizCode = localStorage.getItem("meowquiz_active_code") || "";

let state = {
  quizCode: savedQuizCode,
  creatorName: "",
  creatorCat: "classic",
  mode: "tree",
  questions: JSON.parse(JSON.stringify(DEFAULT_QUESTIONS)),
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
  renderQuestionsEditor();
  switchView("view-setup");
}

function renderQuestionsEditor() {
  const container = document.getElementById("questionsEditor");
  container.innerHTML = state.questions.map((q, qIdx) => `
    <div class="q-box">
      <label>السؤال ${qIdx + 1}</label>
      <input type="text" value="${q.text}" onchange="updateQuestionText(${qIdx}, this.value)" />
      <div class="q-options-edit">
        ${q.options.map((opt, oIdx) => `
          <div class="opt-radio ${q.correctIndex === oIdx ? 'active' : ''}" onclick="setCorrectOption(${qIdx}, ${oIdx})">
            <span>${q.correctIndex === oIdx ? '✔' : '○'}</span>
            <span>${opt.label}</span>
          </div>
        `).join("")}
      </div>
    </div>
  `).join("");
}

function updateQuestionText(qIdx, val) { state.questions[qIdx].text = val; }
function setCorrectOption(qIdx, oIdx) { state.questions[qIdx].correctIndex = oIdx; renderQuestionsEditor(); }

async function finishQuizSetup() {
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
  updateQuestionText,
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