// ============================================================
// courses.js - Course Catalog, Search, Filtering, Enrollment & Buy Flow
// ============================================================

let allCourses = [];
let currentUser = null;

document.addEventListener("DOMContentLoaded", async () => {
  // Allow guest access so users see courses first without logging in
  currentUser = checkAuth([], true);

  await loadCourses();
  setupSearchAndFilters();
});

/**
 * Fetch and render all courses from courses.json
 */
async function loadCourses() {
  const loading = document.getElementById("loadingIndicator");
  const grid = document.getElementById("courseGrid") || document.getElementById("coursesGrid");

  try {
    const response = await fetch("./data/courses.json");
    if (!response.ok) throw new Error("HTTP error " + response.status);
    allCourses = await response.json();
    if (loading) loading.style.display = "none";
    updateFilterCounts();
    renderCourses(allCourses);
  } catch (err) {
    console.error("Course loading error:", err);
    if (loading) {
      loading.textContent = "Could not load courses from ./data/courses.json. Please run via a local HTTP server.";
      loading.className = "alert-error";
    }
  }
}

function updateFilterCounts() {
  const counts = {
    all: allCourses.length,
    popular: allCourses.filter(course => course.popular).length,
    "4credits": allCourses.filter(course => course.credits === 4).length,
    "3credits": allCourses.filter(course => course.credits === 3).length
  };
  const labels = {
    all: "All Modules",
    popular: `${lmsIcon("flame")}Popular Courses`,
    "4credits": `${lmsIcon("book-open")}4 Credits Core`,
    "3credits": `${lmsIcon("file-text")}3 Credits Electives`
  };

  document.querySelectorAll(".filter-chip").forEach(button => {
    const filter = button.dataset.filter || "all";
    if (Object.prototype.hasOwnProperty.call(counts, filter)) {
      button.innerHTML = `${labels[filter]} (${counts[filter]})`;
    }
  });
}

/**
 * Filter setup for search box and category tabs
 */
function setupSearchAndFilters() {
  const searchInput = document.getElementById("search") || document.getElementById("searchBox");
  if (searchInput) {
    searchInput.addEventListener("input", (e) => {
      applyFilters();
    });
  }

  const filterBtns = document.querySelectorAll(".filter-chip");
  filterBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      filterBtns.forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      applyFilters();
    });
  });
}

function applyFilters() {
  const searchInput = document.getElementById("search") || document.getElementById("searchBox");
  const query = (searchInput ? searchInput.value : "").trim().toLowerCase();
  const activeChip = document.querySelector(".filter-chip.active");
  const category = activeChip ? activeChip.dataset.filter : "all";

  let filtered = allCourses.filter(c => {
    const textMatch = 
      c.title.toLowerCase().includes(query) ||
      c.code.toLowerCase().includes(query) ||
      c.instructor.toLowerCase().includes(query) ||
      (c.description && c.description.toLowerCase().includes(query));

    if (!textMatch) return false;

    if (category === "popular") return !!c.popular;
    if (category === "4credits") return c.credits === 4;
    if (category === "3credits") return c.credits === 3;
    return true;
  });

  renderCourses(filtered);
}

/**
 * Render course cards in grid
 */
function renderCourses(list) {
  const grid = document.getElementById("courseGrid") || document.getElementById("coursesGrid");
  const countEl = document.getElementById("courseCount") || document.getElementById("resultCount");
  
  if (countEl) {
    countEl.textContent = `Showing ${list.length} of ${allCourses.length} available academic courses`;
  }

  if (!grid) return;

  if (list.length === 0) {
    grid.innerHTML = `
      <div class="card" style="grid-column: 1 / -1; text-align: center; padding: 3rem 1.5rem;">
        <div class="empty-state-icon">${lmsIcon("search")}</div>
        <h3>No courses found</h3>
        <p class="muted">Try adjusting your search terms or filter selection.</p>
      </div>`;
    return;
  }

  const purchasedList = getPurchasedCourses();
  const enrolledList = getEnrolledCourses();

  grid.innerHTML = list.map((c, idx) => {
    const isPurchased = purchasedList.includes(c.id);
    const isEnrolled = enrolledList.includes(c.id);
    const studentCount = c.activeEnrolled || (c.enrolledStudents && c.enrolledStudents.length) || 0;
    const popularBadge = c.popular ? `<span class="badge badge-orange course-popular-badge">${lmsIcon("flame")}Highly Popular</span>` : "";

    return `
      <article class="course-card animate-in" style="animation-delay: ${idx * 0.08}s;">
        <div class="course-card-top">
          ${popularBadge}
          <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:0.5rem;">
            <span class="badge badge-grey">${c.code}</span>
            <span class="course-credits">${lmsIcon("book-open")}${c.credits} Credits</span>
          </div>
          <h3 class="course-title" style="margin-top:0.6rem;">${c.title}</h3>
          <p class="course-instructor">${lmsIcon("user")}<strong>${c.instructor}</strong></p>
        </div>

        <p class="course-desc">${c.description ? c.description.slice(0, 140) + "..." : "Master curriculum covering real-world application."}</p>

        <div class="course-meta-row">
          <span class="meta-item">${lmsIcon("clock")}${c.duration || "12 weeks"}</span>
          <button class="student-count-btn" onclick="openStudentModal('${c.id}')" title="Click to view enrolled student names">
            ${lmsIcon("users")}${studentCount} enrolled <span class="student-count-action">View roster</span>
          </button>
        </div>

        <div class="course-card-footer">
          <div class="course-price-tag">
            <span class="price-label">Tuition / Access:</span>
            <span class="price-value">₹${(c.price || 4999).toLocaleString("en-IN")}</span>
          </div>

          <div class="course-actions-grid">
            <!-- Full page interface for course modules with completion time & assignments -->
            <a href="course-detail.html?id=${c.id}" class="btn-secondary" style="text-align:center;text-decoration:none;">
              View Modules →
            </a>

            <!-- Buy Course Option -->
            ${isPurchased ? `
              <button class="btn-enrolled" disabled>
                ${lmsIcon("circle-check")}Purchased
              </button>
            ` : `
              <button class="btn-buy" onclick="handleBuyCourse('${c.id}')">
                Buy Course
              </button>
            `}

            <!-- Enroll Option: If guest, redirects to login; if logged in, enrolls -->
            ${isEnrolled ? `
              <button class="btn-enrolled" disabled>
                ${lmsIcon("circle-check")}Enrolled
              </button>
            ` : `
              <button class="btn-enroll" onclick="handleEnrollCourse('${c.id}')">
                Enroll Now
              </button>
            `}
          </div>
        </div>
      </article>
    `;
  }).join("");
}

/**
 * ENROLL FLOW:
 * "Project open krte hi sbse pehle courses ka pg khule fir enroll k baad login page aaye"
 */
function handleEnrollCourse(courseId) {
  const course = allCourses.find(c => c.id === courseId);
  const courseTitle = course ? course.title : "this course";

  if (!isLoggedIn()) {
    // Save target course and redirect to login page
    sessionStorage.setItem("lms_redirect", `course-detail.html?id=${courseId}`);
    alert(`Please sign in to your GLA account to complete enrollment in "${courseTitle}". Redirecting to login page...`);
    window.location.href = "login.html";
    return;
  }

  // User is logged in: record enrollment
  const enrolled = getEnrolledCourses();
  if (!enrolled.includes(courseId)) {
    enrolled.push(courseId);
    localStorage.setItem("lms_enrolled", JSON.stringify(enrolled));
  }

  alert(`You are now enrolled in "${courseTitle}".`);
  renderCourses(allCourses);
}

/**
 * BUY COURSE FLOW:
 * Enables purchasing courses with simulation modal
 */
function handleBuyCourse(courseId) {
  const course = allCourses.find(c => c.id === courseId);
  if (!course) return;

  if (!isLoggedIn()) {
    sessionStorage.setItem("lms_redirect", `course-detail.html?id=${courseId}`);
    alert(`Please sign in to purchase "${course.title}". Redirecting to login...`);
    window.location.href = "login.html";
    return;
  }

  openRazorpaySimulation(course, () => renderCourses(allCourses));
}

/**
 * Display specific course enrolled student list
 * "Specific course me kitne students h unke name aaye view krne pe"
 */
function openStudentModal(courseId) {
  const course = allCourses.find(c => c.id === courseId);
  if (!course) return;

  const students = course.enrolledStudents || [
    "Bhavishya Raj", "Aarav Sharma", "Priya Verma", 
    "Ananya Singh", "Vikram Patel", "Sneha Agarwal"
  ];

  let modal = document.getElementById("studentModal");
  if (!modal) {
    modal = document.createElement("div");
    modal.id = "studentModal";
    modal.className = "modal-overlay";
    document.body.appendChild(modal);
  }

  modal.innerHTML = `
    <div class="modal-box animate-in">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1rem;">
        <div>
          <h3 style="color:var(--primary);">${course.title}</h3>
          <p class="muted">Sample roster (${students.length} names of ${course.activeEnrolled || students.length} enrolled)</p>
        </div>
        <button class="btn-ghost" onclick="closeStudentModal()" style="padding:0.2rem 0.6rem;font-size:1.2rem;">&times;</button>
      </div>

      <div class="student-list-container" style="max-height:300px;overflow-y:auto;padding-right:0.5rem;">
        ${students.map((name, i) => {
          const initials = name.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();
          return `
            <div class="student-list-item" style="display:flex;align-items:center;gap:0.75rem;padding:0.6rem 0;border-bottom:1px solid var(--border);">
              <span class="avatar-sm" style="width:36px;height:36px;border-radius:50%;background:var(--primary-soft);color:var(--primary);display:inline-flex;align-items:center;justify-content:center;font-weight:700;font-size:0.85rem;">
                ${initials}
              </span>
              <div>
                <strong style="font-size:0.95rem;">${name}</strong>
                <p class="muted" style="font-size:0.8rem;">B.Tech CSE &bull; 5th Semester</p>
              </div>
            </div>
          `;
        }).join("")}
      </div>

      <div class="modal-actions" style="margin-top:1.5rem;">
        <a href="course-detail.html?id=${course.id}" class="btn-primary" style="text-decoration:none;">View Full Course Page</a>
        <button class="btn-ghost" onclick="closeStudentModal()">Close</button>
      </div>
    </div>
  `;

  modal.style.display = "flex";
}

function closeStudentModal() {
  const modal = document.getElementById("studentModal");
  if (modal) modal.style.display = "none";
}

function getPurchasedCourses() {
  try {
    return JSON.parse(localStorage.getItem("lms_purchased") || "[]");
  } catch (e) {
    return [];
  }
}

function getEnrolledCourses() {
  try {
    return JSON.parse(localStorage.getItem("lms_enrolled") || "[\"CRS-001\"]");
  } catch (e) {
    return ["CRS-001"];
  }
}
