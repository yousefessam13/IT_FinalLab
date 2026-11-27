
const API_URL = "/api/projects";
const token = localStorage.getItem("token");

if (!token) {
    window.location.href = "login.html";
}

const projectsList = document.getElementById("projectsList");
const addProjectBtn = document.getElementById("addProjectBtn");
const searchInput = document.getElementById("searchInput");
const statusFilter = document.getElementById("statusFilter");
const sortFilter = document.getElementById("sortFilter");

let projects = [];

document.getElementById("logoutBtn").addEventListener("click", () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "login.html";
});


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
            throw new Error("Unable to load user");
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

function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "login.html";
}


async function loadProjects() {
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
            throw new Error("Failed to load projects");
        }

        projects = await response.json();

        updateProjectStats();
        displayProjects();

    } catch (error) {
        console.error(error);
        projectsList.textContent = "Unable to load projects.";
    }
}


function updateProjectStats() {
    const total = projects.length;

    const inProgress = projects.filter(
        project => project.status === "In Progress"
    ).length;

    const completed = projects.filter(
        project => project.status === "Completed"
    ).length;

    document.getElementById("totalProjects").textContent = total;
    document.getElementById("inProgressProjects").textContent = inProgress;
    document.getElementById("completedProjects").textContent = completed;
}


function getFilteredProjects() {
    let filtered = [...projects];

    const searchText = searchInput.value.toLowerCase().trim();
    const selectedStatus = statusFilter.value;
    const selectedSort = sortFilter.value;

    if (searchText) {
        filtered = filtered.filter(project =>
            project.name.toLowerCase().includes(searchText)
        );
    }

    if (selectedStatus !== "All") {
        filtered = filtered.filter(project =>
            project.status === selectedStatus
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


function displayProjects() {
    projectsList.innerHTML = "";

    const filteredProjects = getFilteredProjects();

    if (filteredProjects.length === 0) {
        const emptyMessage = document.createElement("p");
        emptyMessage.className = "empty-message";
        emptyMessage.textContent = projects.length === 0
            ? "No projects yet. Create your first project!"
            : "No matching projects found.";

        projectsList.appendChild(emptyMessage);
        return;
    }

    filteredProjects.forEach(project => {
        const card = document.createElement("div");
        card.className = "project-card";

        const title = document.createElement("h3");
        title.textContent = project.name;

        const description = document.createElement("p");
        description.textContent =
            project.description || "No description provided.";

        const deadline = document.createElement("p");
        deadline.className = "deadline";
        deadline.textContent =
            "Deadline: " +
            (project.deadline
                ? String(project.deadline).slice(0, 10)
                : "Not specified");

        const status = document.createElement("span");
        status.className =
            "status-badge " +
            project.status.toLowerCase().replace(" ", "-");
        status.textContent = project.status;

        const actions = document.createElement("div");
        actions.className = "project-actions";

        const tasksBtn = document.createElement("button");
        tasksBtn.textContent = "Manage Tasks";
        tasksBtn.className = "manage-btn";

        tasksBtn.addEventListener("click", () => {
            window.location.href =
                `tasks.html?projectId=${project.id}`;
        });

        const editBtn = document.createElement("button");
        editBtn.textContent = "Edit";
        editBtn.className = "edit-btn";

        editBtn.addEventListener("click", () => {
            editProject(project);
        });

        const deleteBtn = document.createElement("button");
        deleteBtn.textContent = "Delete";
        deleteBtn.className = "delete-btn";

        deleteBtn.addEventListener("click", () => {
            deleteProject(project.id);
        });

        actions.append(tasksBtn, editBtn, deleteBtn);

        card.append(title, description, deadline, status, actions);

        projectsList.appendChild(card);
    });
}


searchInput.addEventListener("input", displayProjects);
statusFilter.addEventListener("change", displayProjects);
sortFilter.addEventListener("change", displayProjects);


addProjectBtn.addEventListener("click", async () => {
    const name = prompt("Enter project name:");

    if (!name || !name.trim()) return;

    const description = prompt("Enter project description:") || "";
    const deadline =
        prompt("Deadline (YYYY-MM-DD), or leave empty:") || "";

    if (deadline && !isValidDate(deadline)) {
        alert("Please enter a valid date in YYYY-MM-DD format.");
        return;
    }

    try {
        const response = await fetch(API_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({
                name: name.trim(),
                description,
                deadline: deadline || null
            })
        });

        const result = await response.json();

        if (response.status === 401) {
            logout();
            return;
        }

        if (!response.ok) {
            throw new Error(result.message || "Failed to add project");
        }

        alert("Project added successfully!");
        await loadProjects();

    } catch (error) {
        alert(error.message);
    }
});

async function editProject(project) {
    const name = prompt("Project name:", project.name);

    if (name === null || !name.trim()) return;

    const description = prompt(
        "Project description:",
        project.description || ""
    );

    if (description === null) return;

    const currentDeadline = project.deadline
        ? String(project.deadline).slice(0, 10)
        : "";

    const deadline = prompt(
        "Deadline (YYYY-MM-DD), or leave empty:",
        currentDeadline
    );

    if (deadline === null) return;

    if (deadline && !isValidDate(deadline)) {
        alert("Please enter a valid date in YYYY-MM-DD format.");
        return;
    }

    const status = prompt(
        "Status: Pending, In Progress, Completed",
        project.status
    );

    if (status === null) return;

    if (!["Pending", "In Progress", "Completed"].includes(status)) {
        alert("Invalid project status.");
        return;
    }

    try {
        const response = await fetch(`${API_URL}/${project.id}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({
                name: name.trim(),
                description,
                deadline: deadline || null,
                status
            })
        });

        const result = await response.json();

        if (response.status === 401) {
            logout();
            return;
        }

        if (!response.ok) {
            throw new Error(result.message || "Failed to update project");
        }

        alert("Project updated successfully!");
        await loadProjects();

    } catch (error) {
        alert(error.message);
    }
}


async function deleteProject(id) {
    const confirmed = confirm(
        "Are you sure you want to delete this project and its tasks?"
    );

    if (!confirmed) return;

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
            throw new Error(result.message || "Failed to delete project");
        }

        alert("Project deleted successfully!");
        await loadProjects();

    } catch (error) {
        alert(error.message);
    }
}

function isValidDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return false;
    }

    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));

    return date.getUTCFullYear() === year &&
        date.getUTCMonth() === month - 1 &&
        date.getUTCDate() === day;
}


loadUser();
loadProjects();
