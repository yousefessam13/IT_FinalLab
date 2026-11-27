const API_URL = "/api/tasks";
const token = localStorage.getItem("token");

if (!token) {
    window.location.href = "login.html";
}

const tasksList = document.getElementById("tasksList");
const searchInput = document.getElementById("searchInput");
const statusFilter = document.getElementById("statusFilter");
const sortFilter = document.getElementById("sortFilter");

let tasks = [];

document.getElementById("logoutBtn").addEventListener("click", logout);

function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "login.html";
}

async function loadUser() {
    try {
        const response = await fetch("/api/auth/me", {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        if (response.status === 401) {
            logout();
            return;
        }

        if (!response.ok) {
            throw new Error("Failed to load user");
        }

        const user = await response.json();

        document.getElementById("welcomeUser").textContent =
            "Welcome, " + user.username;

        document.getElementById("userAvatar").textContent =
            user.username.charAt(0).toUpperCase();

        localStorage.setItem("user", JSON.stringify(user));

    } catch (error) {
        console.error(error);
    }
}


async function loadTasks() {
    try {
        const response = await fetch(API_URL, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        if (response.status === 401) {
            logout();
            return;
        }

        if (!response.ok) {
            throw new Error("Failed to load tasks");
        }

        tasks = await response.json();

        updateStats();
        displayTasks();

    } catch (error) {
        console.error(error);
        tasksList.textContent = "Unable to load tasks.";
    }
}

function updateStats() {
    document.getElementById("totalTasks").textContent = tasks.length;

    document.getElementById("inProgressTasks").textContent =
        tasks.filter(task => task.status === "In Progress").length;

    document.getElementById("completedTasks").textContent =
        tasks.filter(task => task.status === "Completed").length;
}

function getFilteredTasks() {
    let filtered = [...tasks];

    const search = searchInput.value.toLowerCase().trim();
    const selectedStatus = statusFilter.value;
    const selectedSort = sortFilter.value;

    if (search) {
        filtered = filtered.filter(task =>
            task.title.toLowerCase().includes(search) ||
            (task.project_name || "").toLowerCase().includes(search)
        );
    }

    if (selectedStatus !== "All") {
        filtered = filtered.filter(task =>
            task.status === selectedStatus
        );
    }

    if (selectedSort === "newest") {
        filtered.sort((a, b) => b.id - a.id);
    }

    if (selectedSort === "oldest") {
        filtered.sort((a, b) => a.id - b.id);
    }

    if (selectedSort === "deadline") {
        filtered.sort((a, b) => {
            const dateA = a.deadline
                ? new Date(a.deadline).getTime()
                : Infinity;

            const dateB = b.deadline
                ? new Date(b.deadline).getTime()
                : Infinity;

            return dateA - dateB;
        });
    }

    return filtered;
}

function displayTasks() {
    tasksList.innerHTML = "";

    const filteredTasks = getFilteredTasks();

    if (filteredTasks.length === 0) {
        const empty = document.createElement("p");
        empty.className = "empty-message";
        empty.textContent = tasks.length === 0
            ? "No tasks found. Add tasks from your projects."
            : "No matching tasks found.";

        tasksList.appendChild(empty);
        return;
    }

    filteredTasks.forEach(task => {
        const card = document.createElement("div");
        card.className = "task-card";

        const info = document.createElement("div");
        info.className = "task-info";

        const title = document.createElement("h3");
        title.textContent = task.title;

        const description = document.createElement("p");
        description.textContent =
            task.description || "No description provided.";

        const project = document.createElement("span");
        project.className = "task-project";
        project.textContent = "Project: " + task.project_name;

        const deadline = document.createElement("span");
        deadline.className = "task-deadline";
        deadline.textContent =
            "Deadline: " +
            (task.deadline
                ? String(task.deadline).slice(0, 10)
                : "Not specified");

        info.append(title, description, project, deadline);

        const controls = document.createElement("div");
        controls.className = "task-controls";

        const status = document.createElement("select");
        status.className = "task-status";

        ["Pending", "In Progress", "Completed"].forEach(value => {
            const option = document.createElement("option");
            option.value = value;
            option.textContent = value;
            status.appendChild(option);
        });

        status.value = task.status;

        status.addEventListener("change", () => {
            updateTaskStatus(task.id, status.value);
        });

        const deleteBtn = document.createElement("button");
        deleteBtn.textContent = "Delete";
        deleteBtn.className = "delete-btn";

        deleteBtn.addEventListener("click", () => {
            deleteTask(task.id);
        });

        controls.append(status, deleteBtn);
        card.append(info, controls);
        tasksList.appendChild(card);
    });
}

async function updateTaskStatus(id, status) {
    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({ status })
        });

        const result = await response.json();

        if (response.status === 401) {
            logout();
            return;
        }

        if (!response.ok) {
            throw new Error(result.message || "Failed to update task");
        }

        await loadTasks();

    } catch (error) {
        alert(error.message);
        await loadTasks();
    }
}

async function deleteTask(id) {
    if (!confirm("Are you sure you want to delete this task?")) {
        return;
    }

    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: "DELETE",
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        const result = await response.json();

        if (response.status === 401) {
            logout();
            return;
        }

        if (!response.ok) {
            throw new Error(result.message || "Failed to delete task");
        }

        alert("Task deleted successfully!");
        await loadTasks();

    } catch (error) {
        alert(error.message);
    }
}


searchInput.addEventListener("input", displayTasks);
statusFilter.addEventListener("change", displayTasks);
sortFilter.addEventListener("change", displayTasks);

loadUser();
loadTasks();
