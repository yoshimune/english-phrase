/**
 * quiz.js
 * QuizManager class — manages quiz state for self-report memorization mode.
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
    this._results = []; // { phrase, remembered: boolean }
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
   * Records the user's self-reported result and advances to the next question.
   * @param {boolean} remembered - true if the user marked it as memorized.
   */
  recordResult(remembered) {
    const phrase = this.currentPhrase();
    if (!phrase) throw new Error('No current phrase');
    this._results.push({ phrase, remembered });
    this._index++;
  }

  /** Returns true when all questions have been answered. */
  isFinished() {
    return this._index >= this._phrases.length;
  }

  /**
   * Returns the list of recorded results.
   * @returns {Array<{ phrase: object, remembered: boolean }>}
   */
  getResults() {
    return this._results;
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
