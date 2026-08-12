/**
 * ============================================
 * QUIZ CLASS
 * ============================================
 * 
 * This class manages the entire quiz game state.
 * 
 * PROPERTIES TO CREATE:
 * - category (string) - The selected category ID
 * - difficulty (string) - easy, medium, or hard
 * - numberOfQuestions (number) - How many questions
 * - playerName (string) - The player's name
 * - score (number) - Current score, starts at 0
 * - questions (array) - Questions from API, starts empty
 * - currentQuestionIndex (number) - Which question we're on, starts at 0
 * 
 * METHODS TO IMPLEMENT:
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
 * 
 */


export default class Quiz {

  // Create constructor
  // Initialize all properties mentioned above
  constructor(category, difficulty, numberOfQuestions, playerName) {
    this.category = category;
    this.difficulty = difficulty;
    this.numberOfQuestions = numberOfQuestions;
    this.playerName = playerName;
    this.score = 0;
    this.questions = [];
    this.currentQuestionIndex = 0;
  }


  // Create async getQuestions() method
  // 1. Build the API URL using buildApiUrl()
  // 2. Use fetch() to get data
  // 3. Check if response.ok, throw error if not
  // 4. Parse JSON: const data = await response.json()
  // 5. Check if data.response_code === 0 (success)
  // 6. Store data.results in this.questions
  // 7. Return this.questions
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


  // Create buildApiUrl() method
  // Use URLSearchParams to build query string
  // Example result: "https://opentdb.com/api.php?amount=10&difficulty=easy"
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


  // Create incrementScore() method
  // Simply add 1 to this.score
  incrementScore() {
    this.score += 1;
  }


  // Create getCurrentQuestion() method
  // Return this.questions[this.currentQuestionIndex]
  // Return null if index is out of bounds
  getCurrentQuestion() {
    if (
      this.currentQuestionIndex < 0 ||
      this.currentQuestionIndex >= this.questions.length
    ) {
      return null;
    }

    return this.questions[this.currentQuestionIndex];
  }


  // Create nextQuestion() method
  // Increment currentQuestionIndex
  // Return true if there are more questions
  // Return false if quiz is complete
  nextQuestion() {
    this.currentQuestionIndex += 1;
    return !this.isComplete();
  }


  // Create isComplete() method
  // Return true if currentQuestionIndex >= questions.length
  isComplete() {
    return this.currentQuestionIndex >= this.questions.length;
  }


  // Create getScorePercentage() method
  // Calculate: (score / numberOfQuestions) * 100
  // Round to whole number using Math.round()
  getScorePercentage() {
    if (!this.numberOfQuestions) {
      return 0;
    }

    const percentage = Math.round((this.score / this.numberOfQuestions) * 100);
    return Math.min(100, Math.max(0, percentage));
  }


  // Create saveHighScore() method
  // 1. Get existing high scores using getHighScores()
  // 2. Create new score object: { name, score, total, percentage, difficulty, date }
  // 3. Push to array
  // 4. Sort by percentage (highest first)
  // 5. Keep only top 10
  // 6. Save to localStorage using JSON.stringify()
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


  // Create getHighScores() method
  // 1. Get from localStorage using 'quizHighScores' key
  // 2. Parse JSON
  // 3. Return array (or empty array if nothing saved)
  // Wrap in try/catch for safety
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


  // Create isHighScore() method
  // Return true if:
  // - Less than 10 saved, OR
  // - Current percentage beats the lowest saved score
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


  // Create endQuiz() method
  // 1. Calculate percentage
  // 2. Check if it's a high score
  // 3. If yes, save it (BEFORE getting high scores for display)
  // 4. Get high scores (AFTER saving)
  // 5. Return HTML string for results screen
  //    (See index.html for the HTML structure to use)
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
