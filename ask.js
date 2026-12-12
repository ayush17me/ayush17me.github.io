// "Ask this page": BM25 retrieval over resume passages, entirely client-side.
// It is the retrieve step of a RAG pipeline, without the LLM that would write the answer.

const CHUNKS = [
  { src: "AskData: AI Agent for SQL and ETL", text: "Agentic AI data analyst for text-to-SQL: ask a question and an AI agent built with LangGraph writes the SQL, runs it on PostgreSQL and explains the result in plain English. If a query fails, the LLM reads the error and tries again." },
  { src: "AskData: AI Agent for SQL and ETL", text: "The same agent handles small ETL jobs. It extracts data from a CSV or an API, writes Python code to transform it, and saves the result as a new file." },
  { src: "AskData: AI Agent for SQL and ETL", text: "FastAPI backend and React interface. LLM-generated code isn't trusted by default: SQL queries are validated and run as a read-only database user, while ETL code runs in a Docker sandbox with no network access. Answered 28 of 29 unseen test questions correctly (97%). Stack includes pandas, LangSmith and pytest." },
  { src: "Vedic Raga Recommender", text: "Full-stack raga recommendation system that detects user emotion with NavrasaNet, a deep learning model reaching 87.32% accuracy across Navarasa states on a custom 21,752-frame dataset grounded in the Natyashastra." },
  { src: "Vedic Raga Recommender", text: "Weighted scoring engine ranks 70+ ragas by bhava match, season (ritu) and time of day (prahara) using live Open-Meteo weather and GPS, mapped to 530+ curated YouTube performances of Indian classical music." },
  { src: "Vedic Raga Recommender", text: "Six listening modes including therapeutic, traditional, study, gym, sleep and meditation, served by a FastAPI backend with JWT authentication and SQLite persistence." },
  { src: "Autojudge", text: "NLP pipeline on 4,000+ programming problems predicting a difficulty tier and score from problem text, using TF-IDF features from titles, descriptions and I/O specifications." },
  { src: "Autojudge", text: "Ensemble machine learning with Random Forest and XGBoost, SMOTE class rebalancing and hyperparameter tuning, deployed as a real-time Streamlit app." },
  { src: "Entrepreneurship Development Cell, IIEST Shibpur", text: "Core member of the Entrepreneurship Development Cell (E-Cell) who led coordination for E-Summit '26, managing a team running 10+ keynote sessions and competitions for 2,000+ attendees." },
  { src: "Entrepreneurship Development Cell, IIEST Shibpur", text: "Organized business idea competitions where student founders pitched to seed investors and the campus incubator." },
  { src: "Achievements", text: "Solved 500+ DSA (data structure and algorithm) problems on LeetCode and Codeforces in C++ with optimal time and space complexity, competitive programming." },
  { src: "Achievements", text: "Completed DeepLearning.AI's Machine Learning Specialization, Deep Learning Specialization and Agentic AI course." },
  { src: "Skills", text: "Languages C++, Python, JavaScript. Frameworks React, FastAPI, PyTorch, TensorFlow, scikit-learn, NumPy, Pandas. Databases and tools MySQL, SQLite, Git, GitHub, LangChain, LangGraph." },
  { src: "Education", text: "B.Tech in Information Technology at IIEST Shibpur, CGPA 8.87, graduating 2028. Coursework in data structures and algorithms, operating systems, DBMS, computer networks and machine learning." },
];

const STOP = new Set("a an and are as at be by did do does for from has have he his how i in is it me of on or that the to was what which who with you your about any him".split(" "));

// Small hand-made synonym map so casual questions find resume wording.
const ALIAS = {
  lead: ["led", "coordination", "committee", "managing"],
  people: ["team", "attendee"],
  ml: ["machine", "learning"],
  ai: ["machine", "learning", "deep"],
  llm: ["langchain", "langgraph"],
  agent: ["langchain", "langgraph"],
  transformer: ["sequence", "neural", "deep"],
  backend: ["fastapi", "jwt", "sqlite"],
  music: ["raga", "classical"],
  dsa: ["leetcode", "codeforces", "algorithm"],
  award: ["course", "deeplearning.ai"],
  course: ["deeplearning.ai", "coursework"],
  certificate: ["course", "deeplearning.ai"],
  result: ["accuracy"],
  grade: ["cgpa"],
  college: ["iiest", "shibpur"],
};

const stem = (w) => w.replace(/(ing|ed|es|s)$/, (m) => (w.length - m.length >= 3 ? "" : m));
const tokens = (s) =>
  s.toLowerCase().replace(/[^a-z0-9+.#]+/g, " ").split(" ")
    .map((w) => w.replace(/^\.+|\.+$/g, "")).filter((w) => w && !STOP.has(w)).map(stem);

const docs = CHUNKS.map((c) => tokens(c.src + " " + c.text));
const avgLen = docs.reduce((n, d) => n + d.length, 0) / docs.length;
const df = new Map();
docs.forEach((d) => new Set(d).forEach((t) => df.set(t, (df.get(t) || 0) + 1)));
const idf = (t) => Math.log(1 + (docs.length - (df.get(t) || 0) + 0.5) / ((df.get(t) || 0) + 0.5));

function expand(q) {
  const out = new Set();
  for (const t of tokens(q)) {
    out.add(t);
    (ALIAS[t] || []).forEach((a) => out.add(stem(a)));
  }
  return [...out];
}

function search(q, k = 3) {
  const terms = expand(q);
  const k1 = 1.4, b = 0.75;
  return docs
    .map((d, i) => {
      let s = 0;
      for (const t of terms) {
        const f = d.filter((x) => x === t).length;
        if (f) s += idf(t) * (f * (k1 + 1)) / (f + k1 * (1 - b + b * d.length / avgLen));
      }
      return { i, s, terms };
    })
    .filter((r) => r.s > 0)
    .sort((a, b) => b.s - a.s)
    .slice(0, k);
}

const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

function highlight(text, terms) {
  const set = new Set(terms);
  return text.split(/(\s+|-)/).map((w) => {
    const t = stem(w.toLowerCase().replace(/[^a-z0-9+.#]+/g, "").replace(/^\.+|\.+$/g, ""));
    return t && set.has(t) ? `<mark>${esc(w)}</mark>` : esc(w);
  }).join("");
}

const form = document.getElementById("ask-form");
const input = document.getElementById("q");
const list = document.getElementById("hits");

function run(q) {
  if (!q.trim()) { list.innerHTML = ""; return; }
  const hits = search(q);
  if (!hits.length) {
    list.innerHTML = `<li class="miss">Nothing on this page matches “${esc(q)}”. Try a skill, a project name or a tool like PyTorch.</li>`;
    return;
  }
  const top = hits[0].s;
  list.innerHTML = hits.map(({ i, s, terms }) => `
    <li class="hit">
      <span class="score">${(s / top).toFixed(2)}<span class="bar" style="width:${Math.round((s / top) * 100)}%"></span></span>
      <span class="src">${esc(CHUNKS[i].src)}</span>
      <p>${highlight(CHUNKS[i].text, terms)}</p>
    </li>`).join("");
}

form.addEventListener("submit", (e) => { e.preventDefault(); run(input.value); });
// The box's × button, Escape, or deleting all the text empties it: hide old results too.
input.addEventListener("input", () => { if (!input.value.trim() && list.innerHTML) run(""); });
document.querySelectorAll(".try").forEach((btn) =>
  btn.addEventListener("click", () => { input.value = btn.textContent; run(input.value); })
);
