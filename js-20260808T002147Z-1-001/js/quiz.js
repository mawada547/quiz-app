/**
 * ============================================
 * QUIZ CLASS
 * ============================================
 *
 * Manages the entire quiz game state.
 *
 * PROPERTIES:
 * - category (string) - The selected category ID
 * - difficulty (string) - easy, medium, or hard
 * - numberOfQuestions (number) - How many questions
 * - playerName (string) - The player's name
 * - score (number) - Current score, starts at 0
 * - questions (array) - Questions from API, starts empty
 * - currentQuestionIndex (number) - Which question we're on, starts at 0
 *
 * METHODS:
 * - constructor(category, difficulty, numberOfQuestions, playerName)
 * - async getQuestions() - Fetch questions from API
 * - buildApiUrl() - Create the API URL with parameters
 * - incrementScore() - Add 1 to score
 * - getCurrentQuestion() - Get the current question object
 * - nextQuestion() - Move to next question, return true/false
 * - isComplete() - Check if quiz is finished
 * - getScorePercentage() - Calculate percentage (0-100)
 * - saveHighScore() - Save to localStorage
 * - getHighScores() - Load from localStorage
 * - isHighScore() - Check if current score qualifies
 * - endQuiz() - Generate results screen HTML
 */

export default class Quiz {

  constructor(category, difficulty, numberOfQuestions, playerName) {
    this.category = category;
    this.difficulty = difficulty;
    this.numberOfQuestions = numberOfQuestions;
    this.playerName = playerName;
    this.score = 0;
    this.questions = [];
    this.currentQuestionIndex = 0;
  }

  async getQuestions() {
    const url = this.buildApiUrl();
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(
        `Failed to fetch questions: ${response.status} ${response.statusText}`
      );
    }

    const data = await response.json();

    if (data.response_code !== 0) {
      const messages = {
        1: 'Not enough questions available for these options. Try fewer questions or another category.',
        2: 'Invalid quiz options were sent to the API. Please try again.',
        5: 'Too many requests. Please wait a moment and try again.',
      };

      throw new Error(
        messages[data.response_code] || 'The API did not return valid questions.'
      );
    }

    this.questions = data.results;
    return this.questions;
  }

  buildApiUrl() {
    const params = new URLSearchParams();
    params.set('amount', this.numberOfQuestions);

    if (this.category) {
      params.set('category', this.category);
    }

    if (this.difficulty) {
      params.set('difficulty', this.difficulty);
    }

    return `https://opentdb.com/api.php?${params.toString()}`;
  }

  incrementScore() {
    this.score += 1;
  }

  getCurrentQuestion() {
    if (
      this.currentQuestionIndex < 0 ||
      this.currentQuestionIndex >= this.questions.length
    ) {
      return null;
    }

    return this.questions[this.currentQuestionIndex];
  }

  nextQuestion() {
    this.currentQuestionIndex += 1;
    return !this.isComplete();
  }

  isComplete() {
    return this.currentQuestionIndex >= this.questions.length;
  }

  getScorePercentage() {
    if (!this.numberOfQuestions) {
      return 0;
    }

    const percentage = Math.round((this.score / this.numberOfQuestions) * 100);
    return Math.min(100, Math.max(0, percentage));
  }

  saveHighScore() {
    const highScores = this.getHighScores();

    const newScore = {
      name: this.playerName,
      score: this.score,
      total: this.numberOfQuestions,
      percentage: this.getScorePercentage(),
      difficulty: this.difficulty,
      date: new Date().toLocaleDateString(),
    };

    highScores.push(newScore);

    highScores.sort((a, b) => b.percentage - a.percentage);

    const topScores = highScores.slice(0, 10);

    localStorage.setItem('quizHighScores', JSON.stringify(topScores));
  }

  getHighScores() {
    try {
      const stored = localStorage.getItem('quizHighScores');
      if (!stored) {
        return [];
      }

      const scores = JSON.parse(stored);
      return Array.isArray(scores) ? scores : [];
    } catch (error) {
      return [];
    }
  }

  isHighScore() {
    const highScores = this.getHighScores();

    if (highScores.length < 10) {
      return true;
    }

    const lowestPercentage = Math.min(
      ...highScores.map((entry) => entry.percentage)
    );

    return this.getScorePercentage() > lowestPercentage;
  }

  // Escape text before injecting it into the results HTML,
  // because the player name comes from user input
  escapeHtml(text) {
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  endQuiz() {
    const percentage = this.getScorePercentage();

    // Only evaluate/save once, so re-rendering the results
    // cannot store the same result twice
    if (this.savedResult === undefined) {
      this.savedResult = this.isHighScore();

      if (this.savedResult) {
        this.saveHighScore();
      }
    }

    const isRecord = this.savedResult;

    const highScores = this.getHighScores();

    const leaderboardItems = highScores
      .map((entry, index) => {
        const medalClass =
          index === 0 ? ' gold' : index === 1 ? ' silver' : index === 2 ? ' bronze' : '';
        return `
        <li class="leaderboard-item${medalClass}">
          <span class="leaderboard-rank">#${index + 1}</span>
          <span class="leaderboard-name">${this.escapeHtml(entry.name)}</span>
          <span class="leaderboard-score">${entry.percentage}%</span>
        </li>
      `;
      })
      .join('');

    const newRecordHTML = isRecord
      ? `
      <div class="new-record-badge">
        <i class="fa-solid fa-star"></i> New High Score!
      </div>
    `
      : '';

    return `
    <div class="game-card results-card">
      <h2 class="results-title">Quiz Complete!</h2>
      <p class="results-score-display">${this.score}/${this.numberOfQuestions}</p>
      <p class="results-percentage">${this.escapeHtml(this.playerName)} — ${percentage}% Accuracy</p>
      ${newRecordHTML}
      <div class="leaderboard">
        <h4 class="leaderboard-title">
          <i class="fa-solid fa-trophy"></i> Leaderboard
        </h4>
        <ul class="leaderboard-list">
          ${leaderboardItems}
        </ul>
      </div>
      <div class="action-buttons">
        <button class="btn-restart">
          <i class="fa-solid fa-rotate-right"></i> Play Again
        </button>
      </div>
    </div>
  `;
  }

}
