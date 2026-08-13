const SESSION_KEY = "studybuddy_logged_in";
const USER_KEY = "studybuddy_username";
const DATA_KEY = "studybuddy_data";

if (localStorage.getItem(SESSION_KEY) !== "true") {
    window.location.href = "login.html";
}

const defaultData = {
    subjects: [
        {id: 1, name: "Computer Networks", color: "blue"},
        {id: 2, name: "Artificial Intelligence", color: "purple"},
        {id: 3, name: "Java Programming", color: "green"}
    ],
    tasks: [],
    studyMinutes: 0
};

let data = JSON.parse(localStorage.getItem(DATA_KEY)) || defaultData;
let currentFilter = "all";
let timerSeconds = 25 * 60;
let timerInterval = null;
let timerRunning = false;

const $ = (id) => document.getElementById(id);

function saveData() {
    localStorage.setItem(DATA_KEY, JSON.stringify(data));
}

function showToast(message) {
    const toast = $("toast");
    toast.textContent = message;
    toast.classList.add("show");
    setTimeout(() => toast.classList.remove("show"), 2200);
}

/* SIDEBAR */
const sidebar = $("sidebar");
$("sidebarToggle").addEventListener("click", () => {
    sidebar.classList.toggle("collapsed");
});

/* NAVIGATION */
const pageInfo = {
    dashboard: ["Good Morning! 👋", "Let's make today productive."],
    subjects: ["My Subjects 📚", "Organize your subjects and study areas."],
    tasks: ["Task Manager ✅", "Create and manage your academic tasks."],
    timer: ["Study Timer ⏱️", "Focus on one study session at a time."],
    progress: ["My Progress 📊", "Track your productivity and achievements."]
};

document.querySelectorAll(".nav-item").forEach(item => {
    item.addEventListener("click", () => {
        const section = item.dataset.section;

        document.querySelectorAll(".nav-item").forEach(n => n.classList.remove("active"));
        item.classList.add("active");

        document.querySelectorAll(".page-section").forEach(s => s.classList.remove("active"));
        $(section).classList.add("active");

        $("pageTitle").textContent = pageInfo[section][0];
        $("pageSubtitle").textContent = pageInfo[section][1];

        if (window.innerWidth <= 620) sidebar.classList.add("collapsed");
        renderAll();
    });
});

/* LOGOUT */
$("logoutBtn").addEventListener("click", () => {
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(USER_KEY);
    window.location.href = "login.html";
});

$("loggedUser").textContent = localStorage.getItem(USER_KEY) || "Student";

/* TASKS */
function renderTasks() {
    const lists = [$("dashboardTasks"), $("allTasks")];
    const today = new Date().toISOString().slice(0, 10);

    let tasks = [...data.tasks].sort((a, b) => a.completed - b.completed);

    const filtered = currentFilter === "all"
        ? tasks
        : tasks.filter(t => currentFilter === "completed" ? t.completed : !t.completed);

    const makeTask = (task) => {
        const div = document.createElement("div");
        div.className = `task ${task.completed ? "completed" : ""}`;

        div.innerHTML = `
            <input class="task-checkbox" type="checkbox" ${task.completed ? "checked" : ""} aria-label="Complete task">
            <div class="task-info">
                <h4>${escapeHtml(task.name)}</h4>
                <p>${escapeHtml(task.subject)} • Due ${escapeHtml(task.date)}</p>
            </div>
            <span class="priority ${task.priority.toLowerCase()}">${task.priority}</span>
            <button class="delete-btn" title="Delete task">×</button>
        `;

        div.querySelector(".task-checkbox").addEventListener("change", () => {
            task.completed = !task.completed;
            saveData();
            renderAll();
            showToast(task.completed ? "Task completed!" : "Task marked pending.");
        });

        div.querySelector(".delete-btn").addEventListener("click", () => {
            data.tasks = data.tasks.filter(t => t.id !== task.id);
            saveData();
            renderAll();
            showToast("Task deleted.");
        });

        return div;
    };

    $("dashboardTasks").innerHTML = "";
    const todayTasks = tasks.filter(t => t.date === today || !t.completed).slice(0, 5);
    if (!todayTasks.length) $("dashboardTasks").innerHTML = "<p class='empty-state'>No tasks yet. Add your first task!</p>";
    else todayTasks.forEach(t => $("dashboardTasks").appendChild(makeTask(t)));

    $("allTasks").innerHTML = "";
    if (!filtered.length) $("allTasks").innerHTML = "<p class='empty-state'>No tasks in this category.</p>";
    else filtered.forEach(t => $("allTasks").appendChild(makeTask(t)));
}

function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, c => ({
        "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"
    }[c]));
}

/* SUBJECTS */
function renderSubjects() {
    const grid = $("subjectsGrid");
    grid.innerHTML = "";

    data.subjects.forEach(subject => {
        const card = document.createElement("div");
        card.className = `subject-card ${subject.color}`;
        card.innerHTML = `
            <h3>${escapeHtml(subject.name)}</h3>
            <p>${data.tasks.filter(t => t.subject === subject.name).length} task(s) linked to this subject.</p>
        `;
        grid.appendChild(card);
    });

    $("taskSubject").innerHTML = '<option value="">Select Subject</option>';
    data.subjects.forEach(subject => {
        const option = document.createElement("option");
        option.value = subject.name;
        option.textContent = subject.name;
        $("taskSubject").appendChild(option);
    });
}

/* STATS + PROGRESS */
function renderStats() {
    const total = data.tasks.length;
    const completed = data.tasks.filter(t => t.completed).length;
    const pending = total - completed;
    const percentage = total ? Math.round((completed / total) * 100) : 0;
    const hours = Math.floor(data.studyMinutes / 60);
    const minutes = data.studyMinutes % 60;

    $("completedCount").textContent = completed;
    $("pendingCount").textContent = pending;
    $("progressPercentage").textContent = percentage + "%";
    $("studyHours").textContent = `${hours} hrs${minutes ? ` ${minutes}m` : ""}`;

    $("taskProgressBar").style.width = percentage + "%";
    $("taskProgressText").textContent = `${percentage}% completed`;
    $("progressStudyTime").textContent = data.studyMinutes;
    $("goalPercentage").textContent = Math.min(100, Math.round((data.studyMinutes / 120) * 100)) + "%";
}

/* MODALS */
function openModal(id) { $(id).classList.add("show"); }
function closeModal(id) { $(id).classList.remove("show"); }

$("openTaskModal").addEventListener("click", () => openModal("taskModal"));
$("openTaskModal2").addEventListener("click", () => openModal("taskModal"));
$("closeTaskModal").addEventListener("click", () => closeModal("taskModal"));
$("addSubjectBtn").addEventListener("click", () => openModal("subjectModal"));
$("closeSubjectModal").addEventListener("click", () => closeModal("subjectModal"));

document.querySelectorAll(".modal").forEach(modal => {
    modal.addEventListener("click", e => {
        if (e.target === modal) modal.classList.remove("show");
    });
});

$("taskForm").addEventListener("submit", e => {
    e.preventDefault();

    const task = {
        id: Date.now(),
        name: $("taskName").value.trim(),
        subject: $("taskSubject").value,
        date: $("taskDate").value,
        priority: document.querySelector('input[name="priority"]:checked').value,
        completed: false
    };

    data.tasks.push(task);
    saveData();
    e.target.reset();
    closeModal("taskModal");
    renderAll();
    showToast("Task added successfully.");
});

$("subjectForm").addEventListener("submit", e => {
    e.preventDefault();

    const name = $("subjectName").value.trim();
    if (data.subjects.some(s => s.name.toLowerCase() === name.toLowerCase())) {
        showToast("Subject already exists.");
        return;
    }

    data.subjects.push({
        id: Date.now(),
        name,
        color: $("subjectColor").value
    });

    saveData();
    e.target.reset();
    closeModal("subjectModal");
    renderAll();
    showToast("Subject added successfully.");
});

/* FILTERS */
document.querySelectorAll(".filter-btn").forEach(btn => {
    btn.addEventListener("click", () => {
        document.querySelectorAll(".filter-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        currentFilter = btn.dataset.filter;
        renderTasks();
    });
});

/* TIMER */
function updateTimerUI() {
    const min = String(Math.floor(timerSeconds / 60)).padStart(2, "0");
    const sec = String(timerSeconds % 60).padStart(2, "0");
    $("mainTimer").textContent = `${min}:${sec}`;
    $("miniTimer").textContent = `${min}:${sec}`;
}

function startTimer() {
    if (timerRunning) return;
    timerRunning = true;

    timerInterval = setInterval(() => {
        if (timerSeconds <= 0) {
            clearInterval(timerInterval);
            timerRunning = false;
            data.studyMinutes += 25;
            saveData();
            timerSeconds = 25 * 60;
            updateTimerUI();
            renderStats();
            showToast("Study session completed! 🎉");
            return;
        }
        timerSeconds--;
        updateTimerUI();
    }, 1000);
}

function pauseTimer() {
    clearInterval(timerInterval);
    timerRunning = false;
}

function resetTimer() {
    clearInterval(timerInterval);
    timerRunning = false;
    timerSeconds = 25 * 60;
    updateTimerUI();
}

$("startTimer").addEventListener("click", startTimer);
$("pauseTimer").addEventListener("click", pauseTimer);
$("resetTimer").addEventListener("click", resetTimer);
$("quickStart").addEventListener("click", () => {
    startTimer();
    document.querySelector('[data-section="timer"]').click();
});

/* INITIAL RENDER */
function renderAll() {
    renderSubjects();
    renderTasks();
    renderStats();
}

updateTimerUI();
renderAll();
