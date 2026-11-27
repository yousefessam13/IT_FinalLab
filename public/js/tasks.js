
const token = localStorage.getItem("token");

const params = new URLSearchParams(window.location.search);
const projectId = params.get("projectId");

const tasksList = document.getElementById("tasksList");
const taskForm = document.getElementById("taskForm");

if (!token) {
    window.location.href = "login.html";
}

if (!projectId || !/^\d+$/.test(projectId)) {
    alert("Invalid project ID");
    window.location.href = "index.html";
}

document.getElementById("backBtn").addEventListener("click", () => {
    window.location.href = "index.html";
});

const headers = {
    "Authorization": `Bearer ${token}`,
    "Content-Type": "application/json"
};


async function loadTasks() {
    try {
        const response = await fetch(
            `/api/tasks/project/${projectId}`,
            { headers }
        );

        if (response.status === 401) {
            localStorage.removeItem("token");
            localStorage.removeItem("user");
            window.location.href = "login.html";
            return;
        }

        if (!response.ok) {
            throw new Error("Unable to load tasks");
        }

        const tasks = await response.json();

        displayTasks(tasks);

    } catch (error) {
        tasksList.textContent = error.message;
        console.error(error);
    }
}

function displayTasks(tasks) {
    tasksList.innerHTML = "";

    if (tasks.length === 0) {
        tasksList.innerHTML =
            "<p>No tasks yet. Add your first task!</p>";
        return;
    }

    tasks.forEach(task => {
        const card = document.createElement("div");
        card.className = "task-card";

        const title = document.createElement("h4");
        title.textContent = task.title;

        const description = document.createElement("p");
        description.textContent =
            task.description || "No description";

        const deadline = document.createElement("p");
        deadline.textContent =
            "Deadline: " +
            (task.deadline
                ? String(task.deadline).slice(0, 10)
                : "Not specified");

        const status = document.createElement("p");
        status.className = "task-status";
        status.textContent = "Status: " + task.status;

        const actions = document.createElement("div");
        actions.className = "task-actions";

        const select = document.createElement("select");

        ["Pending", "In Progress", "Completed"].forEach(value => {
            const option = document.createElement("option");
            option.value = value;
            option.textContent = value;

            if (task.status === value) {
                option.selected = true;
            }

            select.appendChild(option);
        });

        select.addEventListener("change", async () => {
            await updateTask(task.id, { status: select.value });
        });

        const editBtn = document.createElement("button");
        editBtn.className = "edit-btn";
        editBtn.textContent = "Edit";

        editBtn.addEventListener("click", async () => {
            const newTitle = prompt("New task title:", task.title);

            if (newTitle === null || !newTitle.trim()) return;

            const newDescription = prompt(
                "New description:",
                task.description || ""
            );

            if (newDescription === null) return;

            await updateTask(task.id, {
                title: newTitle.trim(),
                description: newDescription
            });
        });

        const deleteBtn = document.createElement("button");
        deleteBtn.className = "delete-btn";
        deleteBtn.textContent = "Delete";

        deleteBtn.addEventListener("click", async () => {
            if (confirm("Delete this task?")) {
                await deleteTask(task.id);
            }
        });

        actions.append(select, editBtn, deleteBtn);

        card.append(title, description, deadline, status, actions);

        tasksList.appendChild(card);
    });
}

taskForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const title = document.getElementById("taskTitle").value;
    const description =
        document.getElementById("taskDescription").value;
    const deadline =
        document.getElementById("taskDeadline").value;

    try {
        const response = await fetch(
            `/api/tasks/project/${projectId}`,
            {
                method: "POST",
                headers,
                body: JSON.stringify({
                    title,
                    description,
                    deadline: deadline || null
                })
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message);
        }

        alert("Task added successfully!");

        taskForm.reset();
        await loadTasks();

    } catch (error) {
        alert(error.message);
    }
});


async function updateTask(id, data) {
    try {
        const response = await fetch(`/api/tasks/${id}`, {
            method: "PUT",
            headers,
            body: JSON.stringify(data)
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message);
        }

        await loadTasks();

    } catch (error) {
        alert(error.message);
    }
}


async function deleteTask(id) {
    try {
        const response = await fetch(`/api/tasks/${id}`, {
            method: "DELETE",
            headers
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message);
        }

        await loadTasks();

    } catch (error) {
        alert(error.message);
    }
}

loadTasks();
