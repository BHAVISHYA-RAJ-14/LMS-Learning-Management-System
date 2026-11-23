// ============================================================
// assignments.js - Assignments Tracker, Submission Workflow & Progress
// ============================================================

let assignmentList = [];
let activeUser = null;
let currentFilter = "all";
let pendingAsnId = null;

document.addEventListener("DOMContentLoaded", async () => {
  activeUser = checkAuth();
  if (!activeUser) return;

  setupFilterTabs();
  buildSubmissionModal();
  await loadAssignments();
});

async function loadAssignments() {
  const container = document.getElementById("assignmentsList") || document.getElementById("asnList");
  try {
    const res = await fetch("./data/assignments.json");
    if (!res.ok) throw new Error("Could not access assignments database");
    assignmentList = await res.json();
    updateAssignmentFilterCounts();
    renderAssignments();
  } catch (err) {
    console.error(err);
    if (container) {
      container.innerHTML = '<div class="alert-error">Failed to load assignment records. Please run via a local HTTP server.</div>';
    }
  }
}

function updateAssignmentFilterCounts() {
  const subs = getSubmissions();
  const counts = {
    all: assignmentList.length,
    pending: assignmentList.filter(a => !subs[submissionKey(a.id)] && daysLeft(a.dueDate) >= 0).length,
    submitted: assignmentList.filter(a => !!subs[submissionKey(a.id)]).length,
    overdue: assignmentList.filter(a => !subs[submissionKey(a.id)] && daysLeft(a.dueDate) < 0).length
  };
  const labels = {
    all: "All Assignments",
    pending: `${lmsIcon("clock")}Pending Tasks`,
    submitted: `${lmsIcon("circle-check")}Submitted`,
    overdue: `${lmsIcon("alert")}Overdue`
  };

  document.querySelectorAll(".asn-filter-tab").forEach(tab => {
    const filter = tab.dataset.filter || "all";
    if (Object.prototype.hasOwnProperty.call(counts, filter)) {
      tab.innerHTML = `${labels[filter]} (${counts[filter]})`;
    }
  });
}

function setupFilterTabs() {
  const tabs = document.querySelectorAll(".asn-filter-tab");
  tabs.forEach(tab => {
    tab.addEventListener("click", () => {
      tabs.forEach(t => t.classList.remove("active"));
      tab.classList.add("active");
      currentFilter = tab.dataset.filter || "all";
      renderAssignments();
    });
  });
}

function renderAssignments() {
  const container = document.getElementById("assignmentsList") || document.getElementById("asnList");
  const progressText = document.getElementById("asnProgress");
  const pbar = document.getElementById("pbar");
  const subs = getSubmissions();

  const isStudent = activeUser.role === "student";

  // Calculate submission stats
  const total = assignmentList.length;
  const submittedCount = assignmentList.filter(a => subs[submissionKey(a.id)]).length;
  const pct = total > 0 ? Math.round((submittedCount / total) * 100) : 0;

  if (progressText) {
    progressText.innerHTML = `<strong>${submittedCount} of ${total} assignments submitted</strong> (${pct}% completed)`;
  }
  if (pbar) {
    pbar.style.width = pct + "%";
  }

  // Filter list
  let displayed = assignmentList.filter(a => {
    const sub = subs[submissionKey(a.id)];
    const d = daysLeft(a.dueDate);
    const isOverdue = !sub && d < 0;

    if (currentFilter === "submitted") return !!sub;
    if (currentFilter === "pending") return !sub && !isOverdue;
    if (currentFilter === "overdue") return isOverdue;
    return true; // all
  });

  if (!container) return;

  if (displayed.length === 0) {
    container.innerHTML = `
      <div class="card" style="text-align:center;padding:2.5rem 1rem;">
        <div class="empty-state-icon">${lmsIcon("circle-check")}</div>
        <h4>No assignments in this category</h4>
        <p class="muted">Check the other filter tabs or relax—you have no pending tasks here.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = displayed.map((a, i) => {
    const sub = subs[submissionKey(a.id)];
    const d = daysLeft(a.dueDate);
    const isOverdue = !sub && d < 0;
    const badgeCls = sub ? "badge-green" : isOverdue ? "badge-red" : d <= 3 ? "badge-orange" : "badge-grey";
    const badgeText = sub
      ? `${lmsIcon("circle-check")}Submitted`
      : isOverdue
        ? `Overdue by ${Math.abs(d)} days`
        : d === 0
          ? "Due Today"
          : `${d} days left`;

    let actionBtn = "";
    if (isStudent) {
      if (sub) {
        actionBtn = `
          <div style="text-align:right;">
            <span class="badge badge-green submission-status">${lmsIcon("circle-check")}Submitted &bull; ${sub.date}</span>
            <p class="muted" style="font-size:0.8rem;margin-top:0.25rem;">File: ${sub.file}</p>
          </div>
        `;
      } else {
        actionBtn = `
          <button class="btn-primary" onclick="openSubmitModal('${a.id}', '${a.title.replace(/'/g, "\\'")}')" style="white-space:nowrap;">
            ${lmsIcon("file-up")}Upload file
          </button>
        `;
      }
    } else {
      actionBtn = `<span class="badge badge-grey">Faculty View Mode</span>`;
    }

    return `
      <div class="card assignment-item-card animate-in" style="animation-delay:${i * 0.07}s;margin-bottom:1rem;">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:0.75rem;">
          <div style="flex:1;min-width:280px;">
            <div style="display:flex;align-items:center;gap:0.6rem;flex-wrap:wrap;">
              <span class="badge badge-grey">${a.courseId}</span>
              <span class="badge ${badgeCls}">${badgeText}</span>
            </div>
            <h3 style="margin-top:0.5rem;font-size:1.2rem;color:var(--text);">${a.title}</h3>
            <p style="font-size:0.95rem;color:var(--text-secondary);margin:0.5rem 0;line-height:1.5;">${a.description}</p>
            <div class="muted" style="font-size:0.85rem;">
              Due Date: <strong>${a.dueDate}</strong> &bull; Maximum Evaluation: <strong>${a.maxMarks || 50} Marks</strong>
            </div>
          </div>
          <div style="display:flex;align-items:center;justify-content:flex-end;">
            ${actionBtn}
          </div>
        </div>
      </div>
    `;
  }).join("");
}

function buildSubmissionModal() {
  let modal = document.getElementById("submissionModal");
  if (!modal) {
    modal = document.createElement("div");
    modal.id = "submissionModal";
    modal.className = "modal-overlay";
    modal.style.display = "none";
    document.body.appendChild(modal);
  }

  modal.innerHTML = `
    <div class="modal-box assignment-modal animate-in" role="dialog" aria-modal="true" aria-labelledby="modalAsnTitle">
      <div class="modal-heading">
        <div>
          <p class="modal-eyebrow">Assignment submission</p>
          <h3 id="modalAsnTitle">Upload your file</h3>
        </div>
        <button class="btn-ghost modal-close" type="button" onclick="closeSubmitModal()" aria-label="Close upload dialog">${lmsIcon("x")}</button>
      </div>

      <div class="assignment-upload">
        <label for="assignmentFile">Assignment file</label>
        <label class="assignment-upload-control" for="assignmentFile">
          <input type="file" id="assignmentFile" required aria-describedby="selectedFileName uploadNote" />
          <span class="assignment-upload-content">
            <span class="assignment-upload-icon">${lmsIcon("file-up")}</span>
            <span>
              <strong>Select a file from your device</strong>
              <span class="upload-subtext">Choose the deliverable you want to submit</span>
            </span>
          </span>
        </label>
        <p id="selectedFileName" class="selected-file-name" aria-live="polite">No file selected</p>
        <p id="uploadNote" class="upload-demo-note">Demo mode records the file name only; file contents are not sent to a server.</p>
      </div>

      <div id="submitModalError" class="alert-error" role="alert" style="display:none;margin-top:0.5rem;"></div>

      <div class="modal-actions">
        <button class="btn-secondary" type="button" onclick="closeSubmitModal()">Cancel</button>
        <button class="btn-primary" id="confirmSubmitBtn" type="button" onclick="confirmAssignmentSubmission()">${lmsIcon("file-up")}Submit assignment</button>
      </div>
    </div>
  `;
}

function openSubmitModal(id, title) {
  pendingAsnId = id;
  const modal = document.getElementById("submissionModal");
  const titleEl = document.getElementById("modalAsnTitle");
  const fileInput = document.getElementById("assignmentFile");
  const selectedFileName = document.getElementById("selectedFileName");
  const errBox = document.getElementById("submitModalError");

  if (titleEl) titleEl.textContent = "Submit: " + title;
  if (fileInput) fileInput.value = "";
  if (selectedFileName) selectedFileName.textContent = "No file selected";
  if (errBox) errBox.style.display = "none";

  if (fileInput) {
    fileInput.onchange = () => {
      const file = fileInput.files && fileInput.files[0];
      if (selectedFileName) selectedFileName.textContent = file ? file.name : "No file selected";
    };
  }
  if (modal) modal.style.display = "flex";
}

function closeSubmitModal() {
  const modal = document.getElementById("submissionModal");
  if (modal) modal.style.display = "none";
}

function confirmAssignmentSubmission() {
  const fileInput = document.getElementById("assignmentFile");
  const errBox = document.getElementById("submitModalError");

  const selectedFile = fileInput && fileInput.files ? fileInput.files[0] : null;
  if (!pendingAsnId || !assignmentList.some(assignment => assignment.id === pendingAsnId)) {
    if (errBox) {
      errBox.textContent = "Select a valid assignment before submitting.";
      errBox.style.display = "block";
    }
    return;
  }
  if (!selectedFile) {
    if (errBox) {
      errBox.textContent = "Choose a file to submit.";
      errBox.style.display = "block";
    }
    return;
  }

  const subs = getSubmissions();
  subs[submissionKey(pendingAsnId)] = {
    file: selectedFile.name,
    size: selectedFile.size,
    type: selectedFile.type,
    date: new Date().toLocaleDateString("en-IN")
  };

  localStorage.setItem("lms_submissions", JSON.stringify(subs));
  updateAssignmentFilterCounts();
  closeSubmitModal();
  alert("Assignment file recorded successfully.");
  renderAssignments();
}
