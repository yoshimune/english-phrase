/**
 * quiz.js
 * QuizManager class — manages quiz state, scoring, and answer checking.
 */
export class QuizManager {
  /**
   * @param {Array<{group_name: string, japanese: string, english: string}>} phrases
   * @param {string[]} selectedGroups - Group names chosen by the user.
   */
  constructor(phrases, selectedGroups) {
    const filtered = phrases.filter((p) =>
      selectedGroups.includes(p.group_name)
    );
    this._phrases = shuffle(filtered);
    this._index = 0;
    this._score = 0;
    this._mistakes = []; // { phrase, userAnswer }
  }

  /** Total number of questions. */
  get total() {
    return this._phrases.length;
  }

  /** Current question number (1-based). */
  get questionNumber() {
    return this._index + 1;
  }

  /** Returns the current phrase object, or null if finished. */
  currentPhrase() {
    if (this.isFinished()) return null;
    return this._phrases[this._index];
  }

  /**
   * Checks the user's answer against the current phrase.
   * Comparison is case-insensitive and trims surrounding whitespace.
   * @param {string} input - User's typed answer.
   * @returns {{ correct: boolean, expected: string, userAnswer: string }}
   */
  checkAnswer(input) {
    const phrase = this.currentPhrase();
    if (!phrase) throw new Error('No current phrase');

    const userAnswer = input.trim();
    const expected = phrase.english.trim();
    const correct = userAnswer.toLowerCase() === expected.toLowerCase();

    if (correct) {
      this._score++;
    } else {
      this._mistakes.push({ phrase, userAnswer });
    }

    return { correct, expected, userAnswer };
  }

  /** Advances to the next question. */
  next() {
    this._index++;
  }

  /** Returns true when all questions have been answered. */
  isFinished() {
    return this._index >= this._phrases.length;
  }

  /**
   * Returns the final score info.
   * @returns {{ score: number, total: number, mistakes: Array }}
   */
  getScore() {
    return {
      score: this._score,
      total: this.total,
      mistakes: this._mistakes,
    };
  }
}

/**
 * Fisher-Yates shuffle (in-place).
 * @param {Array} array
 * @returns {Array} The same array, shuffled.
 */
function shuffle(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}
