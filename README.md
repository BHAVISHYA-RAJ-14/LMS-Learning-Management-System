# GLA University LMS — Learning Management System

> **B.Tech CSE 3rd Year Mini Project (Group 5)**  
> **Under the supervision of:** Prof. Yash Singh  
> **Department of Computer Engineering, GLA University, Mathura**

A modern, responsive, zero-dependency, client-side Learning Management System developed purely with **HTML5, CSS3, and ES6 JavaScript**, utilizing a local **JSON database** and `localStorage`/`sessionStorage` for lightweight state persistence.

---

## 👥 Project Team — Group 5

| Member Name | University Roll No | GitHub Feature Branch | Primary Role / Responsibility |
|:---|:---|:---|:---|
| **Bhavishya Raj** (Lead) | `2415000441` | `feature/auth-routing` | Authentication, RBAC Route Guard, Session Isolation, Dashboard Controller |
| **Bhawana Raj** | `2415000446` | `feature/frontend` | Responsive Portals, UI/UX Animation System, Modern CSS Design Architecture |
| **Deepika Saraswat** | `2415000490` | `feature/course-logic` | Course Catalog Engine, Full Module Interface, Enrolled Student Rosters |
| **Chahat Jindal** | `2415000464` | `feature/assessments` | Deliverables Tracker, Submission Modal, Deadline & Progress Logic |

---

## 🚀 Key Features & Updates

### 1. Reordered User Flow & Entry Experience
- **Immediate Course Exploration**: Opening the application loads the **Course Catalog (`index.html`)** first, allowing students and guests to explore all academic curricula without friction.
- **Contextual Authentication**: When an unauthenticated visitor clicks **"Enroll Now"** or **"Buy Course"**, the system remembers their intent and routes them to `login.html`, seamlessly returning them back upon login.

### 2. Dedicated Full-Page Module Interface (`course-detail.html`)
- **Zero-Popup Architecture**: Replaced outdated popup alerts with a dedicated, high-impact module syllabus interface.
- **Estimated Completion Time**: Displays detailed timeline breakdowns (e.g., *14 Weeks, ~56 Hours, recommended 4-5 hrs/week*).
- **Direct Assignment Handoff**: Embedded direct links and handoffs to related course assignments right below the modules.
- **Live Student Roster**: Displays names and initials of students currently enrolled in that specific course.

### 3. Dashboard with Popular Courses & E-Commerce Buy Flow
- **Popular Courses Highlight**: Showcases top 3 in-demand courses (`BCSE0301`, `BCSE2301`, `BCSE2601`) with flame badges and instant purchase buttons.
- **Razorpay Checkout Simulation**: Shared test-mode checkout in Indian Rupees (₹) with UPI, card, and net banking options. It collects no payment details, charges no money, and unlocks access only in local browser storage.
- **Role-Aware Dashboard**: Dynamically adapts cards for **Student**, **Teacher**, and **Administrator** roles.

### 4. Modern UI/UX, Typography & Animations
- **Enlarged Readability Fonts**: Base font scaled up to `1.05rem` with high-contrast text and comfortable line-heights.
- **Clear Responsive UI**: Aligned catalog search and filters, readable action buttons, responsive layouts, and visible keyboard focus states.
- **CSS3 Animations**: Glassmorphism sticky navbar, `fadeInUp` cascades, floating hero particles, and animated progress bars.
- **Next-Page Journey Navigation**: Convenient bottom navigation bars on every page for intuitive user flow.
- **Persistent Dark/Light Mode**: User preference stored in `localStorage` without white flash on reload.

---

## 📂 Project Architecture & Directory Structure

```
LMS-Learning-Management-System/
├── index.html              # High-Impact Animated Course Catalog (Entry Point)
├── courses.html            # Course Catalog & Search/Filter Interface
├── course-detail.html      # Dedicated Full-Page Module & Assignment Interface
├── login.html              # Animated Institutional Portal Login
├── dashboard.html          # Role-Aware Dashboard with Popular Courses & Stats
├── assignments.html        # Deliverables Tracker, Progress Bar & Upload Modal
├── profile.html            # Student/Faculty Profile & Enrollment History
├── css/
│   └── style.css           # Modern CSS Design System, Animations & Themes
├── js/
│   ├── auth.js             # Session Routing, RBAC Guard & Dark Mode Engine
│   ├── payment.js          # Shared Razorpay-branded demo checkout
│   ├── courses.js          # Course Grid, Real-Time Search, Filters & Enrollment
│   ├── course-detail.js    # Completion Time Calculator & Student Roster
│   ├── dashboard.js        # Dynamic Stat Counter & Notice Loader
│   └── assignments.js      # Deadline Badge Engine & Submissions Manager
└── data/
    ├── users.json          # 16 Users (Admins, Teachers, Students)
    ├── courses.json        # 8 Detailed Academic Courses with Student Rosters
    ├── assignments.json    # 8 Course Assignments with Deadlines
    └── announcements.json  # 6 Academic Announcements & Notices
```

---

## 🔑 Test Credentials (Evaluator Demo Access)

| Role | Institutional Email | Password | Features Unlocked |
|:---|:---|:---|:---|
| **Student** | `bhavishya.raj@gla.ac.in` | `student@password123` | Enrolled Courses, Pending Submissions, Assignment Uploads, Profile |
| **Faculty** | `yash.singh@gla.ac.in` | `teacher@password123` | "Courses You Teach", Student Counter, Assignment Creation Overview |
| **Admin** | `admin@gla.ac.in` | `admin@password123` | Full System User Count, Course Management, Announcement Overviews |

> *Tip: On `login.html`, click any of the 1-click **Quick Demo Credentials** buttons at the bottom for instant evaluation access.*

---

## 💻 How to Run Locally

Because the application makes asynchronous `fetch()` calls to load local `.json` files, browsers restrict raw `file:///` URLs due to CORS security policies. Use any of the following standard lightweight methods:

### Method 1: VS Code Live Server (Recommended)
1. Open the project folder in **Visual Studio Code**.
2. Right-click `index.html` and select **"Open with Live Server"**.
3. Your browser will automatically open `http://127.0.0.1:5500/index.html`.

### Method 2: Python HTTP Server (Built-in)
Open PowerShell or Terminal in the project root directory and execute:
```bash
python -m http.server 8000
```
Then navigate to `http://localhost:8000` in your web browser.

### Method 3: Node.js http-server / npx
```bash
npx serve .
```

---

## 🌿 Git Branches & Distribution Guide

Following the 4-member modular GitHub structure:
- **`dev`**: Main active integration branch containing all combined files.
- **`feature/auth-routing`**: Managed by **Bhavishya Raj** (`js/auth.js`, `js/dashboard.js`, `data/users.json`, `data/announcements.json`).
- **`feature/frontend`**: Managed by **Bhawana Raj** (`index.html`, `courses.html`, `login.html`, `dashboard.html`, `assignments.html`, `profile.html`, `css/style.css`).
- **`feature/course-logic`**: Managed by **Deepika Saraswat** (`course-detail.html`, `js/courses.js`, `js/course-detail.js`, `data/courses.json`).
- **`feature/assessments`**: Managed by **Chahat Jindal** (`js/assignments.js`, `data/assignments.json`).

---

## 📜 Academic Integrity & License
Developed for educational evaluation at GLA University, Mathura. Strictly crafted using zero external libraries or heavy dependencies (pure native Web APIs).
