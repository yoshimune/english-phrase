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
  answerInput: document.getElementById('answer-input'),
  btnAnswer: document.getElementById('btn-answer'),

  // feedback
  feedbackProgress: document.getElementById('feedback-progress'),
  feedbackProgressBar: document.getElementById('feedback-progress-bar'),
  feedbackBadge: document.getElementById('feedback-badge'),
  feedbackJapanese: document.getElementById('feedback-japanese'),
  feedbackUserAnswer: document.getElementById('feedback-user-answer'),
  feedbackUserAnswerCard: document.getElementById('user-answer-card'),
  feedbackCorrectAnswer: document.getElementById('feedback-correct-answer'),
  btnNext: document.getElementById('btn-next'),

  // result
  resultScore: document.getElementById('result-score'),
  resultMessage: document.getElementById('result-message'),
  mistakesSection: document.getElementById('mistakes-section'),
  mistakesList: document.getElementById('mistakes-list'),
  btnRestart: document.getElementById('btn-restart'),
};

// ------------------------------------------------------------------ //
//  App state
// ------------------------------------------------------------------ //
let allPhrases = [];
let quiz = null;
let lastResult = null; // result of checkAnswer for current question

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

  els.answerInput.value = '';
  els.answerInput.focus();
}

function submitAnswer() {
  const input = els.answerInput.value;
  if (input.trim() === '') return;

  lastResult = quiz.checkAnswer(input);
  showFeedback();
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
  els.feedbackCorrectAnswer.textContent = lastResult.expected;
  els.feedbackUserAnswer.textContent = lastResult.userAnswer || '（未入力）';

  if (lastResult.correct) {
    els.feedbackBadge.textContent = '正解！';
    els.feedbackBadge.className = 'feedback-badge badge-correct';
    els.feedbackUserAnswerCard.classList.add('hidden');
  } else {
    els.feedbackBadge.textContent = '不正解';
    els.feedbackBadge.className = 'feedback-badge badge-incorrect';
    els.feedbackUserAnswerCard.classList.remove('hidden');
  }

  els.btnNext.textContent = quiz.questionNumber < quiz.total ? '次の問題へ' : '結果を見る';

  showView('feedback');
  els.btnNext.focus();
}

function advanceToNext() {
  quiz.next();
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
  const { score, total, mistakes } = quiz.getScore();

  els.resultScore.textContent = `${score} / ${total}`;
  const pct = total > 0 ? Math.round((score / total) * 100) : 0;
  els.resultMessage.textContent = resultMessage(pct);

  // mistakes list
  if (mistakes.length === 0) {
    els.mistakesSection.classList.add('hidden');
  } else {
    els.mistakesSection.classList.remove('hidden');
    els.mistakesList.innerHTML = '';
    mistakes.forEach(({ phrase, userAnswer }) => {
      const li = document.createElement('li');
      li.className = 'mistake-item';
      li.innerHTML = `
        <span class="mistake-jp">${escHtml(phrase.japanese)}</span>
        <span class="mistake-correct">${escHtml(phrase.english)}</span>
        <span class="mistake-yours">あなたの回答: <em>${escHtml(userAnswer || '（未入力）')}</em></span>
      `;
      els.mistakesList.appendChild(li);
    });
  }

  showView('result');
}

function resultMessage(pct) {
  if (pct === 100) return '🎉 パーフェクト！素晴らしいです！';
  if (pct >= 80) return '素晴らしい出来です！';
  if (pct >= 60) return 'よく頑張りました！';
  if (pct >= 40) return 'もう少しで上達しますよ！';
  return '復習して再挑戦しましょう！';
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

els.btnAnswer.addEventListener('click', submitAnswer);

els.answerInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    submitAnswer();
  }
});

els.btnNext.addEventListener('click', advanceToNext);

els.btnRestart.addEventListener('click', () => {
  quiz = null;
  lastResult = null;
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
