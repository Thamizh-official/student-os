# 🖥️ StudentOS.ai — Zero-Build Academic Workspace

A self-contained, single-page student productivity hub crafted in pure **HTML5, CSS3, and Vanilla JavaScript**, served by a 50-line Node.js static server (`serve.js`). No bundler, no build step, and no `npm install` required.

![Zero Dependencies](https://img.shields.io/badge/npm_dependencies-0-10B981?style=flat-square)
![Node.js](https://img.shields.io/badge/Server-Node_http_(Port_8004)-339933?style=flat-square&logo=node.js&logoColor=white)
![Persistence](https://img.shields.io/badge/Storage-localStorage-6366F1?style=flat-square)

---

## 🧩 9-in-1 Workspace Modules

1. **📊 Dashboard Overview** — Live snapshot of tasks, focus minutes, GPA, and quick task completion toggles.
2. **📅 Study Planner** — Generates structured study timetables (`generateStudyPlan`) with interactive slot check-offs.
3. **📋 Task Board** — Drag-and-drop Kanban board (`todo`, `progress`, `done`) with subject tags, priorities, and due dates.
4. **🗂️ Flashcards & Quiz** — Create custom decks, flip cards interactively, and launch multiple-choice quizzes (`startQuizMode`) with instant scoring.
5. **📈 GPA Tracker** — Log semester courses and credits, compute cumulative GPA (`calculateCumulativeGPA`), and inspect trends via **Chart.js**.
6. **⏱️ Focus Hub** — Pomodoro timer (`25m` Work / Short Break / Long Break), session logging, completion chimes, and **Web Audio API** synthesized ambient soundscapes (white/pink/brown noise generation).
7. **💬 AI Tutor Chat** — Built-in academic Q&A assistant (`generateTutorResponse`) for quick concept explanations.
8. **📝 Notes Canvas** — Dual-mode note manager supporting rich-text formatting (`formatText`) and a freehand HTML5 `<canvas>` sketchpad.
9. **🛡️ Verify Signature** — Local handwriting/signature comparison tab allowing reference registration and sample upload verification.

---

## 📁 File Layout

```text
student-os/
├── index.html          # 9-tab dark-mode SPA layout (loads Lucide Icons & Chart.js CDNs)
├── app.js              # Full application logic, state manager & Web Audio synthesizer
├── style.css           # Dark UI theme & component styles
├── serve.js            # Built-in Node.js HTTP server (defaults to PORT 8004)
├── run.bat             # Windows launcher (starts node.exe serve.js on port 8004)
└── RUN_ON_ANY_PC.bat   # Portable Windows launcher
```

---

## ▶️ Running Locally

### Using Node.js (Any OS)

```bash
# Start the static HTTP server (defaults to port 8004)
node serve.js

# Or specify a custom port
PORT=9000 node serve.js
```

Then open **`http://127.0.0.1:8004`** in your browser.

### On Windows

Double-click **`run.bat`** (or **`RUN_ON_ANY_PC.bat`**). It sets `PORT=8004`, starts `node.exe serve.js`, and opens `http://127.0.0.1:8004` automatically.

---

## 🔧 Configuration & Storage

- **State Key:** All tasks, flashcards, grades, focus logs, notes, and canvas sketches are stored locally under `localStorage.getItem('StudentOS_Data')` and pre-seeded on first visit.
- **Environment Variables:** Optional `PORT` (defaults to `8004`).
- **External Assets:** Loads `Inter` & `Outfit` Google Fonts, `lucide@latest`, and `chart.js` via CDN in `index.html`.
