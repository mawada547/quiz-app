/**
 * ============================================
 * QUESTION CLASS
 * ============================================
 * 
 * This class handles displaying and interacting with a single question.
 * 
 * PROPERTIES TO CREATE:
 * - quiz (Quiz) - Reference to the Quiz instance
 * - container (HTMLElement) - DOM element to render into
 * - onQuizEnd (Function) - Callback when quiz ends
 * - questionData (object) - Current question from quiz.getCurrentQuestion()
 * - index (number) - Current question index
 * - question (string) - The decoded question text
 * - correctAnswer (string) - The decoded correct answer
 * - category (string) - The decoded category name
 * - wrongAnswers (array) - Decoded incorrect answers
 * - allAnswers (array) - Shuffled array of all answers
 * - answered (boolean) - Has user answered? Starts false
 * - timerInterval (number) - The setInterval ID
 * - timeRemaining (number) - Seconds left, starts at 30 seconds
 * 
 * METHODS TO IMPLEMENT:
 * - constructor(quiz, container, onQuizEnd)
 * - decodeHtml(html) - Decode HTML entities like &amp;
 * - shuffleAnswers() - Shuffle answers randomly
 * - getProgress() - Calculate progress percentage
 * - displayQuestion() - Render the question HTML
 * - addEventListeners() - Add click handlers to answers
 * - removeEventListeners() - Cleanup handlers
 * - startTimer() - Start countdown
 * - stopTimer() - Stop countdown
 * - handleTimeUp() - When timer reaches 0
 * - checkAnswer(choiceElement) - Check if answer is correct
 * - highlightCorrectAnswer() - Show correct answer
 * - getNextQuestion() - Load next or show results
 * - animateQuestion(duration) - Transition to next
 * 
 * HTML ENTITIES:
 * The API returns text with HTML entities like:
 * - &amp; should become &
 * - &quot; should become "
 * - &#039; should become '
 * 
 * Use this trick to decode:
 * const doc = new DOMParser().parseFromString(html, 'text/html');
 * return doc.documentElement.textContent;
 * 
 * SHUFFLE ALGORITHM (Fisher-Yates):
 * for (let i = array.length - 1; i > 0; i--) {
 *   const j = Math.floor(Math.random() * (i + 1));
 *   [array[i], array[j]] = [array[j], array[i]];
 * }
 */



export default class Question {

  // Create constructor(quiz, container, onQuizEnd)
  // 1. Store the three parameters
  // 2. Get question data: this.questionData = quiz.getCurrentQuestion()
  // 3. Store index: this.index = quiz.currentQuestionIndex
  // 4. Decode and store: question, correctAnswer, category
  // 5. Decode wrong answers (use .map())
  // 6. Shuffle all answers
  // 7. Initialize: answered = false, timerInterval = null, timeRemaining
  constructor(quiz, container, onQuizEnd) {
    this.quiz = quiz;
    this.container = container;
    this.onQuizEnd = onQuizEnd;

    this.questionData = quiz.getCurrentQuestion();
    this.index = quiz.currentQuestionIndex;

    this.question = this.decodeHtml(this.questionData.question);
    this.correctAnswer = this.decodeHtml(this.questionData.correct_answer);
    this.category = this.decodeHtml(this.questionData.category);
    this.wrongAnswers = this.questionData.incorrect_answers.map((answer) =>
      this.decodeHtml(answer)
    );

    this.allAnswers = this.shuffleAnswers();

    this.answered = false;
    this.timerInterval = null;
    this.timeRemaining = 30;
    this.handleKeyDown = null;
  }


  // Create decodeHtml(html) method
  // Use DOMParser to decode HTML entities
  decodeHtml(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    return doc.documentElement.textContent;
  }


  // Escape text before putting it back into an HTML template,
  // so answers containing " < > & do not break the markup
  escapeHtml(text) {
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }


  // Create shuffleAnswers() method
  // 1. Combine wrongAnswers and correctAnswer into one array
  // 2. Shuffle using Fisher-Yates algorithm
  // 3. Return shuffled array
  shuffleAnswers() {
    const answers = [...this.wrongAnswers, this.correctAnswer];

    for (let i = answers.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [answers[i], answers[j]] = [answers[j], answers[i]];
    }

    return answers;
  }


  // Create getProgress() method
  // Calculate: ((index + 1) / quiz.numberOfQuestions) * 100
  // Round to whole number
  getProgress() {
    return Math.round(((this.index + 1) / this.quiz.numberOfQuestions) * 100);
  }


  // Create displayQuestion() method
  // 1. Create HTML string for the question card
  //    (See index.html for the structure to use)
  // 2. Use template literals with ${} for dynamic data
  // 3. Set this.container.innerHTML = yourHTML
  // 4. Call this.addEventListeners()
  // 5. Call this.startTimer()
  displayQuestion() {
    const currentNumber = this.index + 1;
    const total = this.quiz.numberOfQuestions;
    const progress = this.getProgress();
    const difficulty = this.quiz.difficulty;

    const difficultyIcon =
      difficulty === 'medium'
        ? 'fa-face-meh'
        : difficulty === 'hard'
          ? 'fa-skull'
          : 'fa-face-smile';

    const answersHTML = this.allAnswers
      .map((answer, i) => {
        const safeAnswer = this.escapeHtml(answer);
        return `
        <button class="answer-btn" data-answer="${safeAnswer}">
          <span class="answer-key">${i + 1}</span>
          <span class="answer-text">${safeAnswer}</span>
        </button>
      `;
      })
      .join('');

    this.container.innerHTML = `
    <div class="game-card question-card">
      <div class="xp-bar-container">
        <div class="xp-bar-header">
          <span class="xp-label"><i class="fa-solid fa-bolt"></i> Progress</span>
          <span class="xp-value">Question ${currentNumber}/${total}</span>
        </div>
        <div class="xp-bar">
          <div class="xp-bar-fill" style="width: ${progress}%"></div>
        </div>
      </div>

      <div class="stats-row">
        <div class="stat-badge category">
          <i class="fa-solid fa-bookmark"></i>
          <span>${this.escapeHtml(this.category)}</span>
        </div>
        <div class="stat-badge difficulty ${difficulty}">
          <i class="fa-solid ${difficultyIcon}"></i>
          <span>${difficulty}</span>
        </div>
        <div class="stat-badge timer">
          <i class="fa-solid fa-stopwatch"></i>
          <span class="timer-value">${this.timeRemaining}</span>s
        </div>
        <div class="stat-badge counter">
          <i class="fa-solid fa-gamepad"></i>
          <span>${currentNumber}/${total}</span>
        </div>
      </div>

      <h2 class="question-text">${this.escapeHtml(this.question)}</h2>

      <div class="answers-grid">
        ${answersHTML}
      </div>

      <p class="keyboard-hint">
        <i class="fa-regular fa-keyboard"></i> Press 1-4 to select
      </p>

      <div class="score-panel">
        <div class="score-item">
          <div class="score-item-label">Score</div>
          <div class="score-item-value">${this.quiz.score}</div>
        </div>
      </div>
    </div>
  `;

    this.addEventListeners();
    this.startTimer();
  }


  // Create addEventListeners() method
  // 1. Get all answer buttons: document.querySelectorAll('.answer-btn')
  // 2. Add click event to each: call this.checkAnswer(button)
  // 3. Add keyboard support: listen for keys 1-4
  //    Valid keys are: ['1', '2', '3', '4']
  addEventListeners() {
    const answerButtons = document.querySelectorAll('.answer-btn');

    answerButtons.forEach((button) => {
      button.addEventListener('click', () => this.checkAnswer(button));
    });

    this.handleKeyDown = (event) => {
      const validKeys = ['1', '2', '3', '4'];
      if (!validKeys.includes(event.key)) return;

      const index = Number(event.key) - 1;
      const button = document.querySelectorAll('.answer-btn')[index];
      if (button) {
        this.checkAnswer(button);
      }
    };

    document.addEventListener('keydown', this.handleKeyDown);
  }


  // Create removeEventListeners() method
  // Remove any keyboard listeners you added
  removeEventListeners() {
    if (this.handleKeyDown) {
      document.removeEventListener('keydown', this.handleKeyDown);
      this.handleKeyDown = null;
    }
  }


  // Create startTimer() method
  // 1. Get timer display element
  // 2. Use setInterval to run every 1000ms (1 second)
  // 3. Decrement timeRemaining
  // 4. Update the display
  // 5. If timeRemaining <= 10 seconds, add 'warning' class
  // 6. If timeRemaining <= 0, call stopTimer() and handleTimeUp()
  startTimer() {
    const timerElement = document.querySelector('.stat-badge.timer .timer-value');
    if (!timerElement) return;

    const timerBadge = timerElement.closest('.stat-badge.timer');
    timerElement.textContent = this.timeRemaining;
    timerBadge.classList.remove('warning');

    // Clear any existing interval before starting a new one
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }

    this.timerInterval = setInterval(() => {
      this.timeRemaining -= 1;
      timerElement.textContent = this.timeRemaining;

      if (this.timeRemaining <= 10) {
        timerBadge.classList.add('warning');
      }

      if (this.timeRemaining <= 0) {
        this.stopTimer();
        this.handleTimeUp();
      }
    }, 1000);
  }


  // Create stopTimer() method
  // Use clearInterval(this.timerInterval)
  stopTimer() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }


  // Create handleTimeUp() method
  // 1. Set answered = true
  // 2. Call removeEventListeners()
  // 3. Show correct answer (add 'correct' class)
  // 4. Show "TIME'S UP!" message
  // 5. Call animateQuestion() after a delay
  handleTimeUp() {
    if (this.answered) return;

    this.answered = true;
    this.stopTimer();
    this.removeEventListeners();

    this.highlightCorrectAnswer();

    const timeUpMessage = document.createElement('div');
    timeUpMessage.classList.add('time-up-message');
    timeUpMessage.innerHTML = '<i class="fa-solid fa-clock"></i> TIME\'S UP!';

    const answersGrid = document.querySelector('.answers-grid');
    if (answersGrid) {
      answersGrid.parentNode.insertBefore(timeUpMessage, answersGrid);
    }

    // Disable answer interaction
    document.querySelectorAll('.answer-btn').forEach((btn) => {
      btn.classList.add('disabled');
      btn.disabled = true;
    });

    this.animateQuestion(400);
  }


  // Create checkAnswer(choiceElement) method
  // 1. If already answered, return early
  // 2. Set answered = true
  // 3. Stop the timer
  // 4. Get selected answer from data-answer attribute
  // 5. Compare with correctAnswer (case insensitive)
  // 6. If correct: add 'correct' class, call quiz.incrementScore()
  // 7. If wrong: add 'wrong' class, call highlightCorrectAnswer()
  // 8. Disable other buttons (add 'disabled' class)
  // 9. Call animateQuestion()
  checkAnswer(choiceElement) {
    if (this.answered) return;

    this.answered = true;
    this.stopTimer();
    this.removeEventListeners();

    const selectedAnswer = choiceElement.dataset.answer;
    const isCorrect =
      selectedAnswer.toLowerCase() === this.correctAnswer.toLowerCase();

    // Disable all other buttons
    document.querySelectorAll('.answer-btn').forEach((btn) => {
      if (btn !== choiceElement) {
        btn.classList.add('disabled');
        btn.disabled = true;
      }
    });

    if (isCorrect) {
      this.playSound('correct');
      choiceElement.classList.add('correct');
      this.quiz.incrementScore();
    } else {
      this.playSound('wrong');
      choiceElement.classList.add('wrong');
      this.highlightCorrectAnswer();
    }

    this.animateQuestion(400);
  }


  // Create playSound(type) method
  // Short UI feedback tones for correct / wrong answers
  // Uses the built-in Web Audio API (no files, no libraries)
  // Audio must never break the quiz, so everything is fail-safe
  playSound(type) {
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;

      if (!Question.audioContext) {
        Question.audioContext = new AudioContextClass();
      }

      const context = Question.audioContext;

      // Browsers may block audio until the user interacts with the page
      if (context.state === 'suspended') {
        const resumed = context.resume();
        if (resumed && typeof resumed.catch === 'function') {
          resumed.catch(() => {});
        }
      }

      // Correct: short rising chime. Wrong: short low buzz.
      const notes = type === 'correct' ? [523.25, 783.99] : [196.0, 130.81];
      const waveType = type === 'correct' ? 'sine' : 'sawtooth';
      const startTime = context.currentTime;

      notes.forEach((frequency, i) => {
        const oscillator = context.createOscillator();
        const gainNode = context.createGain();

        const noteStart = startTime + i * 0.12;
        const noteEnd = noteStart + 0.15;

        oscillator.type = waveType;
        oscillator.frequency.setValueAtTime(frequency, noteStart);

        gainNode.gain.setValueAtTime(0.0001, noteStart);
        gainNode.gain.exponentialRampToValueAtTime(0.2, noteStart + 0.01);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, noteEnd);

        oscillator.connect(gainNode);
        gainNode.connect(context.destination);

        oscillator.start(noteStart);
        oscillator.stop(noteEnd);
      });
    } catch (error) {
      // Sound is optional - never let audio break the quiz
    }
  }


  // Create highlightCorrectAnswer() method
  // Find the button with correct answer and add 'correct-reveal' class
  highlightCorrectAnswer() {
    document.querySelectorAll('.answer-btn').forEach((btn) => {
      if (
        btn.dataset.answer.toLowerCase() === this.correctAnswer.toLowerCase()
      ) {
        btn.classList.add('correct-reveal');
      }
    });
  }


  // Create getNextQuestion() method
  // 1. Call quiz.nextQuestion()
  // 2. If returns true: create new Question and display it
  // 3. If returns false: show results using quiz.endQuiz()
  //    Also add click listener to Play Again button
  getNextQuestion() {
    this.removeEventListeners();
    this.stopTimer();

    if (this.quiz.nextQuestion()) {
      const nextQuestion = new Question(this.quiz, this.container, this.onQuizEnd);
      nextQuestion.displayQuestion();
    } else {
      this.onQuizEnd();
    }
  }


  // Create animateQuestion(duration) method
  // 1. Wait for 1500ms (transition delay)
  // 2. Add 'exit' class to question card
  // 3. Wait for duration
  // 4. Call getNextQuestion()
  animateQuestion(duration = 400) {
    setTimeout(() => {
      const card = this.container.querySelector('.question-card');
      if (card) {
        card.classList.add('exit');
      }

      setTimeout(() => {
        this.getNextQuestion();
      }, duration);
    }, 1500);
  }

}
