
const token = localStorage.getItem("token");

if (!token) {
    window.location.href = "login.html";
}

const API_URL = "http://localhost:3000/api";

const profileForm = document.getElementById("profileForm");
const passwordForm = document.getElementById("passwordForm");

const profileMessage = document.getElementById("profileMessage");
const passwordMessage = document.getElementById("passwordMessage");

const usernameInput = document.getElementById("username");
const emailInput = document.getElementById("email");

function showMessage(element, message, success = false) {
    element.textContent = message;
    element.className = success
        ? "form-message success"
        : "form-message error";
}

function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "login.html";
}

document.getElementById("logoutBtn")?.addEventListener("click", logout);

async function loadUser() {
    try {
        const response = await fetch(`${API_URL}/auth/me`, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        if (response.status === 401) {
            logout();
            return;
        }

        const user = await response.json();

        if (!response.ok) {
            throw new Error(user.message || "Could not load account.");
        }

        usernameInput.value = user.username || "";
        emailInput.value = user.email || "";

        document.getElementById("accountId").textContent = user.id ?? "-";
        document.getElementById("accountUsername").textContent = user.username || "-";
        document.getElementById("accountEmail").textContent = user.email || "-";

        const createdAt = user.created_at
            ? new Date(user.created_at).toLocaleDateString()
            : "-";

        document.getElementById("createdAt").textContent = createdAt;

        const welcomeUser = document.getElementById("welcomeUser");
        const userAvatar = document.getElementById("userAvatar");

        if (welcomeUser) {
            welcomeUser.textContent = user.username || "User";
        }

        if (userAvatar) {
            userAvatar.textContent = (user.username || "U")
                .charAt(0)
                .toUpperCase();
        }

        localStorage.setItem("user", JSON.stringify(user));

    } catch (error) {
        console.error("Load User Error:", error);
        showMessage(profileMessage, error.message);
    }
}

profileForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const username = usernameInput.value.trim();
    const email = emailInput.value.trim();

    if (!username || !email) {
        showMessage(profileMessage, "Please fill in all fields.");
        return;
    }

    try {
        const response = await fetch(`${API_URL}/auth/profile`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({ username, email })
        });

        const data = await response.json();

        if (response.status === 401) {
            logout();
            return;
        }

        if (!response.ok) {
            throw new Error(data.message || "Profile update failed.");
        }

        showMessage(
            profileMessage,
            data.message || "Profile updated successfully!",
            true
        );

        await loadUser();

    } catch (error) {
        showMessage(profileMessage, error.message);
    }
});

passwordForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const currentPassword =
        document.getElementById("currentPassword").value;

    const newPassword =
        document.getElementById("newPassword").value;

    const confirmPassword =
        document.getElementById("confirmPassword").value;

    if (!currentPassword || !newPassword || !confirmPassword) {
        showMessage(passwordMessage, "Please fill in all password fields.");
        return;
    }

    if (newPassword.length < 8) {
        showMessage(passwordMessage, "New password must be at least 8 characters.");
        return;
    }

    if (newPassword !== confirmPassword) {
        showMessage(passwordMessage, "New passwords do not match.");
        return;
    }

    try {
        const response = await fetch(`${API_URL}/auth/password`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({
                currentPassword,
                newPassword
            })
        });

        const data = await response.json();

        if (response.status === 401) {
            logout();
            return;
        }

        if (!response.ok) {
            throw new Error(data.message || "Password update failed.");
        }

        showMessage(
            passwordMessage,
            data.message || "Password changed successfully!",
            true
        );

        passwordForm.reset();

    } catch (error) {
        showMessage(passwordMessage, error.message);
    }
});

loadUser();
