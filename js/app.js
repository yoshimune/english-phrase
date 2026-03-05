/**
 * app.js
 * UI controller — loads data, manages view transitions, wires up events.
 */
import { loadGroups, loadPhrases } from './csv-loader.js';
import { QuizManager } from './quiz.js';

// ------------------------------------------------------------------ //
//  DOM references
// ------------------------------------------------------------------ //
const views = {
  groupSelect: document.getElementById('view-group-select'),
  quiz: document.getElementById('view-quiz'),
  feedback: document.getElementById('view-feedback'),
  result: document.getElementById('view-result'),
};

const els = {
  // group select
  groupList: document.getElementById('group-list'),
  btnStart: document.getElementById('btn-start'),

  // quiz
  quizProgress: document.getElementById('quiz-progress'),
  progressBar: document.getElementById('progress-bar'),
  quizJapanese: document.getElementById('quiz-japanese'),
  btnConfirm: document.getElementById('btn-confirm'),

  // feedback
  feedbackProgress: document.getElementById('feedback-progress'),
  feedbackProgressBar: document.getElementById('feedback-progress-bar'),
  feedbackJapanese: document.getElementById('feedback-japanese'),
  feedbackCorrectAnswer: document.getElementById('feedback-correct-answer'),
  btnRemembered: document.getElementById('btn-remembered'),
  btnForgot: document.getElementById('btn-forgot'),
  btnShowResult: document.getElementById('btn-show-result'),

  // result
  resultSummary: document.getElementById('result-summary'),
  resultsList: document.getElementById('results-list'),
  btnRestart: document.getElementById('btn-restart'),
};

// ------------------------------------------------------------------ //
//  App state
// ------------------------------------------------------------------ //
let allPhrases = [];
let quiz = null;

// ------------------------------------------------------------------ //
//  View switcher
// ------------------------------------------------------------------ //
function showView(name) {
  Object.values(views).forEach((v) => v.classList.add('hidden'));
  views[name].classList.remove('hidden');
}

// ------------------------------------------------------------------ //
//  Group selection view
// ------------------------------------------------------------------ //
function renderGroupSelect(groups) {
  els.groupList.innerHTML = '';

  if (groups.length === 0) {
    els.groupList.innerHTML =
      '<p class="error-msg">グループが見つかりませんでした。groups.csv を確認してください。</p>';
    return;
  }

  groups.forEach((g) => {
    const label = document.createElement('label');
    label.className = 'group-option';

    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.value = g.group_name;
    cb.addEventListener('change', updateStartButton);

    label.appendChild(cb);
    label.appendChild(document.createTextNode(g.group_name));
    els.groupList.appendChild(label);
  });

  updateStartButton();
}

function getSelectedGroups() {
  return Array.from(els.groupList.querySelectorAll('input[type=checkbox]:checked')).map(
    (cb) => cb.value
  );
}

function updateStartButton() {
  els.btnStart.disabled = getSelectedGroups().length === 0;
}

// ------------------------------------------------------------------ //
//  Quiz view
// ------------------------------------------------------------------ //
function startQuiz() {
  const selected = getSelectedGroups();
  quiz = new QuizManager(allPhrases, selected);

  if (quiz.total === 0) {
    alert('選択されたグループにフレーズがありません。');
    return;
  }

  showQuizQuestion();
  showView('quiz');
}

function showQuizQuestion() {
  const phrase = quiz.currentPhrase();
  const num = quiz.questionNumber;
  const total = quiz.total;

  els.quizJapanese.textContent = phrase.japanese;
  els.quizProgress.textContent = `${num} / ${total}`;
  setProgressBar(els.progressBar, num - 1, total);

  els.btnConfirm.focus();
}

// ------------------------------------------------------------------ //
//  Feedback view
// ------------------------------------------------------------------ //
function showFeedback() {
  const phrase = quiz.currentPhrase();
  const num = quiz.questionNumber;
  const total = quiz.total;

  els.feedbackProgress.textContent = `${num} / ${total}`;
  setProgressBar(els.feedbackProgressBar, num - 1, total);

  els.feedbackJapanese.textContent = phrase.japanese;
  els.feedbackCorrectAnswer.textContent = phrase.english;

  showView('feedback');
  els.btnRemembered.focus();
}

function recordAndAdvance(remembered) {
  quiz.recordResult(remembered);
  if (quiz.isFinished()) {
    showResult();
  } else {
    showQuizQuestion();
    showView('quiz');
  }
}

// ------------------------------------------------------------------ //
//  Result view
// ------------------------------------------------------------------ //
function showResult() {
  const results = quiz.getResults();
  const total = results.length;
  const rememberedCount = results.filter((r) => r.remembered).length;
  const forgotCount = total - rememberedCount;

  els.resultSummary.innerHTML = `
    <span class="summary-item summary-remembered">覚えた <strong>${rememberedCount}</strong></span>
    <span class="summary-sep">/</span>
    <span class="summary-item summary-forgot">間違えた <strong>${forgotCount}</strong></span>
    <span class="summary-sep">/</span>
    <span class="summary-item">合計 <strong>${total}</strong></span>
  `;

  els.resultsList.innerHTML = '';
  results.forEach(({ phrase, remembered }) => {
    const li = document.createElement('li');
    li.className = `result-item ${remembered ? 'result-remembered' : 'result-forgot'}`;
    li.innerHTML = `
      <span class="result-badge">${remembered ? '覚えた' : '間違えた'}</span>
      <span class="result-jp">${escHtml(phrase.japanese)}</span>
      <span class="result-en">${escHtml(phrase.english)}</span>
    `;
    els.resultsList.appendChild(li);
  });

  showView('result');
}

// ------------------------------------------------------------------ //
//  Helpers
// ------------------------------------------------------------------ //
function setProgressBar(el, done, total) {
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
  el.style.width = `${pct}%`;
}

function escHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ------------------------------------------------------------------ //
//  Event listeners
// ------------------------------------------------------------------ //
els.btnStart.addEventListener('click', startQuiz);

els.btnConfirm.addEventListener('click', showFeedback);

els.btnRemembered.addEventListener('click', () => recordAndAdvance(true));
els.btnForgot.addEventListener('click', () => recordAndAdvance(false));

els.btnShowResult.addEventListener('click', showResult);

els.btnRestart.addEventListener('click', () => {
  quiz = null;
  showView('groupSelect');
});

// ------------------------------------------------------------------ //
//  Init
// ------------------------------------------------------------------ //
async function init() {
  try {
    const [groups, phrases] = await Promise.all([loadGroups(), loadPhrases()]);
    allPhrases = phrases;
    renderGroupSelect(groups);
  } catch (err) {
    els.groupList.innerHTML = `<p class="error-msg">データの読み込みに失敗しました。<br>${escHtml(err.message)}</p>`;
    console.error(err);
  }
}

document.addEventListener('DOMContentLoaded', init);
