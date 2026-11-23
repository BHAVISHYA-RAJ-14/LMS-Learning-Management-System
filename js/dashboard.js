// ============================================================
// dashboard.js - Personalized Role-Aware Dashboard Controller
// Displays Metrics, Popular Courses, Deadlines, Announcements & Quick Actions
// ============================================================

let dashboardCourses = [];

document.addEventListener("DOMContentLoaded", async () => {
  // Dashboard requires active authentication
  const user = checkAuth();
  if (!user) return;

  // Header Personalization
  const cleanName = user.name.replace(/^(Prof\.|Dr\.)\s*/, "").split(" ")[0];
  const welcomeEl = document.getElementById("welcome");
  if (welcomeEl) welcomeEl.textContent = `Welcome back, ${cleanName}`;

  const roleLine = document.getElementById("roleLine");
  if (roleLine) {
    const roleCapitalized = user.role.charAt(0).toUpperCase() + user.role.slice(1);
    const semInfo = user.semester ? ` &bull; ${user.semester}` : "";
    const deptInfo = user.department ? ` &bull; ${user.department}` : "";
    roleLine.innerHTML = `${roleCapitalized} Account${semInfo}${deptInfo}`;
  }

  const todayEl = document.getElementById("today");
  if (todayEl) {
    todayEl.textContent = new Date().toLocaleDateString("en-IN", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric"
    });
  }

  // Concurrent data loading via Promise.all
  try {
    const [courses, assignments, notices, users] = await Promise.all([
      fetch("./data/courses.json").then(r => r.json()),
      fetch("./data/assignments.json").then(r => r.json()),
      fetch("./data/announcements.json").then(r => r.json()),
      fetch("./data/users.json").then(r => r.json())
    ]);

    showStats(user, courses, assignments, users);
    showPopularCourses(courses);
    showDeadlines(user, courses, assignments);
    showNotices(notices);
  } catch (err) {
    console.error("Dashboard error:", err);
    const statsBox = document.getElementById("stats");
    if (statsBox) {
      statsBox.innerHTML = '<div class="alert-error" style="grid-column: 1 / -1;">Could not load dashboard data from local database. Please serve with a local HTTP server.</div>';
    }
  }
});

function statBox(value, label, icon) {
  return `
    <div class="stat animate-in">
      <span class="stat-icon">${lmsIcon(icon || "chart")}</span>
      <b>${value}</b>
      <span>${label}</span>
    </div>
  `;
}

function showStats(user, courses, assignments, users) {
  const subs = getSubmissions();
  const submitted = assignments.filter(a => subs[submissionKey(a.id)]).length;
  const overdue = assignments.filter(a => !subs[submissionKey(a.id)] && daysLeft(a.dueDate) < 0).length;
  let html = "";

  if (user.role === "student") {
    html = statBox(courses.length, "Available Courses", "book-open") +
           statBox(assignments.length - submitted, "Pending Tasks", "clipboard") +
           statBox(submitted, "Submitted Tasks", "circle-check") +
           statBox(overdue, "Overdue Tasks", "alert");
  } else if (user.role === "teacher") {
    const mine = courses.filter(c => c.instructor === user.name);
    const students = mine.reduce((sum, c) => sum + (c.activeEnrolled || (c.enrolledStudents ? c.enrolledStudents.length : 0)), 0);
    html = statBox(mine.length, "Courses You Teach", "graduation-cap") +
           statBox(students, "Total Students", "users") +
           statBox(assignments.length, "Assignments Posted", "clipboard") +
           statBox(courses.length, "Catalog Modules", "book-open");
  } else {
    html = statBox(users.length, "Registered Users", "user") +
           statBox(courses.length, "Active Courses", "book-open") +
           statBox(assignments.length, "Assignments Posted", "clipboard") +
           statBox("100%", "System Health", "chart");
  }

  const statsEl = document.getElementById("stats");
  if (statsEl) statsEl.innerHTML = html;
}

/**
 * 2,3 Popular Courses Section on Dashboard
 * "Dashboard me 2,3 popular courses add Krna"
 * "Courses buy krne ka bhi options ho"
 */
function showPopularCourses(courses) {
  const container = document.getElementById("popularCoursesGrid");
  if (!container) return;

  dashboardCourses = courses;
  const allCoursesLink = document.getElementById("allCoursesLink");
  if (allCoursesLink) allCoursesLink.textContent = `View All ${courses.length} Courses →`;

  // Filter 3 popular courses
  const popular = courses.filter(c => c.popular).slice(0, 3);
  const purchased = JSON.parse(localStorage.getItem("lms_purchased") || "[]");

  container.innerHTML = popular.map((c, i) => {
    const isPurchased = purchased.includes(c.id);
    return `
      <div class="popular-dash-card animate-in" style="animation-delay:${i * 0.1}s;">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:0.5rem;">
          <span class="badge badge-orange">${lmsIcon("flame")}Popular Choice</span>
          <span class="badge badge-grey">${c.code}</span>
        </div>
        <h4 style="font-size:1.15rem;color:var(--primary);margin-bottom:0.4rem;">${c.title}</h4>
        <p class="muted" style="font-size:0.9rem;margin-bottom:0.75rem;">
          Instructor: <strong>${c.instructor}</strong> &bull; ${c.credits} Credits &bull; ${lmsIcon("clock")}${c.duration || "12 weeks"}
        </p>
        <p class="dash-course-desc" style="font-size:0.9rem;color:var(--text);margin-bottom:1rem;line-height:1.4;">
          ${c.description ? c.description.slice(0, 110) + "..." : "Master curriculum with direct practical projects."}
        </p>

        <div style="display:flex;justify-content:space-between;align-items:center;border-top:1px solid var(--border);padding-top:0.75rem;flex-wrap:wrap;gap:0.5rem;">
          <div style="font-size:1.1rem;font-weight:700;color:var(--primary);">
            ₹${(c.price || 4999).toLocaleString("en-IN")}
          </div>

          <div style="display:flex;gap:0.5rem;">
            <a href="course-detail.html?id=${c.id}" class="btn-secondary dashboard-course-link">
              View Modules →
            </a>
            ${isPurchased ? `
              <span class="badge badge-green" style="padding:0.4rem 0.6rem;">${lmsIcon("circle-check")}Owned</span>
            ` : `
              <button class="btn-buy" onclick="dashBuyCourse('${c.id}')">
                Buy
              </button>
            `}
          </div>
        </div>
      </div>
    `;
  }).join("");
}

function dashBuyCourse(id) {
  const course = dashboardCourses.find(item => item.id === id);
  if (!course) {
    console.error("Could not find course for simulated checkout:", id);
    return;
  }

  openRazorpaySimulation(course, () => showPopularCourses(dashboardCourses));
}

function showDeadlines(user, courses, assignments) {
  const subs = getSubmissions();
  const box = document.getElementById("deadlines");
  if (!box) return;

  const list = assignments
    .filter(a => user.role !== "student" || !subs[submissionKey(a.id)])
    .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));

  if (list.length === 0) {
    box.innerHTML = `<p class="muted nothing-pending">${lmsIcon("circle-check")}Nothing pending. You are caught up on all deliverables.</p>`;
    return;
  }

  box.innerHTML = list.map(a => {
    const d = daysLeft(a.dueDate);
    const cls = d < 0 ? "badge-red" : d <= 3 ? "badge-orange" : "badge-grey";
    const text = d < 0 ? "Overdue" : d === 0 ? "Due today" : `${d} days left`;
    return `
      <div class="list-row animate-in">
        <div>
          <strong>${a.title}</strong><br>
          <span class="muted">${a.courseId} &bull; Due: ${a.dueDate} &bull; Max: ${a.maxMarks || 50} pts</span>
        </div>
        <span class="badge ${cls}">${text}</span>
      </div>
    `;
  }).join("");
}

function showNotices(notices) {
  const box = document.getElementById("notices");
  if (!box) return;

  box.innerHTML = notices.map(n => `
    <div class="list-row animate-in" style="display:block;padding:0.9rem 0;">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;">
        <strong style="color:var(--text);font-size:1.05rem;">${n.title}</strong>
        <span class="badge badge-grey">${n.date}</span>
      </div>
      <p style="font-size:0.92rem;margin-top:0.35rem;color:var(--text-secondary);line-height:1.45;">${n.text}</p>
    </div>
  `).join("");
}
