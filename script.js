let quizQuestions = [];
let currentQuestionIndex = 0;
let selectedAnswers = {};
let gradedQuestions = {};
const STORAGE_KEY = 'trietQuizProgress_v2';

const startScreen = document.getElementById('startScreen');
const quizScreen = document.getElementById('quizScreen');
const resultScreen = document.getElementById('resultScreen');

const sourceSelect = document.getElementById('sourceSelect');
const countSelect = document.getElementById('countSelect');
const orderSelect = document.getElementById('orderSelect');
const startNumberInput = document.getElementById('startNumber');
const startNumberHint = document.getElementById('startNumberHint');

const savedProgressPanel = document.getElementById('savedProgressPanel');
const savedProgressTitle = document.getElementById('savedProgressTitle');
const savedProgressInfo = document.getElementById('savedProgressInfo');
const resumeButton = document.getElementById('resumeButton');
const clearProgressButton = document.getElementById('clearProgressButton');
const saveStatus = document.getElementById('saveStatus');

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

function getQuestionRange(source) {
  if (source === 'main') return { min: 1, max: 541 };
  if (source === 'extra') return { min: 542, max: 641 };
  return { min: 1, max: 641 };
}

function updateStartNumberRange() {
  const range = getQuestionRange(sourceSelect.value);
  startNumberInput.min = range.min;
  startNumberInput.max = range.max;

  const currentValue = Number(startNumberInput.value);
  if (!currentValue || currentValue < range.min || currentValue > range.max) {
    startNumberInput.value = range.min;
  }

  startNumberHint.textContent = 'Bạn có thể bắt đầu từ câu ' + range.min + ' đến câu ' + range.max + '.';
}

function getQuestionsForSource(source) {
  return window.questionBank.filter(function (question) {
    if (source === 'main') return question.source === 'Bộ chính';
    if (source === 'extra') return question.source === 'Bộ bổ sung';
    return true;
  });
}

function shuffleQuestions(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const randomIndex = Math.floor(Math.random() * (i + 1));
    const temp = list[i];
    list[i] = list[randomIndex];
    list[randomIndex] = temp;
  }
  return list;
}

function startQuiz() {
  const selectedSource = sourceSelect.value;
  const range = getQuestionRange(selectedSource);
  const startNumber = Number(startNumberInput.value);

  if (!Number.isInteger(startNumber) || startNumber < range.min || startNumber > range.max) {
    alert('Hãy nhập số câu từ ' + range.min + ' đến ' + range.max + '.');
    startNumberInput.focus();
    return;
  }

  let questionList = getQuestionsForSource(selectedSource);
  const startIndex = questionList.findIndex(function (question) {
    return question.number === startNumber;
  });

  if (startIndex === -1) {
    alert('Không tìm thấy câu ' + startNumber + ' trong bộ câu hỏi đã chọn.');
    return;
  }

  questionList = questionList.slice(startIndex);

  if (orderSelect.value === 'random' && questionList.length > 1) {
    const firstQuestion = questionList[0];
    const remainingQuestions = shuffleQuestions(questionList.slice(1));
    questionList = [firstQuestion].concat(remainingQuestions);
  }

  if (countSelect.value !== 'all') {
    questionList = questionList.slice(0, Number(countSelect.value));
  }

  if (questionList.length === 0) {
    alert('Không có câu hỏi nào phù hợp với lựa chọn này.');
    return;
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

function saveProgress(completed) {
  if (!quizQuestions.length) return;

  const progress = {
    source: sourceSelect.value,
    count: countSelect.value,
    order: orderSelect.value,
    startNumber: Number(startNumberInput.value),
    questionNumbers: quizQuestions.map(function (question) { return question.number; }),
    currentQuestionIndex: currentQuestionIndex,
    selectedAnswers: selectedAnswers,
    gradedQuestions: gradedQuestions,
    completed: completed === true,
    updatedAt: new Date().toISOString()
  };

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    if (saveStatus) saveStatus.textContent = 'Đã tự lưu tiến độ';
  } catch (error) {
    if (saveStatus) saveStatus.textContent = 'Không thể lưu trên trình duyệt này';
  }
}

function readSavedProgress() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : null;
  } catch (error) {
    return null;
  }
}

function renderSavedProgress() {
  const saved = readSavedProgress();

  if (!saved || !Array.isArray(saved.questionNumbers) || saved.questionNumbers.length === 0) {
    savedProgressPanel.classList.add('hidden');
    return;
  }

  const total = saved.questionNumbers.length;
  const answered = Object.keys(saved.selectedAnswers || {}).length;
  const currentNumber = saved.questionNumbers[Math.min(saved.currentQuestionIndex || 0, total - 1)];
  const updated = saved.updatedAt ? new Date(saved.updatedAt) : null;
  const timeText = updated && !Number.isNaN(updated.getTime())
    ? updated.toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })
    : '';

  savedProgressPanel.classList.remove('hidden');

  if (saved.completed) {
    savedProgressTitle.textContent = 'Bài luyện tập gần nhất đã hoàn thành';
    savedProgressInfo.textContent = 'Đã trả lời ' + answered + '/' + total + ' câu. Bạn có thể mở lại kết quả để xem các câu cần ôn. ' + (timeText ? 'Lưu lúc ' + timeText + '.' : '');
    resumeButton.textContent = 'Xem kết quả gần nhất';
  } else {
    savedProgressTitle.textContent = 'Bạn có một bài đang làm dở';
    savedProgressInfo.textContent = 'Đã chọn đáp án ' + answered + '/' + total + ' câu · Tiếp tục từ câu ' + currentNumber + '. ' + (timeText ? 'Lưu lúc ' + timeText + '.' : '');
    resumeButton.textContent = 'Tiếp tục làm bài →';
  }
}

function resumeQuiz() {
  const saved = readSavedProgress();
  if (!saved || !Array.isArray(saved.questionNumbers)) return;

  const questionMap = new Map(window.questionBank.map(function (question) {
    return [question.number, question];
  }));

  const restoredQuestions = saved.questionNumbers.map(function (number) {
    return questionMap.get(number);
  }).filter(Boolean);

  if (restoredQuestions.length === 0) {
    alert('Không tìm thấy dữ liệu câu hỏi đã lưu. Hãy bắt đầu bài mới.');
    return;
  }

  quizQuestions = restoredQuestions;
  currentQuestionIndex = Math.min(Math.max(Number(saved.currentQuestionIndex) || 0, 0), quizQuestions.length - 1);
  selectedAnswers = saved.selectedAnswers || {};
  gradedQuestions = saved.gradedQuestions || {};

  sourceSelect.value = saved.source || 'all';
  countSelect.value = saved.count || 'all';
  orderSelect.value = saved.order || 'sequence';
  startNumberInput.value = saved.startNumber || quizQuestions[0].number;
  updateStartNumberRange();

  startScreen.classList.add('hidden');
  if (saved.completed) {
    showResult();
  } else {
    resultScreen.classList.add('hidden');
    quizScreen.classList.remove('hidden');
    showQuestion();
  }
}

function clearSavedProgress() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    // Trình duyệt có thể chặn localStorage; không cần làm gì thêm.
  }
  renderSavedProgress();
}

function showQuestion() {
  const question = quizQuestions[currentQuestionIndex];
  if (!question) return;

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

  saveProgress(false);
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
  if (!question || !selectedAnswers[question.number]) return;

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
  saveProgress(true);
  const score = getScore();
  let wrong = 0;
  let ungraded = 0;
  let reviewHtml = '';

  for (let i = 0; i < quizQuestions.length; i++) {
    const question = quizQuestions[i];
    const selected = selectedAnswers[question.number];

    if (question.answer === null) {
      ungraded++;
      reviewHtml += '<div class="review-item ungraded"><strong>Câu ' + question.number + ' · Chưa có đáp án trong tài liệu</strong><p>Bạn đã chọn: ' + (selected || 'Chưa chọn') + '</p></div>';
    } else if (selected !== question.answer) {
      wrong++;
      reviewHtml += '<div class="review-item wrong"><strong>Câu ' + question.number + '</strong><p>Bạn chọn: ' + (selected || 'Chưa chọn') + ' · Đáp án đúng: ' + question.answer + '</p><p>' + escapeHtml(question.question) + '</p></div>';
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
  renderSavedProgress();
}

function escapeHtml(value) {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
}

function exitQuiz() {
  if (quizQuestions.length && !resultScreen.classList.contains('hidden')) {
    // Bài đã hoàn thành nên giữ nguyên kết quả đã lưu.
  } else if (quizQuestions.length) {
    saveProgress(false);
  }

  quizScreen.classList.add('hidden');
  resultScreen.classList.add('hidden');
  startScreen.classList.remove('hidden');
  renderSavedProgress();
}

sourceSelect.addEventListener('change', updateStartNumberRange);
document.getElementById('startButton').addEventListener('click', startQuiz);
resumeButton.addEventListener('click', resumeQuiz);
clearProgressButton.addEventListener('click', clearSavedProgress);
checkButton.addEventListener('click', checkAnswer);
nextButton.addEventListener('click', nextQuestion);
document.getElementById('exitButton').addEventListener('click', exitQuiz);
document.getElementById('restartButton').addEventListener('click', exitQuiz);

updateStartNumberRange();
renderSavedProgress();
