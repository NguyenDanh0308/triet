let quizQuestions = [];
let currentQuestionIndex = 0;
let selectedAnswers = {};
let gradedQuestions = {};

const startScreen = document.getElementById('startScreen');
const quizScreen = document.getElementById('quizScreen');
const resultScreen = document.getElementById('resultScreen');

const sourceSelect = document.getElementById('sourceSelect');
const countSelect = document.getElementById('countSelect');
const orderSelect = document.getElementById('orderSelect');

const questionCounter = document.getElementById('questionCounter');
const scoreCounter = document.getElementById('scoreCounter');
const progressBar = document.getElementById('progressBar');
const sourceBadge = document.getElementById('sourceBadge');
const questionNumber = document.getElementById('questionNumber');
const questionText = document.getElementById('questionText');
const optionList = document.getElementById('optionList');
const feedbackBox = document.getElementById('feedbackBox');
const checkButton = document.getElementById('checkButton');
const nextButton = document.getElementById('nextButton');

function startQuiz() {
  const selectedSource = sourceSelect.value;
  let questionList = [];

  for (let i = 0; i < window.questionBank.length; i++) {
    const question = window.questionBank[i];

    if (selectedSource === 'main' && question.source === 'Bộ chính') {
      questionList.push(question);
    }

    if (selectedSource === 'extra' && question.source === 'Bộ bổ sung') {
      questionList.push(question);
    }

    if (selectedSource === 'all') {
      questionList.push(question);
    }
  }

  if (orderSelect.value === 'random') {
    questionList.sort(function () {
      return Math.random() - 0.5;
    });
  }

  if (countSelect.value !== 'all') {
    questionList = questionList.slice(0, Number(countSelect.value));
  }

  quizQuestions = questionList;
  currentQuestionIndex = 0;
  selectedAnswers = {};
  gradedQuestions = {};

  startScreen.classList.add('hidden');
  resultScreen.classList.add('hidden');
  quizScreen.classList.remove('hidden');
  showQuestion();
}

function getScore() {
  let correct = 0;
  let graded = 0;

  for (let i = 0; i < quizQuestions.length; i++) {
    const question = quizQuestions[i];

    if (gradedQuestions[question.number] && question.answer !== null) {
      graded++;
      if (selectedAnswers[question.number] === question.answer) {
        correct++;
      }
    }
  }

  return { correct: correct, graded: graded };
}

function showQuestion() {
  const question = quizQuestions[currentQuestionIndex];
  const selectedAnswer = selectedAnswers[question.number] || '';
  const isGraded = gradedQuestions[question.number] === true;
  const score = getScore();

  questionCounter.textContent = 'CÂU ' + (currentQuestionIndex + 1) + ' / ' + quizQuestions.length;
  scoreCounter.textContent = 'Đúng ' + score.correct + ' câu';
  progressBar.style.width = ((currentQuestionIndex + 1) / quizQuestions.length * 100) + '%';
  sourceBadge.textContent = question.source === 'Bộ chính' ? 'BỘ CHÍNH · CÓ ĐÁP ÁN' : 'BỔ SUNG · CHƯA CÓ ĐÁP ÁN';
  questionNumber.textContent = 'Câu ' + question.number;
  questionText.textContent = question.question;

  optionList.innerHTML = '';

  for (let i = 0; i < question.options.length; i++) {
    const option = question.options[i];
    const button = document.createElement('button');
    const letter = document.createElement('span');
    const text = document.createElement('span');

    button.className = 'answer-option';
    letter.className = 'option-letter';
    letter.textContent = option.letter;
    text.textContent = option.text;
    button.appendChild(letter);
    button.appendChild(text);

    if (selectedAnswer === option.letter) {
      button.classList.add('selected');
    }

    if (isGraded && question.answer !== null && option.letter === question.answer) {
      button.classList.add('correct');
    }

    if (isGraded && question.answer !== null && selectedAnswer === option.letter && selectedAnswer !== question.answer) {
      button.classList.add('incorrect');
    }

    if (isGraded) {
      button.disabled = true;
    } else {
      button.addEventListener('click', function () {
        selectedAnswers[question.number] = option.letter;
        showQuestion();
      });
    }

    optionList.appendChild(button);
  }

  feedbackBox.className = 'feedback-box hidden';
  feedbackBox.textContent = '';

  if (isGraded) {
    showFeedback(question, selectedAnswer);
  }

  checkButton.classList.toggle('hidden', isGraded);
  checkButton.disabled = !selectedAnswer;
  nextButton.classList.toggle('hidden', !isGraded);
  nextButton.textContent = currentQuestionIndex === quizQuestions.length - 1 ? 'Xem kết quả →' : 'Câu tiếp theo →';
}

function showFeedback(question, selectedAnswer) {
  feedbackBox.classList.remove('hidden');

  if (question.answer === null) {
    feedbackBox.classList.add('neutral');
    feedbackBox.textContent = 'Tài liệu bổ sung chưa đánh dấu đáp án đúng. Câu này vẫn dùng để luyện tập nhưng không được tính điểm.';
    return;
  }

  if (selectedAnswer === question.answer) {
    feedbackBox.classList.add('good');
    feedbackBox.textContent = 'Chính xác! Bạn đã chọn đáp án ' + question.answer + '.';
  } else {
    feedbackBox.classList.add('bad');
    feedbackBox.textContent = 'Chưa chính xác. Đáp án đúng theo phần tô vàng trong tài liệu là ' + question.answer + '.';
  }
}

function checkAnswer() {
  const question = quizQuestions[currentQuestionIndex];
  if (!selectedAnswers[question.number]) {
    return;
  }

  gradedQuestions[question.number] = true;
  showQuestion();
}

function nextQuestion() {
  if (currentQuestionIndex < quizQuestions.length - 1) {
    currentQuestionIndex++;
    showQuestion();
  } else {
    showResult();
  }
}

function showResult() {
  const score = getScore();
  let wrong = 0;
  let ungraded = 0;
  let reviewHtml = '';

  for (let i = 0; i < quizQuestions.length; i++) {
    const question = quizQuestions[i];
    const selected = selectedAnswers[question.number];

    if (question.answer === null) {
      ungraded++;
      reviewHtml += '<div class="review-item ungraded"><strong>Câu ' + question.number + ' · Chưa có đáp án trong tài liệu</strong><p>Bạn đã chọn: ' + selected + '</p></div>';
    } else if (selected !== question.answer) {
      wrong++;
      reviewHtml += '<div class="review-item wrong"><strong>Câu ' + question.number + '</strong><p>Bạn chọn: ' + selected + ' · Đáp án đúng: ' + question.answer + '</p><p>' + escapeHtml(question.question) + '</p></div>';
    }
  }

  document.getElementById('finalScore').textContent = score.correct + '/' + score.graded;
  document.getElementById('correctCount').textContent = score.correct;
  document.getElementById('wrongCount').textContent = wrong;
  document.getElementById('ungradedCount').textContent = ungraded;

  const resultMessage = document.getElementById('resultMessage');
  if (score.graded === 0) {
    resultMessage.textContent = 'Bài này chỉ gồm câu bổ sung chưa có đáp án đánh dấu, nên web không thể tính điểm. Bạn có thể dùng để tự ôn nội dung.';
  } else {
    resultMessage.textContent = 'Điểm được tính trên ' + score.graded + ' câu có đáp án trong tài liệu. Các câu bổ sung chưa có đáp án được tách riêng, không ảnh hưởng kết quả.';
  }

  const reviewList = document.getElementById('reviewList');
  if (reviewHtml === '') {
    reviewList.innerHTML = '<div class="review-item"><strong>Tốt lắm!</strong><p>Bạn không có câu sai trong phần câu hỏi có đáp án.</p></div>';
  } else {
    reviewList.innerHTML = '<h3>Những câu cần xem lại</h3>' + reviewHtml;
  }

  quizScreen.classList.add('hidden');
  resultScreen.classList.remove('hidden');
}

function escapeHtml(value) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
}

function exitQuiz() {
  quizScreen.classList.add('hidden');
  resultScreen.classList.add('hidden');
  startScreen.classList.remove('hidden');
}

document.getElementById('startButton').addEventListener('click', startQuiz);
checkButton.addEventListener('click', checkAnswer);
nextButton.addEventListener('click', nextQuestion);
document.getElementById('exitButton').addEventListener('click', exitQuiz);
document.getElementById('restartButton').addEventListener('click', exitQuiz);
