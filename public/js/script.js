
const API_URL = "/api";
const token = localStorage.getItem("token");

if (!token) {
    window.location.href = "login.html";
}

let projects = [];
let tasks = [];

const projectsList = document.getElementById("projectsList");
const recentTasksList = document.getElementById("recentTasksList");
const upcomingDeadlines = document.getElementById("upcomingDeadlines");


function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "login.html";
}

document.getElementById("logoutBtn")?.addEventListener("click", logout);

function authHeaders(json = false) {
    const headers = {
        Authorization: `Bearer ${token}`
    };

    if (json) {
        headers["Content-Type"] = "application/json";
    }

    return headers;
}

async function apiRequest(url, options = {}) {
    const response = await fetch(url, {
        ...options,
        headers: {
            ...authHeaders(Boolean(options.body)),
            ...options.headers
        }
    });

    if (response.status === 401) {
        logout();
        throw new Error("Session expired. Please login again.");
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data.message || "Something went wrong.");
    }

    return data;
}



function displayUser() {
    try {
        const user = JSON.parse(localStorage.getItem("user"));

        if (!user) return;

        const username = user.username || "User";

        document.getElementById("welcomeUser").textContent =
            `Welcome, ${username}`;

        document.getElementById("userAvatar").textContent =
            username.charAt(0).toUpperCase();

    } catch (error) {
        console.error("User data error:", error);
    }
}


async function loadDashboard() {
    try {
        const [projectsData, tasksData] = await Promise.all([
            apiRequest(`${API_URL}/projects`),
            apiRequest(`${API_URL}/tasks`)
        ]);

        projects = Array.isArray(projectsData) ? projectsData : [];
        tasks = Array.isArray(tasksData) ? tasksData : [];

        updateStatistics();
        displayProjects();
        displayRecentTasks();
        displayUpcomingDeadlines();
        updateProgress();

    } catch (error) {
        console.error("Dashboard Error:", error);

        projectsList.textContent = "Unable to load projects.";
        recentTasksList.textContent = "Unable to load tasks.";
        upcomingDeadlines.textContent = "Unable to load deadlines.";
    }
}


function updateStatistics() {
    const totalProjects = projects.length;
    const totalTasks = tasks.length;

    const completedTasks = tasks.filter(
        task => task.status === "Completed"
    ).length;

    document.getElementById("totalProjects").textContent =
        totalProjects;

    document.getElementById("totalTasks").textContent =
        totalTasks;

    document.getElementById("completedTasks").textContent =
        completedTasks;
}



function updateProgress() {
    const total = tasks.length;

    const completed = tasks.filter(
        task => task.status === "Completed"
    ).length;

    const remaining = total - completed;

    const percentage = total === 0
        ? 0
        : Math.round((completed / total) * 100);

    document.getElementById("progressPercentage").textContent =
        `${percentage}%`;

    document.getElementById("progressCompleted").textContent =
        `${completed} completed`;

    document.getElementById("progressRemaining").textContent =
        `${remaining} remaining`;

    document.getElementById("progressBar").style.width =
        `${percentage}%`;
}



function createElement(tag, className, text) {
    const element = document.createElement(tag);

    if (className) {
        element.className = className;
    }

    if (text !== undefined) {
        element.textContent = text;
    }

    return element;
}

function formatDate(dateValue) {
    if (!dateValue) return "Not specified";

    const date = new Date(String(dateValue).slice(0, 10) + "T00:00:00");

    if (Number.isNaN(date.getTime())) {
        return "Not specified";
    }

    return date.toLocaleDateString();
}

function getDateValue(value) {
    if (!value) return null;

    const date = new Date(String(value).slice(0, 10) + "T00:00:00");

    return Number.isNaN(date.getTime()) ? null : date;
}

function getStatusClass(status) {
    return String(status || "Pending")
        .toLowerCase()
        .replace(/\s+/g, "-");
}



function displayProjects() {
    projectsList.innerHTML = "";

    const recentProjects = [...projects]
        .sort((a, b) => Number(b.id) - Number(a.id))
        .slice(0, 4);

    if (recentProjects.length === 0) {
        projectsList.appendChild(
            createElement("p", "empty-message", "No projects yet. Create your first project!")
        );
        return;
    }

    recentProjects.forEach(project => {
        const card = createElement("div", "project-card dashboard-project-card");

        const title = createElement("h3", "", project.name);
        const description = createElement(
            "p",
            "",
            project.description || "No description"
        );

        const deadline = createElement(
            "p",
            "deadline",
            `Deadline: ${formatDate(project.deadline)}`
        );

        const status = createElement(
            "span",
            `dashboard-status ${getStatusClass(project.status)}`,
            project.status
        );

        const actions = createElement("div", "project-actions");

        const manageButton = createElement("button", "", "Manage Tasks");

        manageButton.addEventListener("click", () => {
            window.location.href = `tasks.html?projectId=${project.id}`;
        });

        actions.appendChild(manageButton);

        card.append(title, description, deadline, status, actions);
        projectsList.appendChild(card);
    });
}



function displayRecentTasks() {
    recentTasksList.innerHTML = "";

    const recent = [...tasks]
        .sort((a, b) => Number(b.id) - Number(a.id))
        .slice(0, 5);

    if (recent.length === 0) {
        recentTasksList.appendChild(
            createElement("p", "empty-message", "No tasks yet.")
        );
        return;
    }

    recent.forEach(task => {
        const item = createElement("div", "dashboard-list-item");

        const info = createElement("div", "dashboard-item-info");

        const title = createElement("h3", "", task.title);
        const project = createElement(
            "p",
            "",
            `Project: ${task.project_name || "Unknown project"}`
        );

        info.append(title, project);

        const status = createElement(
            "span",
            `dashboard-status ${getStatusClass(task.status)}`,
            task.status
        );

        item.append(info, status);
        recentTasksList.appendChild(item);
    });
}



function displayUpcomingDeadlines() {
    upcomingDeadlines.innerHTML = "";

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const events = [];

    projects.forEach(project => {
        const date = getDateValue(project.deadline);

        if (date && date >= today && project.status !== "Completed") {
            events.push({
                title: project.name,
                type: "Project",
                date,
                url: `tasks.html?projectId=${project.id}`
            });
        }
    });

    tasks.forEach(task => {
        const date = getDateValue(task.deadline);

        if (date && date >= today && task.status !== "Completed") {
            events.push({
                title: task.title,
                type: "Task",
                date,
                url: task.project_id
                    ? `tasks.html?projectId=${task.project_id}`
                    : "all-tasks.html"
            });
        }
    });

    events.sort((a, b) => a.date - b.date);

    const upcoming = events.slice(0, 5);

    if (upcoming.length === 0) {
        upcomingDeadlines.appendChild(
            createElement("p", "empty-message", "No upcoming deadlines. You're all caught up!")
        );
        return;
    }

    upcoming.forEach(event => {
        const item = createElement("div", "dashboard-list-item");

        const info = createElement("div", "dashboard-item-info");

        const title = createElement("h3", "", event.title);
        const type = createElement("p", "", event.type);

        info.append(title, type);

        const date = createElement(
            "span",
            "deadline-date",
            formatDate(event.date)
        );

        item.append(info, date);

        item.addEventListener("click", () => {
            window.location.href = event.url;
        });

        item.style.cursor = "pointer";

        upcomingDeadlines.appendChild(item);
    });
}



async function addProject() {
    const name = prompt("Enter project name:");

    if (!name || !name.trim()) return;

    const description = prompt("Enter project description:") || "";
    const deadline = prompt("Deadline (YYYY-MM-DD), or leave empty:") || "";

    if (deadline && !isValidDate(deadline)) {
        alert("Invalid date. Use YYYY-MM-DD.");
        return;
    }

    try {
        await apiRequest(`${API_URL}/projects`, {
            method: "POST",
            body: JSON.stringify({
                name: name.trim(),
                description,
                deadline: deadline || null
            })
        });

        alert("Project added successfully!");
        await loadDashboard();

    } catch (error) {
        alert(error.message);
    }
}

function isValidDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));

    return date.getUTCFullYear() === year &&
        date.getUTCMonth() === month - 1 &&
        date.getUTCDate() === day;
}


async function quickAddTask() {
    if (projects.length === 0) {
        alert("Create a project first before adding a task.");
        return;
    }

    const projectOptions = projects
        .map(project => `${project.id}: ${project.name}`)
        .join("\n");

    const projectId = prompt(
        `Enter the project ID for this task:\n\n${projectOptions}`
    );

    if (!projectId) return;

    const project = projects.find(
        item => String(item.id) === projectId.trim()
    );

    if (!project) {
        alert("Invalid project ID.");
        return;
    }

    const title = prompt("Enter task title:");

    if (!title || !title.trim()) return;

    const description = prompt("Enter task description:") || "";
    const deadline = prompt("Deadline (YYYY-MM-DD), or leave empty:") || "";

    if (deadline && !isValidDate(deadline)) {
        alert("Invalid date. Use YYYY-MM-DD.");
        return;
    }

    try {
        await apiRequest(`${API_URL}/tasks/project/${project.id}`, {
            method: "POST",
            body: JSON.stringify({
                title: title.trim(),
                description,
                deadline: deadline || null
            })
        });

        alert("Task added successfully!");
        await loadDashboard();

    } catch (error) {
        alert(error.message);
    }
}


document.getElementById("quickAddProject")
    ?.addEventListener("click", addProject);

document.getElementById("quickAddTask")
    ?.addEventListener("click", quickAddTask);

document.getElementById("addProjectBtn")
    ?.addEventListener("click", addProject);



displayUser();
loadDashboard();
