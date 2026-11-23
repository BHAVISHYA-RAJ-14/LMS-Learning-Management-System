// ============================================================
// payment.js - Razorpay-branded demo checkout (no real transactions)
// ============================================================

let pendingPaymentCourse = null;
let paymentSuccessCallback = null;

function openRazorpaySimulation(course, onSuccess) {
  if (!course || typeof onSuccess !== "function") {
    throw new Error("A course and payment success handler are required.");
  }

  pendingPaymentCourse = course;
  paymentSuccessCallback = onSuccess;

  let modal = document.getElementById("checkoutModal");
  if (!modal) {
    modal = document.createElement("div");
    modal.id = "checkoutModal";
    modal.className = "modal-overlay";
    document.body.appendChild(modal);
  }

  const price = (course.price || 4999).toLocaleString("en-IN");
  modal.innerHTML = `
    <div class="modal-box animate-in" role="dialog" aria-modal="true" aria-labelledby="checkoutTitle">
      <div class="checkout-heading">
        <div>
          <h3 id="checkoutTitle">Complete your purchase</h3>
          <p class="muted">Secure checkout simulation</p>
        </div>
        <button class="btn-ghost" type="button" onclick="closeRazorpaySimulation()" aria-label="Close checkout">&times;</button>
      </div>

      <div class="razorpay-brand-row">
        <strong class="razorpay-wordmark">Razorpay</strong>
        <span class="badge badge-grey">TEST MODE</span>
      </div>

      <div class="checkout-course-summary">
        <h4>${course.title}</h4>
        <p class="muted">${course.code} &bull; ${course.instructor}</p>
        <div class="checkout-total">
          <span>Course access</span>
          <strong>₹${price}</strong>
        </div>
      </div>

      <div class="form-group">
        <label for="paymentMethod">Payment method</label>
        <select id="paymentMethod">
          <option value="upi">UPI</option>
          <option value="card">Debit or credit card</option>
          <option value="netbanking">Net banking</option>
        </select>
      </div>
      <p class="checkout-demo-note">Demo only. No payment details are collected and no money will be charged.</p>
      <div id="checkoutError" class="alert-error" role="alert" style="display:none;"></div>
      <div class="modal-actions">
        <button class="btn-secondary" type="button" onclick="closeRazorpaySimulation()">Cancel</button>
        <button class="btn-primary" type="button" onclick="confirmRazorpaySimulation()">Pay ₹${price} (Demo)</button>
      </div>
    </div>
  `;

  modal.style.display = "flex";
  const paymentMethod = document.getElementById("paymentMethod");
  if (paymentMethod) paymentMethod.focus();
}

function closeRazorpaySimulation() {
  const modal = document.getElementById("checkoutModal");
  if (modal) modal.style.display = "none";
  pendingPaymentCourse = null;
  paymentSuccessCallback = null;
}

function confirmRazorpaySimulation() {
  const errorBox = document.getElementById("checkoutError");
  if (!pendingPaymentCourse || !paymentSuccessCallback) {
    if (errorBox) {
      errorBox.textContent = "Checkout session expired. Please reopen checkout and try again.";
      errorBox.style.display = "block";
    }
    return;
  }

  try {
    addCourseToList("lms_purchased", pendingPaymentCourse.id);
    addCourseToList("lms_enrolled", pendingPaymentCourse.id);
  } catch (error) {
    console.error("Could not save simulated purchase:", error);
    if (errorBox) {
      errorBox.textContent = "We couldn't save this purchase. Please check browser storage and try again.";
      errorBox.style.display = "block";
    }
    return;
  }

  const onSuccess = paymentSuccessCallback;
  closeRazorpaySimulation();
  onSuccess();
  alert("Demo payment successful. Course access has been added to your profile.");
}

function addCourseToList(storageKey, courseId) {
  const defaultValue = storageKey === "lms_enrolled" ? "[\"CRS-001\"]" : "[]";
  const ids = JSON.parse(localStorage.getItem(storageKey) || defaultValue);
  if (!Array.isArray(ids) || ids.some(id => typeof id !== "string")) {
    throw new Error(`Invalid course list stored under ${storageKey}.`);
  }
  if (!ids.includes(courseId)) {
    ids.push(courseId);
    localStorage.setItem(storageKey, JSON.stringify(ids));
  }
}
