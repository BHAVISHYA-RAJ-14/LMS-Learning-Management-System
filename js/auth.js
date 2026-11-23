// ============================================================
// auth.js - Authentication, Route Guarding, Theme & Global Utilities
// Zero-Dependency Client-Side Architecture for GLA LMS
// ============================================================

/**
 * Authenticates user credentials against users.json database
 * Supports quick redirect to previous page or dashboard
 */
async function handleLogin(event) {
  event.preventDefault();
  const emailInput = document.getElementById("email").value.trim().toLowerCase();
  const passwordInput = document.getElementById("password").value.trim();
  const errorMessage = document.getElementById("error-msg");

  if (!emailInput || !passwordInput) {
    errorMessage.textContent = "Please provide both institutional email and password.";
    errorMessage.style.display = "block";
    return;
  }

  try {
    const response = await fetch("./data/users.json");
    if (!response.ok) throw new Error("Could not access user directory");
    const users = await response.json();

    // Match username and password (support teacher@password123 and faculty@password123 for faculty)
    const matchedUser = users.find((u) => {
      const usernameMatch = u.username.toLowerCase() === emailInput;
      const passMatch = u.password === passwordInput || 
                        (u.role === "teacher" && (passwordInput === "teacher@password123" || passwordInput === "faculty@password123"));
      return usernameMatch && passMatch;
    });

    if (matchedUser) {
      sessionStorage.setItem("currentUser", JSON.stringify(matchedUser));
      sessionStorage.setItem("userRole", matchedUser.role);

      // Check if user was trying to access a specific page before login
      const redirectUrl = sessionStorage.getItem("lms_redirect");
      if (redirectUrl) {
        sessionStorage.removeItem("lms_redirect");
        window.location.href = redirectUrl;
      } else {
        window.location.href = "dashboard.html";
      }
    } else {
      errorMessage.textContent = "Invalid institutional credentials. Please check and retry.";
      errorMessage.style.display = "block";
    }
  } catch (err) {
    console.error("Auth Exception:", err);
    errorMessage.textContent = "Authentication service temporarily unavailable. Please run via a local HTTP server.";
    errorMessage.style.display = "block";
  }
}

/**
 * Route guard utility
 * @param {Array<string>} allowedRoles List of roles permitted to view the page
 * @param {boolean} allowGuest If true, unauthenticated users are allowed (guest mode)
 * @returns {object|null} Current user or null
 */
function checkAuth(allowedRoles = [], allowGuest = false) {
  const user = JSON.parse(sessionStorage.getItem("currentUser"));
  if (!user) {
    if (allowGuest) {
      updateNavForGuest();
      return null;
    }
    // Store current page as redirect target
    sessionStorage.setItem("lms_redirect", window.location.pathname.split("/").pop() || "courses.html");
    window.location.href = "login.html";
    return null;
  }

  // Check role-based access control (RBAC)
  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    alert("Access restricted for your account tier (" + user.role + ").");
    window.location.href = "courses.html";
    return null;
  }

  updateNavForUser(user);
  return user;
}

/**
 * Check if a user is currently logged in
 * @returns {boolean}
 */
function isLoggedIn() {
  return !!sessionStorage.getItem("currentUser");
}

/**
 * Get current logged in user object or null
 */
function getCurrentUser() {
  try {
    return JSON.parse(sessionStorage.getItem("currentUser"));
  } catch (e) {
    return null;
  }
}

/**
 * Session termination
 */
function handleLogout() {
  sessionStorage.removeItem("currentUser");
  sessionStorage.removeItem("userRole");
  sessionStorage.removeItem("lms_redirect");
  window.location.href = "index.html";
}

/**
 * Theme handling with persistence in localStorage
 */
function applyTheme(mode) {
  document.documentElement.setAttribute("data-theme", mode);
  localStorage.setItem("lms_theme", mode);
}

// Immediately apply saved theme to avoid flash
applyTheme(localStorage.getItem("lms_theme") || "light");

/**
 * Submission isolation per student in localStorage
 */
function submissionKey(asnId) {
  const user = getCurrentUser();
  return (user ? user.id : "guest") + ":" + asnId;
}

function getSubmissions() {
  try {
    return JSON.parse(localStorage.getItem("lms_submissions") || "{}");
  } catch (e) {
    return {};
  }
}

function daysLeft(dateStr) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(dateStr);
  target.setHours(0, 0, 0, 0);
  return Math.round((target - today) / 86400000);
}

/**
 * Helper to update navbar for guest users
 */
function updateNavForGuest() {
  const sessionBadge = document.querySelector(".session-badge");
  if (sessionBadge) {
    sessionBadge.textContent = "Guest Mode";
    sessionBadge.className = "badge badge-grey session-badge";
  }
  const userDisplay = document.getElementById("navUserName");
  if (userDisplay) userDisplay.textContent = "";
  const authButton = document.getElementById("navAuthBtn");
  if (authButton) {
    authButton.textContent = "Login";
    authButton.onclick = () => { window.location.href = "login.html"; };
  }
}

/**
 * Helper to update navbar for logged in users
 */
function updateNavForUser(user) {
  const userDisplay = document.getElementById("navUserName");
  if (userDisplay) {
    const displayName = (user.name || user.username || "Account").replace(/^(Prof\.|Dr\.)\s*/, "").split(" ")[0];
    userDisplay.textContent = displayName + " (" + user.role + ")";
  }
  const authButton = document.getElementById("navAuthBtn");
  if (authButton) {
    authButton.textContent = "Logout";
    authButton.onclick = handleLogout;
  }
}

/**
 * Inject Dark/Light toggle and navbar interactivity on page load
 */
document.addEventListener("DOMContentLoaded", () => {
  const links = document.querySelector(".nav-links");
  if (links && !document.getElementById("themeBtn")) {
    const li = document.createElement("li");
    li.innerHTML = '<button class="btn-ghost theme-toggle-btn" id="themeBtn" title="Toggle color mode" aria-label="Toggle theme"></button>';
    links.insertBefore(li, links.lastElementChild);
    const btn = document.getElementById("themeBtn");
    const updateLabel = () => {
      const isDark = document.documentElement.dataset.theme === "dark";
      btn.innerHTML = isDark
        ? `${lmsIcon("sun")}<span>Light</span>`
        : `${lmsIcon("moon")}<span>Dark</span>`;
    };
    updateLabel();
    btn.addEventListener("click", () => {
      const newMode = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      applyTheme(newMode);
      updateLabel();
    });
  }
});
