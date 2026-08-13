/**
 * ============================================
 * MAIN ENTRY POINT (index.js)
 * ============================================
 *
 * Starting point of the application.
 * Handles DOM references, form validation, loading/error states
 * and the main quiz start/reset flow.
 *
 * DOM ELEMENTS:
 * - quizOptionsForm: #quizOptions
 * - playerNameInput: #playerName
 * - categoryInput: #categoryMenu
 * - difficultyOptions: #difficultyOptions
 * - questionsNumber: #questionsNumber
 * - startQuizBtn: #startQuiz
 * - questionsContainer: .questions-container
 */

import Quiz from './quiz.js';
import Question from './question.js';

const quizOptionsForm = document.getElementById('quizOptions');
const playerNameInput = document.getElementById('playerName');
const categoryInput = document.getElementById('categoryMenu');
const difficultyOptions = document.getElementById('difficultyOptions');
const questionsNumber = document.getElementById('questionsNumber');
const startQuizBtn = document.getElementById('startQuiz');
const questionsContainer = document.querySelector('.questions-container');

let currentQuiz = null;

function showLoading() {
  questionsContainer.innerHTML = `
    <div class="loading-overlay">
      <div class="loading-spinner"></div>
      <p class="loading-text">Loading Questions...</p>
    </div>
  `;
}

function hideLoading() {
  const loadingOverlay = questionsContainer.querySelector('.loading-overlay');
  if (loadingOverlay) {
    loadingOverlay.remove();
  }
}

function showError(message) {
  questionsContainer.innerHTML = `
    <div class="game-card error-card">
      <div class="error-icon">
        <i class="fa-solid fa-triangle-exclamation"></i>
      </div>
      <h3 class="error-title">Oops! Something went wrong</h3>
      <p class="error-message">${message}</p>
      <button class="btn-play retry-btn">
        <i class="fa-solid fa-rotate-right"></i> Try Again
      </button>
    </div>
  `;

  const retryBtn = questionsContainer.querySelector('.retry-btn');
  if (retryBtn) {
    retryBtn.addEventListener('click', resetToStart);
  }
}

function validateForm() {
  const value = questionsNumber.value.trim();

  if (!value) {
    return { isValid: false, error: 'Please enter the number of questions.' };
  }

  const number = Number(value);

  if (number < 1) {
    return { isValid: false, error: 'Number of questions must be at least 1.' };
  }

  if (number > 50) {
    return { isValid: false, error: 'Number of questions cannot exceed 50.' };
  }

  return { isValid: true, error: null };
}

function showFormError(message) {
  const existingError = quizOptionsForm.querySelector('.form-error');
  if (existingError) {
    existingError.remove();
  }

  const errorElement = document.createElement('div');
  errorElement.classList.add('form-error');
  errorElement.textContent = message;

  quizOptionsForm.insertBefore(errorElement, startQuizBtn);

  // Remove after 3 seconds with a fade-out effect
  setTimeout(() => {
    errorElement.style.transition = 'opacity 0.4s ease';
    errorElement.style.opacity = '0';

    setTimeout(() => {
      if (errorElement.parentNode) {
        errorElement.parentNode.removeChild(errorElement);
      }
    }, 400);
  }, 3000);
}

// Remember each custom select's original default BEFORE the user changes it,
// because ui-controls.js moves the 'selected' class to the chosen option
const customSelectDefaults = new Map();

quizOptionsForm.querySelectorAll('.custom-select').forEach((select) => {
  const options = select.querySelectorAll('.custom-select-option');
  const defaultOption =
    select.querySelector('.custom-select-option.selected') || options[0];

  customSelectDefaults.set(select, defaultOption);
});

function resetCustomSelect(select) {
  const trigger = select.querySelector('.custom-select-trigger');
  const textSpan = trigger.querySelector('.custom-select-text');
  const iconSpan = trigger.querySelector('.custom-select-icon');
  const hiddenInput = select.parentElement.querySelector('input[type="hidden"]');
  const options = select.querySelectorAll('.custom-select-option');

  const defaultOption = customSelectDefaults.get(select) || options[0];

  select.classList.remove('open');
  select.dataset.value = defaultOption.dataset.value;
  if (hiddenInput) hiddenInput.value = defaultOption.dataset.value;
  textSpan.textContent = defaultOption.textContent.trim();
  iconSpan.innerHTML = defaultOption.querySelector('i').outerHTML;

  options.forEach(o => o.classList.remove('selected'));
  defaultOption.classList.add('selected');
}

function resetToStart() {
  questionsContainer.innerHTML = '';
  quizOptionsForm.reset();
  quizOptionsForm.querySelectorAll('.custom-select').forEach(resetCustomSelect);
  quizOptionsForm.classList.remove('hidden');
  currentQuiz = null;
}

function onQuizEnd() {
  questionsContainer.innerHTML = currentQuiz.endQuiz();

  const playAgainBtn = questionsContainer.querySelector('.btn-restart');
  if (playAgainBtn) {
    playAgainBtn.addEventListener('click', resetToStart);
  }
}

async function startQuiz() {
  const validation = validateForm();

  if (!validation.isValid) {
    showFormError(validation.error);
    return;
  }

  const playerName = playerNameInput.value.trim() || 'Player';
  const category = categoryInput.value;
  const difficulty = difficultyOptions.value;
  const numberOfQuestions = Number(questionsNumber.value);

  currentQuiz = new Quiz(category, difficulty, numberOfQuestions, playerName);

  quizOptionsForm.classList.add('hidden');
  showLoading();

  try {
    await currentQuiz.getQuestions();
    hideLoading();

    if (!currentQuiz.questions || currentQuiz.questions.length === 0) {
      showError('No questions were found for these options. Please try again.');
      return;
    }

    const question = new Question(currentQuiz, questionsContainer, onQuizEnd);
    question.displayQuestion();
  } catch (error) {
    hideLoading();
    showError(error.message || 'Failed to load questions. Please try again.');
  }
}

startQuizBtn.addEventListener('click', (event) => {
  event.preventDefault();
  startQuiz();
});

questionsNumber.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    event.preventDefault();
    startQuiz();
  }
});
