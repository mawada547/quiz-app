/**
 * ============================================
 * MAIN ENTRY POINT (index.js)
 * ============================================
 * 
 * This file is the starting point of your application.
 * It handles:
 * - Getting DOM elements
 * - Form validation
 * - Starting the quiz
 * - Loading/error states
 * 
 * DOM ELEMENTS TO GET:
 * - quizOptionsForm: #quizOptions
 * - playerNameInput: #playerName
 * - categoryInput: #categoryMenu
 * - difficultyOptions: #difficultyOptions
 * - questionsNumber: #questionsNumber
 * - startQuizBtn: #startQuiz
 * - questionsContainer: .questions-container
 * 
 * FUNCTIONS TO IMPLEMENT:
 * - showLoading() - Display loading spinner
 * - hideLoading() - Remove loading spinner
 * - showError(message) - Display error card
 * - validateForm() - Check if form is valid
 * - showFormError(message) - Show error on form
 * - resetToStart() - Reset to initial state
 * - startQuiz() - Main function to start quiz
 */


import Quiz from './quiz.js';
import Question from './question.js';


// ============================================
// Get DOM Element References
// ============================================
const quizOptionsForm = document.getElementById('quizOptions');
const playerNameInput = document.getElementById('playerName');
const categoryInput = document.getElementById('categoryMenu');
const difficultyOptions = document.getElementById('difficultyOptions');
const questionsNumber = document.getElementById('questionsNumber');
const startQuizBtn = document.getElementById('startQuiz');
const questionsContainer = document.querySelector('.questions-container');


// ============================================
// Create variable to store current quiz
// ============================================
let currentQuiz = null;


// ============================================
// Create showLoading() function
// ============================================
// Set questionsContainer.innerHTML to loading HTML
// See index.html for the HTML structure
function showLoading() {
  questionsContainer.innerHTML = `
    <div class="loading-overlay">
      <div class="loading-spinner"></div>
      <p class="loading-text">Loading Questions...</p>
    </div>
  `;
}


// ============================================
// Create hideLoading() function
// ============================================
// Find and remove the loading overlay
function hideLoading() {
  const loadingOverlay = questionsContainer.querySelector('.loading-overlay');
  if (loadingOverlay) {
    loadingOverlay.remove();
  }
}


// ============================================
// Create showError(message) function
// ============================================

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


// ============================================
// Create validateForm() function
// ============================================
// Return object: { isValid: boolean, error: string | null }
// Check:
// 1. questionsNumber has a value
// 2. Value is >= 1 (minimum questions)
// 3. Value is <= 50 (maximum questions)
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


// ============================================
// Create showFormError(message) function
// ============================================
// Create error div with class 'form-error'
// Insert before the start button
// Remove after 3 seconds with fade effect
function showFormError(message) {
  // Remove any existing error message first
  const existingError = quizOptionsForm.querySelector('.form-error');
  if (existingError) {
    existingError.remove();
  }

  // Create the error element
  const errorElement = document.createElement('div');
  errorElement.classList.add('form-error');
  errorElement.textContent = message;

  // Insert before the start button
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


// ============================================
// Create resetToStart() function
// ============================================
// 1. Clear questionsContainer
// 2. Reset form values
// 3. Show the form (remove 'hidden' class)
// 4. Set currentQuiz = null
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

  // Use the default captured on page load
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
  // 1. Clear questionsContainer
  questionsContainer.innerHTML = '';

  // 2. Reset form values
  quizOptionsForm.reset();

  // 3. Reset the visible custom selects back to their defaults
  quizOptionsForm.querySelectorAll('.custom-select').forEach(resetCustomSelect);

  // 4. Show the form (remove 'hidden' class)
  quizOptionsForm.classList.remove('hidden');

  // 5. Set currentQuiz = null
  currentQuiz = null;
}


// ============================================
// Create onQuizEnd() callback
// ============================================
// Show the results screen generated by the Quiz class
// and wire up the existing Play Again button
function onQuizEnd() {
  questionsContainer.innerHTML = currentQuiz.endQuiz();

  const playAgainBtn = questionsContainer.querySelector('.btn-restart');
  if (playAgainBtn) {
    playAgainBtn.addEventListener('click', resetToStart);
  }
}


// ============================================
// Create async startQuiz() function
// ============================================
// This is the main function, called when Start button is clicked
//
// Steps:
// 1. Validate the form
// 2. If not valid, show error and return
// 3. Get form values:
//    - playerName (use 'Player' if empty)
//    - category
//    - difficulty
//    - numberOfQuestions
// 4. Create new Quiz instance
// 5. Hide the form (add 'hidden' class)
// 6. Show loading spinner
// 7. Try to fetch questions:
//    - await currentQuiz.getQuestions()
//    - Hide loading
//    - Check if questions exist
//    - Create first Question and display it
// 8. Catch any errors:
//    - Hide loading
//    - Show error message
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


// ============================================
// Add Event Listeners
// ============================================
// 1. startQuizBtn click -> call startQuiz()
// 2. questionsNumber keydown -> if Enter, call startQuiz()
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

