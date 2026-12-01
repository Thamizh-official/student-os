/*
  =========================================
  StudentOS.ai - Core Javascript Engine
  =========================================
*/

// 1. GLOBAL STATE DATA & INITIALIZATION
let appState = {
  activeTab: 'dashboard',
  tasks: [],
  studyPlanner: null, // Stores active study plan
  decks: [],          // Stores flashcard decks
  grades: [],         // Stores course grade items
  focusLogs: [],      // Logs completed focus sessions
  focusTimeTotal: 0,  // Minutes
  notes: [],          // Notes list (with text and canvas sketch)
  activeNoteId: null,
  activeDeckId: null,
  activeCardIndex: 0
};

// Web Audio API context for synthesized ambient sounds
let audioCtx = null;
let currentAmbientSound = null;
let ambientNodes = {}; // Holds references to running audio nodes

// Timer variables
let timerInterval = null;
let timerMode = 'work'; // work, short, long
let timerSecondsRemaining = 25 * 60;
let timerTotalDuration = 25 * 60;
let isTimerRunning = false;

// DOM loaded event
document.addEventListener('DOMContentLoaded', () => {
  loadDataFromStorage();
  initApp();
});

function initApp() {
  // Initialize Lucide Icons
  lucide.createIcons();
  
  // Set current date
  const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
  document.getElementById('current-date').innerText = new Date().toLocaleDateString('en-US', options);

  // Set up tab switching listeners
  const menuButtons = document.querySelectorAll('.sidebar-menu .menu-item');
  menuButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const tabName = btn.getAttribute('data-tab');
      switchTab(tabName);
    });
  });

  // Load dashboards & components
  renderDashboard();
  renderTasks();
  renderDecksList();
  renderGradesTable();
  renderGPAChart();
  renderNotesList();
  updateTimerDisplay();

  // Resize handler for notes sketchpad
  window.addEventListener('resize', setupSketchpadCanvas);
}

// 2. PERSISTENCE LAYER (LOCALSTORAGE MANAGER)
function loadDataFromStorage() {
  try {
    const data = localStorage.getItem('StudentOS_Data');
    if (data) {
      const parsed = JSON.parse(data);
      appState = { ...appState, ...parsed };
    } else {
      // Load seed data on first load to give the user a good experience
      loadSeedData();
    }
  } catch (e) {
    console.error('Error loading data from localStorage', e);
  }
}

function saveDataToStorage() {
  try {
    localStorage.setItem('StudentOS_Data', JSON.stringify({
      tasks: appState.tasks,
      studyPlanner: appState.studyPlanner,
      decks: appState.decks,
      grades: appState.grades,
      focusLogs: appState.focusLogs,
      focusTimeTotal: appState.focusTimeTotal,
      notes: appState.notes
    }));
  } catch (e) {
    console.error('Error saving data to localStorage', e);
    // Quota Exceeded error handling
    if (e.name === 'QuotaExceededError' || e.code === 22 || e.code === 1014) {
      alert('Local storage limit exceeded! To prevent losing data, please delete old note sketches or completed tasks.');
    }
  }
}

function loadSeedData() {
  appState.tasks = [
    { id: '1', title: 'Complete Math Assignment Chapter 3', subject: 'Math', priority: 'High', date: '2026-07-05', status: 'todo' },
    { id: '2', title: 'Read Physics Chapter 5 Summary', subject: 'Physics', priority: 'Medium', date: '2026-07-03', status: 'progress' },
    { id: '3', title: 'Revise Chemistry Equations', subject: 'Chemistry', priority: 'Low', date: '2026-07-02', status: 'done' }
  ];
  appState.decks = [
    {
      id: 'd1',
      name: 'Biology: Cell Biology',
      desc: 'Important structures and their major roles in cells',
      cards: [
        { front: 'What is the powerhouse of the cell?', back: 'Mitochondria. It generates most of the chemical energy needed to power the cell\'s biochemical reactions.' },
        { front: 'What is the main role of the Ribosomes?', back: 'Ribosomes are responsible for protein synthesis by translating genetic instructions from mRNA.' },
        { front: 'What organelle holds genetic material?', back: 'The Nucleus. It stores DNA and acts as the cell\'s control center.' }
      ]
    }
  ];
  appState.grades = [
    { id: 'g1', subject: 'Calculus I', grade: 'A+', credits: 4, points: 4.0, semester: 'Sem 1' },
    { id: 'g2', subject: 'Physics Mechanics', grade: 'A-', credits: 3, points: 3.7, semester: 'Sem 1' },
    { id: 'g3', subject: 'Inorganic Chemistry', grade: 'B+', credits: 3, points: 3.3, semester: 'Sem 1' }
  ];
  appState.notes = [
    {
      id: 'n1',
      title: 'Study Tips & Strategies',
      content: '<div><b>How to Study Effectively:</b></div><ul><li>Use active recall and flashcards.</li><li>Practice spacing out study intervals (Spaced Repetition).</li><li>Study for 25 minutes using Pomodoro, then take a 5-minute break.</li></ul>',
      mode: 'text',
      sketchData: null,
      updatedAt: new Date().toISOString()
    }
  ];
  appState.focusTimeTotal = 25; // Pre-load 25 minutes
  appState.focusLogs = [
    { time: '07:30 AM', duration: '25 min', type: 'Focus Session' }
  ];
  saveDataToStorage();
}

// 3. NAVIGATION CONTROLLER (SPA TAB SWITCHING)
function switchTab(tabId) {
  // Update state
  appState.activeTab = tabId;

  // Toggle active pane classes
  const panes = document.querySelectorAll('.view-pane');
  panes.forEach(pane => pane.classList.remove('active'));
  
  const targetPane = document.getElementById(`${tabId}-view`);
  if (targetPane) {
    targetPane.classList.add('active');
  }

  // Toggle menu buttons
  const menuButtons = document.querySelectorAll('.sidebar-menu .menu-item');
  menuButtons.forEach(btn => {
    btn.classList.remove('active');
    if (btn.getAttribute('data-tab') === tabId) {
      btn.classList.add('active');
    }
  });

  // Update Page Title
  const titles = {
    dashboard: 'Dashboard Overview',
    tutor: 'AI Academic Tutor',
    planner: 'AI Study Planner',
    tasks: 'Task & Kanban Board',
    flashcards: 'Flashcards & Active Review',
    gpa: 'GPA & Grade Tracker',
    focus: 'Productivity Focus Hub',
    notes: 'Notes Workspace & Sketchpad'
  };
  document.getElementById('page-title').innerText = titles[tabId] || 'Workspace';

  // Perform any component specific re-render/initializations
  if (tabId === 'dashboard') {
    renderDashboard();
  } else if (tabId === 'gpa') {
    renderGradesTable();
    renderGPAChart();
  } else if (tabId === 'notes') {
    setupSketchpadCanvas();
  }

  // Refresh icons
  lucide.createIcons();
}

// 4. COMPONENT: DASHBOARD VIEW RENDERER
function renderDashboard() {
  // Stats
  const totalTasks = appState.tasks.length;
  const completedTasks = appState.tasks.filter(t => t.status === 'done').length;
  document.getElementById('stat-tasks').innerText = `${completedTasks} / ${totalTasks}`;

  const focusHrs = (appState.focusTimeTotal / 60).toFixed(1);
  document.getElementById('stat-focus').innerText = `${focusHrs} hrs`;

  const cumulativeGPA = calculateCumulativeGPA();
  document.getElementById('stat-gpa').innerText = cumulativeGPA;
  document.getElementById('cumulative-gpa-val').innerText = cumulativeGPA;

  // Streak simulation based on focus logs
  const streak = appState.focusLogs.length > 0 ? '2 Days' : '1 Day';
  document.getElementById('stat-streak').innerText = streak;

  // Update hero subtext
  const pendingCount = appState.tasks.filter(t => t.status !== 'done').length;
  document.getElementById('dash-pending-tasks-count').innerText = pendingCount;

  // Quick tasks list (load top 3 pending tasks)
  const quickList = document.getElementById('quick-tasks-list');
  const pendingTasks = appState.tasks.filter(t => t.status !== 'done').slice(0, 3);
  
  if (pendingTasks.length === 0) {
    quickList.innerHTML = '<li class="empty-state-msg">No pending tasks! Add some on the Task Board.</li>';
  } else {
    quickList.innerHTML = pendingTasks.map(task => `
      <li class="quick-task-item">
        <div class="quick-task-left">
          <div class="task-checkbox" onclick="toggleTaskStatusDirect('${task.id}')">
            <i data-lucide="circle" style="width: 14px; height: 14px;"></i>
          </div>
          <span class="quick-task-title">${task.title}</span>
        </div>
        <span class="priority-tag ${task.priority.toLowerCase()}">${task.priority}</span>
      </li>
    `).join('');
  }

  // Render Schedule Timeline
  const timeline = document.getElementById('dash-schedule-timeline');
  if (appState.studyPlanner && appState.studyPlanner.days && appState.studyPlanner.days.length > 0) {
    const todayPlan = appState.studyPlanner.days[0]; // Display first day of study plan
    const slots = todayPlan.slots;
    timeline.innerHTML = slots.map(slot => `
      <div class="timeline-item">
        <div class="timeline-time">${slot.time}</div>
        <div class="timeline-dot"></div>
        <div class="timeline-content">
          <h4>${slot.topic}</h4>
          <p>${appState.studyPlanner.board} Curriculum Schedule</p>
        </div>
      </div>
    `).join('');
  } else {
    timeline.innerHTML = `
      <div class="empty-state-msg">
        No active study plan.
        <br>
        <button class="btn btn-outline btn-sm" style="margin-top: 10px;" onclick="switchTab('planner')">Create One Now</button>
      </div>
    `;
  }

  lucide.createIcons();
}

function toggleTaskStatusDirect(taskId) {
  const index = appState.tasks.findIndex(t => t.id === taskId);
  if (index !== -1) {
    appState.tasks[index].status = 'done';
    saveDataToStorage();
    renderDashboard();
    renderTasks();
  }
}

// 5. COMPONENT: STUDY PLANNER (AI SIMULATED ENGINE)
function generateStudyPlan(event) {
  event.preventDefault();
  
  const board = document.getElementById('planner-board').value;
  const subjectsStr = document.getElementById('planner-subjects').value;
  const hours = parseInt(document.getElementById('planner-hours').value);
  const difficulty = document.getElementById('planner-difficulty').value;
  const timeframe = document.getElementById('planner-timeline').value;

  const subjects = subjectsStr.split(',').map(s => s.trim()).filter(s => s.length > 0);
  if (subjects.length === 0) return;

  // Dynamic creation based on inputs to simulate academic schedules
  const daysList = timeframe === 'weekly' ? ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] : ['Today\'s Sprint'];
  const generatedDays = [];

  daysList.forEach((day, dayIndex) => {
    const slots = [];
    // Generate study blocks based on hours per day input
    if (hours >= 1) {
      slots.push({
        time: '09:00 AM - 10:30 AM',
        topic: `Focus Block: ${subjects[dayIndex % subjects.length]} - Fundamental Theories (${difficulty} Mode)`
      });
    }
    if (hours >= 3) {
      slots.push({
        time: '11:00 AM - 12:30 PM',
        topic: `Active Recall: ${subjects[(dayIndex + 1) % subjects.length]} - Practice Exercises & Problems`
      });
    }
    if (hours >= 5) {
      slots.push({
        time: '02:00 PM - 03:30 PM',
        topic: `Revision Session: ${subjects[(dayIndex + 2) % subjects.length]} - Reviewing past concepts`
      });
    }
    if (hours >= 6) {
      slots.push({
        time: '04:00 PM - 05:00 PM',
        topic: 'Exam Board Test: Reviewing sample questions & solutions'
      });
    }

    generatedDays.push({
      dayName: day,
      slots: slots
    });
  });

  appState.studyPlanner = {
    board: board,
    subjects: subjects,
    hours: hours,
    difficulty: difficulty,
    timeframe: timeframe,
    days: generatedDays
  };

  saveDataToStorage();
  renderStudyPlan();
}

function renderStudyPlan() {
  const container = document.getElementById('planner-output');
  const clearBtn = document.getElementById('clear-schedule-btn');

  if (!appState.studyPlanner) {
    container.innerHTML = `
      <div class="planner-empty-state">
        <div class="huge-icon"><i data-lucide="sparkles"></i></div>
        <h4>No Active Study Plan</h4>
        <p>Enter your subjects and click "Generate Plan" to construct your personalized academic path using AI-structured models.</p>
      </div>
    `;
    clearBtn.style.display = 'none';
    lucide.createIcons();
    return;
  }

  clearBtn.style.display = 'inline-flex';

  let htmlContent = `
    <div class="planner-plan">
      <div class="plan-header-meta">
        <div>
          <strong>Curriculum:</strong> ${appState.studyPlanner.board} | 
          <strong>Daily Target:</strong> ${appState.studyPlanner.hours} hours | 
          <strong>Level:</strong> ${appState.studyPlanner.difficulty}
        </div>
      </div>
  `;

  appState.studyPlanner.days.forEach((day, dayIdx) => {
    htmlContent += `
      <div class="plan-day-card">
        <div class="plan-day-title">${day.dayName}</div>
        <div class="plan-day-slots">
    `;

    day.slots.forEach((slot, slotIdx) => {
      const isDone = slot.done ? 'done' : '';
      const checkIcon = slot.done ? 'check' : 'circle';
      htmlContent += `
        <div class="plan-slot">
          <span class="slot-time"><i data-lucide="clock" style="width:12px; height:12px; display:inline-block; margin-right:4px;"></i> ${slot.time}</span>
          <span class="slot-topic">${slot.topic}</span>
          <button class="slot-status-btn ${isDone}" onclick="toggleSlotDone(${dayIdx}, ${slotIdx})">
            <i data-lucide="${checkIcon}"></i>
          </button>
        </div>
      `;
    });

    htmlContent += `
        </div>
      </div>
    `;
  });

  htmlContent += `</div>`;
  container.innerHTML = htmlContent;
  lucide.createIcons();
}

function toggleSlotDone(dayIdx, slotIdx) {
  if (appState.studyPlanner && appState.studyPlanner.days[dayIdx]) {
    const slot = appState.studyPlanner.days[dayIdx].slots[slotIdx];
    slot.done = !slot.done;
    saveDataToStorage();
    renderStudyPlan();
    renderDashboard();
  }
}

function clearStudyPlan() {
  appState.studyPlanner = null;
  saveDataToStorage();
  renderStudyPlan();
  renderDashboard();
}

// 6. COMPONENT: KANBAN TASK BOARD
function addNewTask(event) {
  event.preventDefault();
  
  const title = document.getElementById('task-title').value;
  const subject = document.getElementById('task-subject').value;
  const priority = document.getElementById('task-priority').value;
  const date = document.getElementById('task-date').value;

  const newTask = {
    id: Date.now().toString(),
    title: title,
    subject: subject,
    priority: priority,
    date: date,
    status: 'todo'
  };

  appState.tasks.push(newTask);
  saveDataToStorage();
  
  // Reset Form
  document.getElementById('task-title').value = '';
  document.getElementById('task-subject').selectedIndex = 0;
  document.getElementById('task-priority').value = 'Medium';
  document.getElementById('task-date').value = '';

  renderTasks();
  renderDashboard();
}

function renderTasks() {
  const todoContainer = document.getElementById('todo-items');
  const progressContainer = document.getElementById('progress-items');
  const doneContainer = document.getElementById('done-items');

  let todoHTML = '';
  let progressHTML = '';
  let doneHTML = '';

  let counts = { todo: 0, progress: 0, done: 0 };

  appState.tasks.forEach(task => {
    counts[task.status]++;
    const cardHTML = `
      <div class="kanban-card" draggable="true" ondragstart="dragTask(event, '${task.id}')">
        <div class="card-header-tags">
          <span class="subject-tag">${task.subject}</span>
          <span class="priority-tag ${task.priority.toLowerCase()}">${task.priority}</span>
        </div>
        <div class="card-title">${task.title}</div>
        <div class="card-footer">
          <span class="card-date"><i data-lucide="calendar"></i> ${task.date}</span>
          <div class="card-actions">
            ${task.status !== 'todo' ? `<button class="action-icon-btn" onclick="moveTask('${task.id}', 'prev')"><i data-lucide="chevron-left"></i></button>` : ''}
            ${task.status !== 'done' ? `<button class="action-icon-btn" onclick="moveTask('${task.id}', 'next')"><i data-lucide="chevron-right"></i></button>` : ''}
            <button class="action-icon-btn delete" onclick="deleteTask('${task.id}')"><i data-lucide="trash-2"></i></button>
          </div>
        </div>
      </div>
    `;

    if (task.status === 'todo') todoHTML += cardHTML;
    else if (task.status === 'progress') progressHTML += cardHTML;
    else if (task.status === 'done') doneHTML += cardHTML;
  });

  // Handle empty states inside columns
  todoContainer.innerHTML = todoHTML || '<p class="empty-state-msg">No tasks.</p>';
  progressContainer.innerHTML = progressHTML || '<p class="empty-state-msg">No tasks in progress.</p>';
  doneContainer.innerHTML = doneHTML || '<p class="empty-state-msg">No completed tasks.</p>';

  // Update counts
  document.getElementById('count-todo').innerText = counts.todo;
  document.getElementById('count-progress').innerText = counts.progress;
  document.getElementById('count-done').innerText = counts.done;

  lucide.createIcons();
}

function moveTask(taskId, direction) {
  const index = appState.tasks.findIndex(t => t.id === taskId);
  if (index !== -1) {
    const currentStatus = appState.tasks[index].status;
    let newStatus = currentStatus;

    if (direction === 'next') {
      if (currentStatus === 'todo') newStatus = 'progress';
      else if (currentStatus === 'progress') newStatus = 'done';
    } else if (direction === 'prev') {
      if (currentStatus === 'progress') newStatus = 'todo';
      else if (currentStatus === 'done') newStatus = 'progress';
    }

    appState.tasks[index].status = newStatus;
    saveDataToStorage();
    renderTasks();
    renderDashboard();
  }
}

function deleteTask(taskId) {
  appState.tasks = appState.tasks.filter(t => t.id !== taskId);
  saveDataToStorage();
  renderTasks();
  renderDashboard();
}

// Drag & drop logic
function dragTask(event, taskId) {
  event.dataTransfer.setData('text/plain', taskId);
}

// Enable drop triggers
const columns = document.querySelectorAll('.kanban-col');
columns.forEach(col => {
  col.addEventListener('dragover', e => {
    e.preventDefault();
  });
  col.addEventListener('drop', e => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData('text/plain');
    const colId = col.getAttribute('id');
    let status = 'todo';
    if (colId === 'col-progress') status = 'progress';
    if (colId === 'col-done') status = 'done';

    const index = appState.tasks.findIndex(t => t.id === taskId);
    if (index !== -1) {
      appState.tasks[index].status = status;
      saveDataToStorage();
      renderTasks();
      renderDashboard();
    }
  });
});

// 7. COMPONENT: FLASHCARDS & QUIZ ENGINE
function showNewDeckModal() {
  document.getElementById('deck-modal').style.display = 'flex';
}

function closeDeckModal() {
  document.getElementById('deck-modal').style.display = 'none';
  document.getElementById('deck-name').value = '';
  document.getElementById('deck-desc').value = '';
}

function createDeck(event) {
  event.preventDefault();
  const name = document.getElementById('deck-name').value;
  const desc = document.getElementById('deck-desc').value;

  const newDeck = {
    id: 'deck_' + Date.now(),
    name: name,
    desc: desc,
    cards: []
  };

  appState.decks.push(newDeck);
  saveDataToStorage();
  closeDeckModal();
  renderDecksList();
}

function renderDecksList() {
  const container = document.getElementById('decks-container');
  if (appState.decks.length === 0) {
    container.innerHTML = '<p class="empty-state-msg">No study decks created yet.</p>';
    return;
  }

  container.innerHTML = appState.decks.map(deck => {
    const activeClass = appState.activeDeckId === deck.id ? 'active' : '';
    return `
      <div class="deck-card ${activeClass}" onclick="selectDeck('${deck.id}')">
        <h4>${deck.name}</h4>
        <p>${deck.desc || 'No description'}</p>
        <span class="card-count">${deck.cards.length} flashcards</span>
      </div>
    `;
  }).join('');
}

function selectDeck(deckId) {
  appState.activeDeckId = deckId;
  appState.activeCardIndex = 0;
  
  // Re-render deck list to highlight active
  renderDecksList();

  const deck = appState.decks.find(d => d.id === deckId);
  const sessionContainer = document.getElementById('study-session-container');

  if (!deck) {
    sessionContainer.innerHTML = '<p class="empty-state-msg">Error loading deck.</p>';
    return;
  }

  renderStudySessionPane(deck);
}

function renderStudySessionPane(deck) {
  const sessionContainer = document.getElementById('study-session-container');
  
  if (deck.cards.length === 0) {
    sessionContainer.innerHTML = `
      <div class="session-header">
        <h3>${deck.name}</h3>
        <div class="session-deck-actions">
          <button class="btn btn-primary btn-sm" onclick="showNewCardModal()"><i data-lucide="plus"></i> Add Card</button>
          <button class="btn btn-danger btn-sm" onclick="deleteDeck('${deck.id}')"><i data-lucide="trash"></i> Delete Deck</button>
        </div>
      </div>
      <div class="session-empty-state">
        <div class="huge-icon"><i data-lucide="book-open"></i></div>
        <h4>Deck is Empty</h4>
        <p>There are no cards in this study deck yet. Add some cards to start studying!</p>
      </div>
    `;
    lucide.createIcons();
    return;
  }

  // Active flashcard layout
  const currentCard = deck.cards[appState.activeCardIndex];
  const totalCards = deck.cards.length;
  const progressPercent = ((appState.activeCardIndex + 1) / totalCards) * 100;

  sessionContainer.innerHTML = `
    <div class="session-header">
      <div>
        <h3>${deck.name}</h3>
        <p>${deck.desc || ''}</p>
      </div>
      <div class="session-deck-actions">
        <button class="btn btn-outline btn-sm" onclick="showNewCardModal()"><i data-lucide="plus"></i> Add Card</button>
        <button class="btn btn-outline btn-sm" onclick="startQuizMode()"><i data-lucide="award"></i> Take Quiz</button>
        <button class="btn btn-danger btn-sm" onclick="deleteDeck('${deck.id}')"><i data-lucide="trash"></i> Delete</button>
      </div>
    </div>

    <!-- Active Card Frame -->
    <div class="progress-bar-container">
      <div class="progress-bar-fill" style="width: ${progressPercent}%"></div>
    </div>
    <div style="font-size: 0.8rem; color: var(--text-muted);">Card ${appState.activeCardIndex + 1} of ${totalCards}</div>

    <div class="flashcard-arena" onclick="flipFlashcard()">
      <div class="flashcard-inner">
        <div class="card-front">
          <h3>${currentCard.front}</h3>
          <span class="card-hint">Click card to reveal answer</span>
        </div>
        <div class="card-back">
          <p>${currentCard.back}</p>
          <span class="card-hint">Click card to see question</span>
        </div>
      </div>
    </div>

    <div class="session-nav-controls">
      <button class="btn btn-secondary btn-sm" onclick="navigateCard(-1)"><i data-lucide="arrow-left"></i> Previous</button>
      <button class="btn btn-secondary btn-sm" onclick="navigateCard(1)">Next <i data-lucide="arrow-right"></i></button>
    </div>
  `;
  lucide.createIcons();
}

function flipFlashcard() {
  const cardElement = document.querySelector('.flashcard-arena');
  if (cardElement) {
    cardElement.classList.toggle('flipped');
  }
}

function navigateCard(direction) {
  const deck = appState.decks.find(d => d.id === appState.activeDeckId);
  if (!deck) return;

  let newIndex = appState.activeCardIndex + direction;
  if (newIndex >= 0 && newIndex < deck.cards.length) {
    appState.activeCardIndex = newIndex;
    renderStudySessionPane(deck);
  }
}

function showNewCardModal() {
  document.getElementById('card-modal').style.display = 'flex';
}

function closeCardModal() {
  document.getElementById('card-modal').style.display = 'none';
  document.getElementById('card-front').value = '';
  document.getElementById('card-back').value = '';
}

function addCardToDeck(event) {
  event.preventDefault();
  const front = document.getElementById('card-front').value;
  const back = document.getElementById('card-back').value;

  const deckIndex = appState.decks.findIndex(d => d.id === appState.activeDeckId);
  if (deckIndex !== -1) {
    appState.decks[deckIndex].cards.push({
      front: front,
      back: back
    });
    saveDataToStorage();
    closeCardModal();
    renderDecksList();
    selectDeck(appState.activeDeckId);
  }
}

function deleteDeck(deckId) {
  appState.decks = appState.decks.filter(d => d.id !== deckId);
  appState.activeDeckId = null;
  saveDataToStorage();
  renderDecksList();
  
  // Clear study session panel
  document.getElementById('study-session-container').innerHTML = `
    <div class="session-empty-state">
      <div class="huge-icon"><i data-lucide="book-open"></i></div>
      <h4>Select a Deck to Study</h4>
      <p>Choose a study deck from the left panel to begin flashcard review or interactive quiz modes.</p>
    </div>
  `;
  lucide.createIcons();
}

// 7.1 INTERACTIVE QUIZ MODE
let quizState = {
  active: false,
  questions: [],
  currentIndex: 0,
  score: 0,
  userSelectedAnswers: []
};

function startQuizMode() {
  const deck = appState.decks.find(d => d.id === appState.activeDeckId);
  if (!deck || deck.cards.length < 1) return;

  quizState.active = true;
  quizState.currentIndex = 0;
  quizState.score = 0;
  quizState.userSelectedAnswers = [];
  
  // Generate quiz questions (simulate multiple choice by selecting wrong answers from other cards)
  quizState.questions = deck.cards.map((card, idx) => {
    // Generate choices
    const wrongChoices = deck.cards
      .filter((c, i) => i !== idx)
      .map(c => c.back);
    
    // Shuffle choices
    let choices = [card.back, ...wrongChoices.slice(0, 3)];
    choices = choices.sort(() => Math.random() - 0.5);

    return {
      question: card.front,
      correctAnswer: card.back,
      choices: choices
    };
  });

  renderQuizScreen();
}

function renderQuizScreen() {
  const container = document.getElementById('study-session-container');
  const total = quizState.questions.length;
  const current = quizState.questions[quizState.currentIndex];
  const progress = ((quizState.currentIndex) / total) * 100;

  container.innerHTML = `
    <div class="session-header">
      <h3>Interactive Quiz Mode</h3>
      <button class="btn btn-outline btn-sm" onclick="selectDeck('${appState.activeDeckId}')">Exit Quiz</button>
    </div>

    <div class="progress-bar-container">
      <div class="progress-bar-fill" style="width: ${progress}%"></div>
    </div>
    <div style="font-size: 0.8rem; color: var(--text-muted); margin-bottom: 20px;">Question ${quizState.currentIndex + 1} of ${total}</div>

    <div class="glass-panel" style="width:100%; max-width: 500px; padding: 30px; text-align: center; margin-bottom: 20px;">
      <h3 style="font-size: 1.2rem; margin-bottom: 20px;">${current.question}</h3>
      <div style="display:flex; flex-direction:column; gap:12px; text-align:left;">
        ${current.choices.map((choice, idx) => `
          <button class="btn btn-outline" style="width:100%; justify-content:flex-start;" onclick="submitQuizAnswer('${choice.replace(/'/g, "\\'")}')">
            ${idx + 1}. ${choice}
          </button>
        `).join('')}
      </div>
    </div>
  `;
}

function submitQuizAnswer(selectedAnswer) {
  const current = quizState.questions[quizState.currentIndex];
  if (selectedAnswer === current.correctAnswer) {
    quizState.score++;
  }

  quizState.currentIndex++;
  if (quizState.currentIndex < quizState.questions.length) {
    renderQuizScreen();
  } else {
    renderQuizResults();
  }
}

function renderQuizResults() {
  const container = document.getElementById('study-session-container');
  const percent = Math.round((quizState.score / quizState.questions.length) * 100);

  container.innerHTML = `
    <div class="session-header">
      <h3>Quiz Completed!</h3>
    </div>
    <div class="glass-panel" style="width:100%; max-width: 480px; text-align: center; padding: 40px;">
      <div class="huge-icon"><i data-lucide="award"></i></div>
      <h2>Your Score: ${quizState.score} / ${quizState.questions.length}</h2>
      <p style="font-size: 1.1rem; margin: 12px 0 24px 0; color: var(--text-secondary);">You got <strong>${percent}%</strong> of the questions correct!</p>
      
      <div style="display:flex; gap:12px; justify-content:center;">
        <button class="btn btn-primary" onclick="startQuizMode()">Retake Quiz</button>
        <button class="btn btn-secondary" onclick="selectDeck('${appState.activeDeckId}')">Back to Deck</button>
      </div>
    </div>
  `;
  lucide.createIcons();
}

// 8. COMPONENT: GPA TRACKER
const gradePointsMap = {
  'A+': 4.0, 'A': 4.0, 'A-': 3.7,
  'B+': 3.3, 'B': 3.0, 'B-': 2.7,
  'C+': 2.3, 'C': 2.0,
  'D': 1.0, 'F': 0.0
};

function addNewCourse(event) {
  event.preventDefault();
  const subject = document.getElementById('gpa-subject').value;
  const grade = document.getElementById('gpa-grade').value;
  const credits = parseInt(document.getElementById('gpa-credits').value);
  const semester = document.getElementById('gpa-semester').value;

  const points = gradePointsMap[grade];
  const newCourse = {
    id: 'g_' + Date.now(),
    subject: subject,
    grade: grade,
    credits: credits,
    points: points,
    semester: semester
  };

  appState.grades.push(newCourse);
  saveDataToStorage();

  // Reset form inputs
  document.getElementById('gpa-subject').value = '';
  document.getElementById('gpa-grade').selectedIndex = 0;
  document.getElementById('gpa-credits').value = 3;

  renderGradesTable();
  renderGPAChart();
  renderDashboard();
}

function calculateCumulativeGPA() {
  let totalPoints = 0;
  let totalCredits = 0;

  appState.grades.forEach(g => {
    totalPoints += g.points * g.credits;
    totalCredits += g.credits;
  });

  return totalCredits > 0 ? (totalPoints / totalCredits).toFixed(2) : '0.00';
}

function renderGradesTable() {
  const tbody = document.getElementById('grades-table-body');
  
  if (appState.grades.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6" class="text-center empty-state-msg">No grades entered yet. Add courses on the left panel!</td>
      </tr>
    `;
    document.getElementById('cumulative-gpa-val').innerText = '0.00';
    document.getElementById('total-credits-val').innerText = '0';
    document.getElementById('total-courses-val').innerText = '0';
    return;
  }

  tbody.innerHTML = appState.grades.map(g => `
    <tr>
      <td><strong>${g.subject}</strong></td>
      <td>${g.semester}</td>
      <td>${g.credits} credits</td>
      <td><span class="priority-tag low">${g.grade}</span></td>
      <td>${g.points.toFixed(2)}</td>
      <td>
        <button class="action-icon-btn delete" onclick="deleteGrade('${g.id}')">
          <i data-lucide="trash-2" style="width:14px; height:14px;"></i>
        </button>
      </td>
    </tr>
  `).join('');

  // Update GPA Summary boxes
  document.getElementById('cumulative-gpa-val').innerText = calculateCumulativeGPA();
  
  const totalCredits = appState.grades.reduce((sum, g) => sum + g.credits, 0);
  document.getElementById('total-credits-val').innerText = totalCredits;
  document.getElementById('total-courses-val').innerText = appState.grades.length;

  lucide.createIcons();
}

function deleteGrade(gradeId) {
  appState.grades = appState.grades.filter(g => g.id !== gradeId);
  saveDataToStorage();
  renderGradesTable();
  renderGPAChart();
  renderDashboard();
}

// Chart.js initialization and updates
let gpaChartInstance = null;

function renderGPAChart() {
  const ctx = document.getElementById('gpa-chart');
  if (!ctx) return;

  // Group grades by semester to plot progress
  const semGPAMap = {};
  appState.grades.forEach(g => {
    if (!semGPAMap[g.semester]) {
      semGPAMap[g.semester] = { points: 0, credits: 0 };
    }
    semGPAMap[g.semester].points += g.points * g.credits;
    semGPAMap[g.semester].credits += g.credits;
  });

  const semesters = ['Sem 1', 'Sem 2', 'Sem 3', 'Sem 4'];
  const gpaData = semesters.map(sem => {
    const data = semGPAMap[sem];
    return data && data.credits > 0 ? parseFloat((data.points / data.credits).toFixed(2)) : null;
  });

  // Destroy old instance if exists
  if (gpaChartInstance) {
    gpaChartInstance.destroy();
  }

  // Create chart
  gpaChartInstance = new Chart(ctx, {
    type: 'line',
    data: {
      labels: semesters,
      datasets: [{
        label: 'GPA Tracker',
        data: gpaData,
        borderColor: '#8b5cf6',
        backgroundColor: 'rgba(139, 92, 246, 0.15)',
        borderWidth: 3,
        tension: 0.35,
        fill: true,
        pointBackgroundColor: '#ec4899',
        pointBorderColor: '#fff',
        pointRadius: 6,
        pointHoverRadius: 8
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: {
          min: 0,
          max: 4.0,
          ticks: {
            stepSize: 0.5,
            color: '#9ca3af'
          },
          grid: {
            color: 'rgba(255, 255, 255, 0.05)'
          }
        },
        x: {
          ticks: {
            color: '#9ca3af'
          },
          grid: {
            display: false
          }
        }
      },
      plugins: {
        legend: {
          display: false
        }
      }
    }
  });
}

// 9. COMPONENT: FOCUS HUB (TIMER & AMBIENT NOISE SYNTHESIS)
function setTimerMode(mode) {
  // mode = work, short, long
  timerMode = mode;
  const modesMap = {
    work: 25 * 60,
    short: 5 * 60,
    long: 15 * 60
  };
  timerTotalDuration = modesMap[mode];
  timerSecondsRemaining = timerTotalDuration;

  // Toggle active class in buttons
  const buttons = document.querySelectorAll('.timer-mode');
  buttons.forEach(btn => {
    btn.classList.remove('active');
    if (btn.innerText.toLowerCase() === mode || (mode === 'work' && btn.innerText.toLowerCase() === 'focus') || (mode === 'short' && btn.innerText.includes('Short')) || (mode === 'long' && btn.innerText.includes('Long'))) {
      btn.classList.add('active');
    }
  });

  updateTimerDisplay();
  if (isTimerRunning) {
    toggleTimer(); // pause
  }
}

function updateTimerDisplay() {
  const min = Math.floor(timerSecondsRemaining / 60);
  const sec = timerSecondsRemaining % 60;
  const displayStr = `${min.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
  document.getElementById('timer-display').innerText = displayStr;

  // Update Circular Progress
  const circle = document.getElementById('progress-circle');
  if (circle) {
    const totalOffset = 565.48; // Circumference of r=90 circle
    const percentRemaining = timerSecondsRemaining / timerTotalDuration;
    circle.style.strokeDashoffset = totalOffset - (percentRemaining * totalOffset);
  }
}

function toggleTimer() {
  const btnIcon = document.getElementById('play-pause-icon');
  
  if (isTimerRunning) {
    // Pause
    clearInterval(timerInterval);
    isTimerRunning = false;
    btnIcon.setAttribute('data-lucide', 'play');
  } else {
    // Start
    isTimerRunning = true;
    btnIcon.setAttribute('data-lucide', 'pause');
    
    timerInterval = setInterval(() => {
      timerSecondsRemaining--;
      updateTimerDisplay();

      if (timerSecondsRemaining <= 0) {
        clearInterval(timerInterval);
        isTimerRunning = false;
        btnIcon.setAttribute('data-lucide', 'play');
        handleTimerCompletion();
      }
    }, 1000);
  }
  lucide.createIcons();
}

function resetTimer() {
  clearInterval(timerInterval);
  isTimerRunning = false;
  timerSecondsRemaining = timerTotalDuration;
  document.getElementById('play-pause-icon').setAttribute('data-lucide', 'play');
  updateTimerDisplay();
  lucide.createIcons();
}

function handleTimerCompletion() {
  // Beep Sound
  playNotificationSound();

  if (timerMode === 'work') {
    // Log focus time
    const newLog = {
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      duration: '25 min',
      type: 'Focus Session'
    };
    appState.focusLogs.unshift(newLog);
    appState.focusTimeTotal += 25;
    saveDataToStorage();

    renderFocusLogs();
    renderDashboard();
    alert('Focus session complete! Time for a short break.');
    setTimerMode('short');
  } else {
    alert('Break over! Ready to focus?');
    setTimerMode('work');
  }
}

function renderFocusLogs() {
  const container = document.getElementById('focus-log');
  if (appState.focusLogs.length === 0) {
    container.innerHTML = '<li class="empty-state-msg">No focus sessions logged today.</li>';
    return;
  }

  container.innerHTML = appState.focusLogs.map(log => `
    <li class="focus-log-item">
      <span><i data-lucide="check" style="width:12px; height:12px; display:inline-block; margin-right:6px; color:var(--accent-cyan)"></i> Completed ${log.type}</span>
      <strong>${log.time} (${log.duration})</strong>
    </li>
  `).join('');
  lucide.createIcons();
}

function playNotificationSound() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime); // A5 note
    gain.gain.setValueAtTime(0.3, ctx.currentTime);
    
    osc.start();
    osc.stop(ctx.currentTime + 0.3);
  } catch(e) {
    console.error('AudioContext notification sound failed', e);
  }
}

// 9.1 WEB AUDIO API SYNTHESIZED NOISE GENERATOR (For relaxing studying atmosphere)
function toggleAmbientSound(track) {
  // Initialize context on first interaction
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }

  const btnElement = document.querySelector(`#track-${track} button`);

  if (currentAmbientSound === track) {
    // Stop current track
    stopAmbientSound();
    btnElement.innerText = 'Play';
    btnElement.classList.remove('btn-primary');
    btnElement.classList.add('btn-outline');
    currentAmbientSound = null;
  } else {
    // Stop previous track if running
    if (currentAmbientSound) {
      stopAmbientSound();
      const allBtns = document.querySelectorAll('.audio-track button');
      allBtns.forEach(btn => {
        btn.innerText = 'Play';
        btn.classList.remove('btn-primary');
        btn.classList.add('btn-outline');
      });
    }

    // Play new track
    startAmbientSound(track);
    btnElement.innerText = 'Stop';
    btnElement.classList.remove('btn-outline');
    btnElement.classList.add('btn-primary');
    currentAmbientSound = track;
  }
}

function createNoiseBuffer(type) {
  const bufferSize = 2 * audioCtx.sampleRate;
  const noiseBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
  const output = noiseBuffer.getChannelData(0);
  
  let lastOut = 0.0;
  
  for (let i = 0; i < bufferSize; i++) {
    const white = Math.random() * 2 - 1;
    if (type === 'white') {
      output[i] = white;
    } else if (type === 'pink') {
      // Pink noise filter approximation
      output[i] = (lastOut + (0.02 * white)) / 1.02;
      lastOut = output[i];
      output[i] *= 3.5; // Compensate loss of gain
    }
  }
  return noiseBuffer;
}

function startAmbientSound(track) {
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }

  // Create primary noise sources
  const noiseSource = audioCtx.createBufferSource();
  const filter = audioCtx.createBiquadFilter();
  const gainNode = audioCtx.createGain();

  noiseSource.loop = true;
  gainNode.gain.value = 0.25;

  if (track === 'white') {
    noiseSource.buffer = createNoiseBuffer('white');
    filter.type = 'lowpass';
    filter.frequency.value = 1000; // soft white noise
    
    noiseSource.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(audioCtx.destination);
  } 
  else if (track === 'rain') {
    // White noise + dynamic filtering to simulate raindrops falling
    noiseSource.buffer = createNoiseBuffer('white');
    filter.type = 'bandpass';
    filter.frequency.value = 800;
    filter.Q.value = 1.2;

    const rumble = audioCtx.createOscillator();
    const rumbleGain = audioCtx.createGain();
    rumble.frequency.value = 45; // Low rumble
    rumble.type = 'sawtooth';
    
    const rumbleFilter = audioCtx.createBiquadFilter();
    rumbleFilter.type = 'lowpass';
    rumbleFilter.frequency.value = 80;

    rumble.connect(rumbleFilter);
    rumbleFilter.connect(rumbleGain);
    
    noiseSource.connect(filter);
    filter.connect(gainNode);
    rumbleGain.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    rumble.start();
    ambientNodes.osc = rumble;
  }
  else if (track === 'waves') {
    // Pink noise + LFO to modulate volume over time
    noiseSource.buffer = createNoiseBuffer('pink');
    filter.type = 'lowpass';
    filter.frequency.value = 600;

    // LFO modulator
    const modulator = audioCtx.createOscillator();
    const modulatorGain = audioCtx.createGain();
    
    modulator.frequency.value = 0.08; // Wave frequency (approx 12 seconds per wave cycle)
    modulatorGain.gain.value = 0.15; // Range of volume modulation

    // Offset gain for baseline volume
    const baselineGain = audioCtx.createGain();
    baselineGain.gain.value = 0.12;

    modulator.connect(modulatorGain);
    
    noiseSource.connect(filter);
    filter.connect(baselineGain);
    
    // Connect modulator to master volume
    modulatorGain.connect(gainNode.gain);
    baselineGain.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    modulator.start();
    ambientNodes.osc = modulator;
  }

  noiseSource.start();
  ambientNodes.source = noiseSource;
  ambientNodes.filter = filter;
  ambientNodes.gain = gainNode;
}

function stopAmbientSound() {
  if (ambientNodes.source) {
    try {
      ambientNodes.source.stop();
    } catch(e) {}
  }
  if (ambientNodes.osc) {
    try {
      ambientNodes.osc.stop();
    } catch(e) {}
  }
  ambientNodes = {};
}

// 10. COMPONENT: NOTES WORKSPACE & CANVAS SKETCHPAD
let noteCanvas = null;
let noteCanvasCtx = null;
let isDrawing = false;

function createNewNote() {
  const newNote = {
    id: 'note_' + Date.now(),
    title: 'Untitled Note',
    content: '<div>Drafting board...</div>',
    mode: 'text',
    sketchData: null,
    updatedAt: new Date().toISOString()
  };

  appState.notes.unshift(newNote);
  appState.activeNoteId = newNote.id;
  
  saveDataToStorage();
  renderNotesList();
  openNote(newNote.id);
}

function renderNotesList() {
  const container = document.getElementById('notes-list-container');
  if (appState.notes.length === 0) {
    container.innerHTML = '<p class="empty-state-msg">No notes.</p>';
    return;
  }

  container.innerHTML = appState.notes.map(note => {
    const activeClass = appState.activeNoteId === note.id ? 'active' : '';
    const dateStr = new Date(note.updatedAt).toLocaleDateString([], { month: 'short', day: 'numeric' });
    return `
      <div class="note-item-card ${activeClass}" onclick="openNote('${note.id}')">
        <h4>${note.title || 'Untitled Note'}</h4>
        <span>Updated ${dateStr}</span>
      </div>
    `;
  }).join('');
}

function openNote(noteId) {
  appState.activeNoteId = noteId;
  renderNotesList();

  const note = appState.notes.find(n => n.id === noteId);
  if (!note) return;

  // Toggle editor visibility
  document.getElementById('notes-empty-view').style.display = 'none';
  document.getElementById('editor-header').style.display = 'flex';
  
  // Set values
  document.getElementById('note-title-input').value = note.title;
  document.getElementById('note-content-editor').innerHTML = note.content;

  // Render correct tab view (text/sketch)
  toggleNoteMode(note.mode || 'text');
}

function toggleNoteMode(mode) {
  const note = appState.notes.find(n => n.id === appState.activeNoteId);
  if (!note) return;

  note.mode = mode;

  // Update buttons state
  const textTab = document.getElementById('tab-text');
  const sketchTab = document.getElementById('tab-sketch');
  
  textTab.classList.remove('active');
  sketchTab.classList.remove('active');

  if (mode === 'text') {
    textTab.classList.add('active');
    document.getElementById('text-editor').style.display = 'flex';
    document.getElementById('canvas-editor').style.display = 'none';
  } else {
    sketchTab.classList.add('active');
    document.getElementById('text-editor').style.display = 'none';
    document.getElementById('canvas-editor').style.display = 'flex';
    setupSketchpadCanvas();

    // Load sketch details on canvas
    if (note.sketchData) {
      const img = new Image();
      img.onload = function() {
        noteCanvasCtx.drawImage(img, 0, 0);
      };
      img.src = note.sketchData;
    }
  }

  saveDataToStorage();
}

function saveCurrentNote() {
  const noteIndex = appState.notes.findIndex(n => n.id === appState.activeNoteId);
  if (noteIndex !== -1) {
    const titleVal = document.getElementById('note-title-input').value;
    const contentHTML = document.getElementById('note-content-editor').innerHTML;
    
    appState.notes[noteIndex].title = titleVal;
    appState.notes[noteIndex].content = contentHTML;
    appState.notes[noteIndex].updatedAt = new Date().toISOString();
    
    // Save sketch if in sketchpad mode
    if (appState.notes[noteIndex].mode === 'sketch' && noteCanvas) {
      // Compress drawing by drawing to a temp canvas with dark background and exporting as JPEG quality 0.3
      const tempCanvas = document.createElement('canvas');
      tempCanvas.width = noteCanvas.width;
      tempCanvas.height = noteCanvas.height;
      const tempCtx = tempCanvas.getContext('2d');
      tempCtx.fillStyle = '#0b0f19'; // dark theme canvas background
      tempCtx.fillRect(0, 0, tempCanvas.width, tempCanvas.height);
      tempCtx.drawImage(noteCanvas, 0, 0);
      appState.notes[noteIndex].sketchData = tempCanvas.toDataURL('image/jpeg', 0.3);
    }

    saveDataToStorage();
    
    // Keep sidebar Titles updated dynamically
    const noteCard = document.querySelector(`.note-item-card.active h4`);
    if (noteCard) noteCard.innerText = titleVal || 'Untitled Note';
  }
}

function deleteCurrentNote() {
  appState.notes = appState.notes.filter(n => n.id !== appState.activeNoteId);
  appState.activeNoteId = null;
  saveDataToStorage();
  renderNotesList();

  // Reset editor view
  document.getElementById('notes-empty-view').style.display = 'flex';
  document.getElementById('editor-header').style.display = 'none';
  document.getElementById('text-editor').style.display = 'none';
  document.getElementById('canvas-editor').style.display = 'none';
  lucide.createIcons();
}

// 10.1 RICH TEXT FORMATTING ENGINE
function formatText(command) {
  document.execCommand(command, false, null);
  saveCurrentNote();
}

// 10.2 CANVAS SKETCHING LOGIC
function setupSketchpadCanvas() {
  noteCanvas = document.getElementById('sketchpad');
  if (!noteCanvas) return;

  noteCanvasCtx = noteCanvas.getContext('2d');
  
  // Set high resolution canvas buffer relative to viewport sizing
  const wrapper = noteCanvas.parentElement;
  noteCanvas.width = wrapper.clientWidth;
  noteCanvas.height = wrapper.clientHeight || 320;

  // Re-enable settings
  noteCanvasCtx.lineCap = 'round';
  noteCanvasCtx.lineJoin = 'round';

  // Event listeners for desktop mouse actions
  noteCanvas.addEventListener('mousedown', startDrawing);
  noteCanvas.addEventListener('mousemove', draw);
  noteCanvas.addEventListener('mouseup', stopDrawing);
  noteCanvas.addEventListener('mouseout', stopDrawing);

  // Touch triggers for tablets/mobiles
  noteCanvas.addEventListener('touchstart', (e) => {
    const touch = e.touches[0];
    const mouseEvent = new MouseEvent('mousedown', {
      clientX: touch.clientX,
      clientY: touch.clientY
    });
    noteCanvas.dispatchEvent(mouseEvent);
    e.preventDefault();
  }, { passive: false });

  noteCanvas.addEventListener('touchmove', (e) => {
    const touch = e.touches[0];
    const mouseEvent = new MouseEvent('mousemove', {
      clientX: touch.clientX,
      clientY: touch.clientY
    });
    noteCanvas.dispatchEvent(mouseEvent);
    e.preventDefault();
  }, { passive: false });

  noteCanvas.addEventListener('touchend', (e) => {
    const mouseEvent = new MouseEvent('mouseup', {});
    noteCanvas.dispatchEvent(mouseEvent);
  });
}

function startDrawing(e) {
  isDrawing = true;
  const rect = noteCanvas.getBoundingClientRect();
  noteCanvasCtx.beginPath();
  noteCanvasCtx.moveTo(e.clientX - rect.left, e.clientY - rect.top);
  
  // Set stroke properties
  const color = document.getElementById('canvas-color').value;
  const size = document.getElementById('canvas-size').value;
  noteCanvasCtx.strokeStyle = color;
  noteCanvasCtx.lineWidth = size;
}

function draw(e) {
  if (!isDrawing) return;
  const rect = noteCanvas.getBoundingClientRect();
  noteCanvasCtx.lineTo(e.clientX - rect.left, e.clientY - rect.top);
  noteCanvasCtx.stroke();
}

function stopDrawing() {
  if (isDrawing) {
    isDrawing = false;
    noteCanvasCtx.closePath();
    saveCurrentNote(); // persist drawing progress inside storage
  }
}

function clearCanvas() {
  if (noteCanvas && noteCanvasCtx) {
    noteCanvasCtx.clearRect(0, 0, noteCanvas.width, noteCanvas.height);
    saveCurrentNote();
  }
}

// 11. COMPONENT: AI TUTOR CHAT ENGINE
function sendTutorMessage(event) {
  event.preventDefault();
  
  const inputEl = document.getElementById('tutor-user-input');
  const chatBox = document.getElementById('tutor-chat-box');
  const userQuery = inputEl.value.trim();
  
  if (!userQuery) return;

  // Append user message
  const userMsgEl = document.createElement('div');
  userMsgEl.className = 'chat-message user';
  userMsgEl.innerText = userQuery;
  chatBox.appendChild(userMsgEl);
  
  // Clear input
  inputEl.value = '';
  
  // Scroll to bottom
  chatBox.scrollTop = chatBox.scrollHeight;

  // Append a temporary typing indicator
  const typingEl = document.createElement('div');
  typingEl.className = 'chat-message bot';
  typingEl.style.opacity = '0.7';
  typingEl.innerHTML = 'Thinking...';
  chatBox.appendChild(typingEl);
  chatBox.scrollTop = chatBox.scrollHeight;

  // Simulate AI delay
  setTimeout(() => {
    // Remove typing indicator
    chatBox.removeChild(typingEl);

    // Generate smart response
    const botResponse = generateTutorResponse(userQuery);
    
    // Append bot message
    const botMsgEl = document.createElement('div');
    botMsgEl.className = 'chat-message bot';
    botMsgEl.innerHTML = botResponse;
    chatBox.appendChild(botMsgEl);

    // Scroll to bottom
    chatBox.scrollTop = chatBox.scrollHeight;
    
    // Play alert sound for response arrival
    playNotificationSound();
  }, 800);
}

function generateTutorResponse(query) {
  const q = query.toLowerCase();
  
  // Curriculum contexts based on study planner
  const board = appState.studyPlanner ? appState.studyPlanner.board : 'CBSE';
  const difficulty = appState.studyPlanner ? appState.studyPlanner.difficulty : 'Standard';

  // Smart answers dictionary
  if (q.includes('photosynthesis')) {
    return `
      <strong>Photosynthesis (Curriculum Alignment: ${board} Science)</strong><br><br>
      Photosynthesis is the chemical process by which green plants, algae, and some bacteria convert light energy into chemical energy (glucose) using carbon dioxide and water.<br><br>
      <strong>Chemical Equation:</strong><br>
      <code>6CO₂ + 6H₂O + light energy ➔ C₆H₁₂O₆ + 6O₂</code><br><br>
      <strong>Key Stages:</strong><br>
      1. <em>Light-dependent Reactions:</em> Occurs in the thylakoid membranes of chloroplasts. Chlorophyll absorbs solar energy to split water molecules, releasing Oxygen and forming ATP & NADPH.<br>
      2. <em>Light-independent Reactions (Calvin Cycle):</em> Occurs in the stroma. Utilizes energy carriers to convert Carbon Dioxide into Glucose.
    `;
  }
  
  if (q.includes('mitochondria') || q.includes('powerhouse') || q.includes('cell structure')) {
    return `
      <strong>Mitochondria (Biology Focus - ${board} Syllabus)</strong><br><br>
      Mitochondria are double-membrane-bound organelles found in eukaryotic organisms. They are famously termed the <strong>"Powerhouse of the Cell"</strong>.<br><br>
      <strong>Why are they called that?</strong><br>
      They generate **ATP (Adenosine Triphosphate)**, which is the primary molecular energy source for cellular actions.<br><br>
      <strong>Structure:</strong><br>
      - <em>Outer Membrane:</em> Acts as a selective barrier.<br>
      - <em>Inner Membrane:</em> Folded into folds called <strong>cristae</strong> to increase surface area for reactions.<br>
      - <em>Matrix:</em> The internal fluid containing enzymes and mitochondrial DNA.
    `;
  }

  if (q.includes('gravity') || q.includes('newton')) {
    return `
      <strong>Gravitation (Physics - ${board} Mechanics)</strong><br><br>
      Gravity is a fundamental interaction which causes mutual attraction between all things with mass.<br><br>
      <strong>Newton's Law of Universal Gravitation:</strong><br>
      Every particle attracts every other particle in the universe with a force proportional to the product of their masses and inversely proportional to the square of the distance between their centers:<br>
      <code>F = G * (m₁ * m₂) / r²</code><br>
      - <em>G (Gravitational Constant):</em> ~6.674 × 10⁻¹¹ N·m²/kg²<br>
      - <em>Acceleration due to gravity (g):</em> On Earth, g ≈ 9.8 m/s².
    `;
  }

  if (q.includes('calculus') || q.includes('derivative') || q.includes('integration')) {
    return `
      <strong>Calculus Core Concept (Advanced Math - ${board})</strong><br><br>
      Calculus is the study of continuous change. It is split into two main branches:<br><br>
      1. <strong>Differential Calculus (Derivatives):</strong> Concerned with rates of change and slopes of curves. The derivative of a function represents its rate of change at a given point.<br>
      2. <strong>Integral Calculus (Integration):</strong> Concerned with accumulation of quantities and the areas under curves. The integral is the inverse operation of the derivative.
    `;
  }

  if (q.includes('periodic table') || q.includes('bonding') || q.includes('atom')) {
    return `
      <strong>Atomic Structure & Bonding (Chemistry - ${board})</strong><br><br>
      All matter is composed of **atoms**, which contain protons (+), neutrons (neutral) in the nucleus, and electrons (-) in surrounding shells.<br><br>
      <strong>Chemical Bonding Styles:</strong><br>
      - <strong>Ionic Bonding:</strong> Transfer of electrons from a metal atom to a non-metal atom (e.g., NaCl).<br>
      - <strong>Covalent Bonding:</strong> Sharing of electron pairs between non-metal atoms (e.g., H₂O).<br>
      - <strong>Metallic Bonding:</strong> Cohesion between a sea of free electrons and metal cations.
    `;
  }

  // General helpful chatbot fallback
  return `
    <strong>AI Tutor Response (${board} Syllabus, ${difficulty} Level)</strong><br><br>
    That is a great question! In your current curriculum, understanding <strong>"${query}"</strong> involves focusing on core definitions, practical formulas, and common exam questions.<br><br>
    To help you master this, I suggest:<br>
    1. **Create Flashcards:** Add definitions of key terms for this topic to your active study decks.<br>
    2. **Practice Problems:** Write out 3 mock questions and try solving them.<br>
    3. **Schedule focus blocks:** Set up a 25-minute Pomodoro focus block to read this specific chapter.
  `;
}

// =========================================
// HANDWRITING VERIFICATION MODULE ADDON
// =========================================
const HW_API_BASE = "http://127.0.0.1:5000";
let hwUsersMapLocal = {};

document.addEventListener('DOMContentLoaded', () => {
  const hwBtn = document.querySelector('.sidebar-menu .menu-item[data-tab="handwriting"]');
  if (hwBtn) {
    hwBtn.addEventListener('click', () => {
      initHwTab();
    });
  }
});

function initHwTab() {
  loadHwUsersList();
  resetHwVerifyForm();
}

function switchHwMode(mode) {
  const panels = ['verify', 'register', 'logs'];
  panels.forEach(p => {
    const el = document.getElementById(`hw-panel-${p}`);
    const btn = document.getElementById(`hw-btn-${p}`);
    if (el) el.style.display = (p === mode) ? 'flex' : 'none';
    if (btn) {
      if (p === mode) {
        btn.className = "btn btn-primary btn-sm";
      } else {
        btn.className = "btn btn-secondary btn-sm";
      }
    }
  });

  if (mode === 'logs') {
    loadHwLogsList();
  } else if (mode === 'verify') {
    loadHwUsersList();
  }
}

async function loadHwUsersList() {
  const select = document.getElementById('hw-user-select');
  if (!select) return;

  try {
    const res = await fetch(`${HW_API_BASE}/api/users`);
    if (!res.ok) throw new Error("API fail");
    const users = await res.json();

    select.innerHTML = '<option value="" disabled selected>Select registered profile...</option>';
    hwUsersMapLocal = {};
    users.forEach(u => {
      hwUsersMapLocal[u.id] = u;
      const opt = document.createElement('option');
      opt.value = u.id;
      opt.textContent = u.name;
      select.appendChild(opt);
    });
  } catch (e) {
    select.innerHTML = '<option value="" disabled>⚠️ Python ML Server not running on Port 5000</option>';
  }
}

function onHwUserSelectChange() {
  const select = document.getElementById('hw-user-select');
  const box = document.getElementById('hw-user-ref-box');
  const img = document.getElementById('hw-user-ref-img');

  const userId = select.value;
  if (userId && hwUsersMapLocal[userId]) {
    img.src = hwUsersMapLocal[userId].reference_image.startsWith("http")
      ? hwUsersMapLocal[userId].reference_image
      : `${HW_API_BASE}${hwUsersMapLocal[userId].reference_image}`;
    box.style.display = 'flex';
  } else {
    box.style.display = 'none';
  }
}

function onHwQueryUploadSelect(e) {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function(evt) {
    document.getElementById('hw-query-preview-img').src = evt.target.result;
    document.getElementById('hw-query-prompt').style.display = 'none';
    document.getElementById('hw-query-preview').style.display = 'flex';
  };
  reader.readAsDataURL(file);
}

function clearHwQueryUpload(e) {
  if (e) e.stopPropagation();
  document.getElementById('hw-query-upload').value = "";
  document.getElementById('hw-query-preview-img').src = "";
  document.getElementById('hw-query-prompt').style.display = 'block';
  document.getElementById('hw-query-preview').style.display = 'none';
}

function onHwRegisterUploadSelect(e) {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function(evt) {
    document.getElementById('hw-register-preview-img').src = evt.target.result;
    document.getElementById('hw-register-prompt').style.display = 'none';
    document.getElementById('hw-register-preview').style.display = 'flex';
  };
  reader.readAsDataURL(file);
}

function clearHwRegisterUpload(e) {
  if (e) e.stopPropagation();
  document.getElementById('hw-register-upload').value = "";
  document.getElementById('hw-register-preview-img').src = "";
  document.getElementById('hw-register-prompt').style.display = 'block';
  document.getElementById('hw-register-preview').style.display = 'none';
}

function resetHwVerifyForm() {
  clearHwQueryUpload();
  document.getElementById('hw-user-ref-box').style.display = 'none';
  document.getElementById('hw-diagnostics').innerHTML = `
    <div>
      <span style="font-size: 48px; opacity: 0.3;">🔒</span>
      <p style="font-size: 14px; margin-top: 12px;">Select user, upload query signature and run audit.</p>
    </div>
  `;
}

async function runHwVerify() {
  const userId = document.getElementById('hw-user-select').value;
  const fileInput = document.getElementById('hw-query-upload');
  const diag = document.getElementById('hw-diagnostics');
  const btn = document.getElementById('hw-run-btn');

  if (!userId) {
    alert("Please select a registered user profile.");
    return;
  }
  if (!fileInput.files || fileInput.files.length === 0) {
    alert("Please select or drop a query signature image to verify.");
    return;
  }

  btn.disabled = true;
  btn.textContent = "Processing...";
  diag.innerHTML = `
    <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%;">
      <div style="border: 4px solid rgba(255,255,255,0.1); border-top-color: var(--accent-purple); border-radius: 50%; width: 32px; height: 32px; animation: spinHw 1s linear infinite;"></div>
      <p style="font-size: 13px; color: var(--text-secondary); margin-top: 15px;">Extracting CNN signature features...</p>
    </div>
    <style>@keyframes spinHw { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }</style>
  `;

  const formData = new FormData();
  formData.append("user_id", userId);
  formData.append("query_image", fileInput.files[0]);

  try {
    const res = await fetch(`${HW_API_BASE}/api/verify`, {
      method: 'POST',
      body: formData
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || "Verification failed");
    }
    const data = await res.json();

    const statusColor = data.status === "Genuine" ? "var(--accent-green)" : "var(--accent-danger)";
    const refUrl = data.reference_url.startsWith("http") ? data.reference_url : `${HW_API_BASE}${data.reference_url}`;
    const qryUrl = data.query_url.startsWith("http") ? data.query_url : `${HW_API_BASE}${data.query_url}`;

    diag.innerHTML = `
      <div style="text-align: left; width: 100%; display: flex; flex-direction: column; gap: 15px;">
        <div style="display: flex; justify-content: space-between; align-items: center; background: rgba(255,255,255,0.02); border: 1px solid var(--glass-border); border-radius: 8px; padding: 12px;">
          <div>
            <h4 style="color: ${statusColor}; font-size: 16px; font-weight: bold; margin: 0;">VERDICT: ${data.status.toUpperCase()}</h4>
            <p style="font-size: 12px; color: var(--text-muted); margin-top: 2px;">Subject Name: ${data.user_name}</p>
          </div>
          <div style="text-align: right;">
            <span style="font-size: 20px; font-weight: bold; color: ${statusColor};">${data.similarity_score}% Match</span>
            <p style="font-size: 10px; color: var(--text-muted);">Euclidean Feature Distance</p>
          </div>
        </div>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
          <div style="display: flex; flex-direction: column; gap: 4px;">
            <span style="font-size: 11px; color: var(--text-muted);">Reference Profile</span>
            <div style="background: white; border-radius: 6px; padding: 6px; height: 90px; display: flex; align-items: center; justify-content: center; overflow: hidden; border: 1px solid var(--glass-border);">
              <img src="${refUrl}" style="max-width: 100%; max-height: 100%; object-fit: contain;" />
            </div>
          </div>
          <div style="display: flex; flex-direction: column; gap: 4px;">
            <span style="font-size: 11px; color: var(--text-muted);">Query Sample</span>
            <div style="background: white; border-radius: 6px; padding: 6px; height: 90px; display: flex; align-items: center; justify-content: center; overflow: hidden; border: 1px solid var(--glass-border);">
              <img src="${qryUrl}" style="max-width: 100%; max-height: 100%; object-fit: contain;" />
            </div>
          </div>
        </div>

        <div style="display: flex; flex-direction: column; gap: 10px; margin-top: 10px;">
          <span style="font-size: 12.5px; font-weight: 600; color: var(--text-secondary);">CNN Feature Space Correlation:</span>
          ${buildHwLocalFeatureBar("Stroke Width Consistency", data.analysis.stroke_width, statusColor)}
          ${buildHwLocalFeatureBar("Slant & Angle Orientation", data.analysis.slant, statusColor)}
          ${buildHwLocalFeatureBar("Pressure Variation Distribution", data.analysis.pressure_variation, statusColor)}
          ${buildHwLocalFeatureBar("Spacing & Line Continuity", data.analysis.spacing, statusColor)}
          ${buildHwLocalFeatureBar("Loop & Curve Patterns", data.analysis.loop_patterns, statusColor)}
        </div>
      </div>
    `;

    // Award streak XP if function exists
    if (typeof appState !== 'undefined') {
      if (!appState.focusTimeTotal) appState.focusTimeTotal = 0;
      appState.focusTimeTotal += 5; // Simulate study activity increment
      saveDataToStorage();
    }
  } catch (e) {
    alert("Verification request failed: " + e.message);
    diag.innerHTML = `
      <div style="color: var(--accent-danger); font-size: 13px; text-align: center; padding: 40px 10px;">
        <span style="font-size: 32px;">⚠️</span>
        <p style="margin-top: 10px; color: var(--text-secondary);">Flask Server Connection Refused. Please run setup_and_run.bat on Port 5000 first.</p>
      </div>
    `;
  } finally {
    btn.disabled = false;
    btn.textContent = "Verify Signature";
  }
}

function buildHwLocalFeatureBar(name, val, color) {
  return `
    <div style="font-size: 11px; display: flex; flex-direction: column; gap: 4px;">
      <div style="display: flex; justify-content: space-between;">
        <span>${name}</span>
        <strong>${val}%</strong>
      </div>
      <div style="height: 4px; width: 100%; background: rgba(255,255,255,0.06); border-radius: 4px; overflow: hidden;">
        <div style="height: 100%; width: ${val}%; background: ${color}; border-radius: 4px;"></div>
      </div>
    </div>
  `;
}

async function runHwRegister() {
  const name = document.getElementById('hw-register-name').value.trim();
  const fileInput = document.getElementById('hw-register-upload');
  const btn = document.getElementById('hw-reg-submit-btn');

  if (!name) {
    alert("Please enter a user profile name.");
    return;
  }
  if (!fileInput.files || fileInput.files.length === 0) {
    alert("Please upload a genuine reference signature image.");
    return;
  }

  btn.disabled = true;
  btn.textContent = "Registering...";

  const formData = new FormData();
  formData.append("name", name);
  formData.append("reference_image", fileInput.files[0]);

  try {
    const res = await fetch(`${HW_API_BASE}/api/users`, {
      method: 'POST',
      body: formData
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || "Failed to register profile");
    }
    alert(`Success! Profile for ${name} registered successfully.`);

    // Reset fields
    document.getElementById('hw-register-name').value = "";
    clearHwRegisterUpload();
    switchHwMode('verify');
  } catch (e) {
    alert("Registration failed: " + e.message);
  } finally {
    btn.disabled = false;
    btn.textContent = "Register Profile";
  }
}

async function loadHwLogsList() {
  const list = document.getElementById('hw-logs-list');
  if (!list) return;

  try {
    const res = await fetch(`${HW_API_BASE}/api/history`);
    if (!res.ok) throw new Error("Logs failed");
    const history = await res.json();

    if (history.length === 0) {
      list.innerHTML = `<div style="text-align: center; color: var(--text-muted); padding: 40px 10px; font-size: 13px;">No verification records found.</div>`;
      return;
    }

    list.innerHTML = "";
    history.forEach(item => {
      const dt = new Date(item.created_at + "Z");
      const statusColor = item.status === "Genuine" ? "var(--accent-green)" : "var(--accent-danger)";
      const refUrl = item.reference_image.startsWith("http") ? item.reference_image : `${HW_API_BASE}${item.reference_image}`;
      const qryUrl = item.query_image.startsWith("http") ? item.query_image : `${HW_API_BASE}${item.query_image}`;

      const box = document.createElement('div');
      box.style.background = "rgba(255,255,255,0.02)";
      box.style.border = "1px solid var(--glass-border)";
      box.style.borderRadius = "8px";
      box.style.padding = "10px";
      box.style.display = "flex";
      box.style.flexDirection = "column";
      box.style.gap = "6px";
      
      box.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: center; font-size: 12px;">
          <strong>${item.user_name}</strong>
          <span style="color: ${statusColor}; font-weight: bold;">${item.status} (${item.confidence}%)</span>
        </div>
        <div style="display: flex; justify-content: space-between; align-items: center; font-size: 11px; color: var(--text-muted);">
          <span>${dt.toLocaleDateString()} ${dt.toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</span>
          <div style="display: flex; gap: 8px;">
            <a href="${refUrl}" target="_blank" style="color: var(--accent-purple); text-decoration: none;">Ref</a>
            <a href="${qryUrl}" target="_blank" style="color: var(--accent-purple); text-decoration: none;">Query</a>
          </div>
        </div>
      `;
      list.appendChild(box);
    });
  } catch (e) {
    list.innerHTML = `<div style="color: var(--accent-danger); font-size: 12px; padding: 20px 10px; text-align: center;">Error connecting to Port 5000.</div>`;
  }
}

