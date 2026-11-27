
const token = localStorage.getItem("token");

if (!token) {
    window.location.href = "login.html";
}

const calendarGrid = document.getElementById("calendarGrid");
const monthYear = document.getElementById("monthYear");
const eventsList = document.getElementById("eventsList");

let currentDate = new Date();
let selectedDate = null;
let events = [];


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

function formatDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}


async function loadCalendarEvents() {
    try {
        const headers = {
            Authorization: `Bearer ${token}`
        };

        const [projectsResponse, tasksResponse] = await Promise.all([
            fetch("/api/projects", { headers }),
            fetch("/api/tasks", { headers })
        ]);

        if (
            projectsResponse.status === 401 ||
            tasksResponse.status === 401
        ) {
            logout();
            return;
        }

        if (!projectsResponse.ok || !tasksResponse.ok) {
            throw new Error("Failed to load calendar information");
        }

        const projects = await projectsResponse.json();
        const tasks = await tasksResponse.json();

        events = [];

        projects.forEach(project => {
            if (project.deadline) {
                events.push({
                    id: `project-${project.id}`,
                    title: project.name,
                    type: "Project",
                    date: String(project.deadline).slice(0, 10),
                    status: project.status,
                    projectId: project.id
                });
            }
        });

        tasks.forEach(task => {
            if (task.deadline) {
                events.push({
                    id: `task-${task.id}`,
                    title: task.title,
                    type: "Task",
                    date: String(task.deadline).slice(0, 10),
                    status: task.status,
                    projectName: task.project_name,
                    projectId: task.project_id
                });
            }
        });

        renderCalendar();
        showUpcomingEvents();

    } catch (error) {
        console.error(error);
        calendarGrid.textContent = "Unable to load calendar.";
        eventsList.textContent = "Unable to load events.";
    }
}


function renderCalendar() {
    calendarGrid.innerHTML = "";

    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    monthYear.textContent = currentDate.toLocaleDateString("en-US", {
        month: "long",
        year: "numeric"
    });

    const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

    weekdays.forEach(day => {
        const weekday = document.createElement("div");
        weekday.className = "weekday";
        weekday.textContent = day;
        calendarGrid.appendChild(weekday);
    });

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const previousMonthDays = new Date(year, month, 0).getDate();

  
    for (let i = firstDay - 1; i >= 0; i--) {
        const day = previousMonthDays - i;
        const date = new Date(year, month - 1, day);
        createDayCell(date, true);
    }

   
    for (let day = 1; day <= daysInMonth; day++) {
        const date = new Date(year, month, day);
        createDayCell(date, false);
    }

  
    const totalCells = firstDay + daysInMonth;
    const remaining = (7 - (totalCells % 7)) % 7;

    for (let day = 1; day <= remaining; day++) {
        const date = new Date(year, month + 1, day);
        createDayCell(date, true);
    }
}

function createDayCell(date, outsideMonth) {
    const dateString = formatDate(date);

    const dayEvents = events.filter(event =>
        event.date === dateString
    );

    const cell = document.createElement("button");
    cell.type = "button";
    cell.className = "calendar-day";

    if (outsideMonth) {
        cell.classList.add("outside-month");
    }

    const todayString = formatDate(new Date());

    if (dateString === todayString) {
        cell.classList.add("today");
    }

    if (selectedDate === dateString) {
        cell.classList.add("selected");
    }

    const number = document.createElement("span");
    number.className = "day-number";
    number.textContent = date.getDate();

    cell.appendChild(number);

    if (dayEvents.length > 0) {
        const dots = document.createElement("div");
        dots.className = "event-dots";

        dayEvents.slice(0, 3).forEach(event => {
            const dot = document.createElement("span");
            dot.className = event.type === "Project"
                ? "project-dot"
                : "task-dot";

            dots.appendChild(dot);
        });

        cell.appendChild(dots);

        const count = document.createElement("small");
        count.className = "event-count";
        count.textContent = `${dayEvents.length} event${dayEvents.length > 1 ? "s" : ""}`;
        cell.appendChild(count);
    }

    cell.addEventListener("click", () => {
        selectedDate = dateString;
        renderCalendar();
        showEventsForDate(dateString);
    });

    calendarGrid.appendChild(cell);
}


function showEventsForDate(dateString) {
    const date = new Date(dateString + "T00:00:00");

    document.getElementById("selectedDateTitle").textContent =
        date.toLocaleDateString("en-US", {
            weekday: "long",
            month: "long",
            day: "numeric"
        });

    document.getElementById("selectedDateDescription").textContent =
        "Deadlines on this date";

    const dayEvents = events.filter(event =>
        event.date === dateString
    );

    displayEvents(dayEvents);
}


function displayEvents(items) {
    eventsList.innerHTML = "";

    if (items.length === 0) {
        const empty = document.createElement("p");
        empty.className = "empty-message";
        empty.textContent = "No events scheduled for this date.";
        eventsList.appendChild(empty);
        return;
    }

    items.forEach(event => {
        const card = document.createElement("div");
        card.className = "event-card";

        const type = document.createElement("span");
        type.className = event.type === "Project"
            ? "event-type project-type"
            : "event-type task-type";
        type.textContent = event.type;

        const title = document.createElement("h3");
        title.textContent = event.title;

        const status = document.createElement("p");
        status.textContent = "Status: " + event.status;

        card.append(type, title);

        if (event.type === "Task" && event.projectName) {
            const project = document.createElement("p");
            project.textContent = "Project: " + event.projectName;
            card.appendChild(project);
        }

        card.appendChild(status);

        const openButton = document.createElement("button");
        openButton.className = "event-open-btn";
        openButton.textContent = "Open " + event.type;

        openButton.addEventListener("click", () => {
            if (event.projectId) {
                window.location.href =
                    `tasks.html?projectId=${event.projectId}`;
            }
        });

        card.appendChild(openButton);
        eventsList.appendChild(card);
    });
}

function showUpcomingEvents() {
    const today = formatDate(new Date());

    const upcoming = events
        .filter(event => event.date >= today)
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(0, 8);

    document.getElementById("selectedDateTitle").textContent =
        "Upcoming Events";

    document.getElementById("selectedDateDescription").textContent =
        "Your next deadlines";

    displayEvents(upcoming);
}


document.getElementById("prevMonth").addEventListener("click", () => {
    currentDate.setMonth(currentDate.getMonth() - 1);
    selectedDate = null;
    renderCalendar();
    showUpcomingEvents();
});

document.getElementById("nextMonth").addEventListener("click", () => {
    currentDate.setMonth(currentDate.getMonth() + 1);
    selectedDate = null;
    renderCalendar();
    showUpcomingEvents();
});

document.getElementById("todayBtn").addEventListener("click", () => {
    currentDate = new Date();
    selectedDate = formatDate(currentDate);
    renderCalendar();
    showEventsForDate(selectedDate);
});


loadUser();
loadCalendarEvents();
