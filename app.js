/* =========================================================
   BIKASH12 BAJI
   ROYAL NEON PREMIUM EDITION
   COMPLETE NEW APP.JS
   PART 1 OF 5
========================================================= */

"use strict";

/* =========================================================
   1. SUPABASE CONFIGURATION
========================================================= */

const SUPABASE_URL =
  "https://yfvntswzolcagfauxons.supabase.co";

const SUPABASE_ANON_KEY =
  "sb_publishable_TPjwrOvBZBPffBbfGg2g_A_Zws001wL";

const ADMIN_UID =
  "1470dafc-ecc1-49b7-afc3-6b9662f00015";

/* =========================================================
   2. SUPABASE CLIENT
========================================================= */

if (!window.supabase) {
  throw new Error(
    "Supabase library load হয়নি। Internet connection পরীক্ষা করুন।"
  );
}

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true
    }
  }
);

/* =========================================================
   3. GLOBAL APPLICATION STATE
========================================================= */

let currentUser = null;
let currentPlayer = null;

let isAdmin = false;
let isBlocked = false;

let appInitialized = false;
let applicationLoading = false;

let currentPage = "home";
let walletSettings = null;

/* =========================================================
   4. BASIC HELPERS
========================================================= */

const $ = (id) => document.getElementById(id);

function esc(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (character) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[character]
  );
}

function money(value) {
  const amount = Number(value || 0);

  return "৳ " + amount.toLocaleString("en-IN", {
    maximumFractionDigits: 2
  });
}

function dateText(value) {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "-";

  return date.toLocaleString("en-BD", {
    dateStyle: "medium",
    timeStyle: "short"
  });
}

function notify(message, isError = false) {
  const oldToast = $("appToast");

  if (oldToast) oldToast.remove();

  const toast = document.createElement("div");

  toast.id = "appToast";
  toast.textContent = String(message);

  toast.style.cssText = `
    position:fixed;
    left:50%;
    bottom:25px;
    transform:translateX(-50%);
    z-index:99999;
    max-width:90%;
    padding:13px 20px;
    border-radius:12px;
    background:${isError ? "#8b1e1e" : "#174d37"};
    color:#ffffff;
    font-size:14px;
    text-align:center;
    box-shadow:0 5px 25px #0008;
  `;

  document.body.appendChild(toast);

  setTimeout(() => toast.remove(), 3500);
}

function setMessage(id, message, isError = false) {
  const element = $(id);

  if (!element) return;

  element.textContent = message || "";

  element.style.color = isError
    ? "#ff7777"
    : "#55e6a5";
}

function validBangladeshMobile(number) {
  return /^01[3-9]\d{8}$/.test(
    String(number || "").trim()
  );
}

function getErrorMessage(error) {
  return error?.message ||
    error?.error_description ||
    "দুঃখিত, একটি সমস্যা হয়েছে। আবার চেষ্টা করুন।";
}

/* =========================================================
   5. AUTH SCREEN CONTROL
========================================================= */

function showAuth() {
  const auth = $("authSection");
  const app = $("appSection");

  if (auth) auth.hidden = false;
  if (app) app.hidden = true;

  showAuthTab("login");
}

function showApplication() {
  const auth = $("authSection");
  const app = $("appSection");

  if (auth) auth.hidden = true;
  if (app) app.hidden = false;
}

function showAuthTab(tab) {
  const login = $("loginForm");
  const register = $("registerForm");
  const reset = $("resetForm");

  if (login) login.hidden = tab !== "login";
  if (register) register.hidden = tab !== "register";
  if (reset) reset.hidden = tab !== "reset";

  setMessage("authMessage", "");
}

/* =========================================================
   6. REGISTRATION
========================================================= */

async function registerPlayer(event) {
  if (event) {
    event.preventDefault();
    event.stopPropagation();
  }

  const email = $("registerEmail")?.value.trim() || "";
  const password = $("registerPassword")?.value || "";
  const name = $("registerName")?.value.trim() || "";
  const mobile = $("registerMobile")?.value.trim() || "";

  if (!email || !password || !name || !mobile) {
    setMessage(
      "authMessage",
      "সব তথ্য পূরণ করুন।",
      true
    );
    return;
  }

  if (password.length < 6) {
    setMessage(
      "authMessage",
      "Password কমপক্ষে ৬ অক্ষরের হতে হবে।",
      true
    );
    return;
  }

  if (!validBangladeshMobile(mobile)) {
    setMessage(
      "authMessage",
      "সঠিক বাংলাদেশের মোবাইল নম্বর দিন।",
      true
    );
    return;
  }

  const button = $("registerForm")?.querySelector(
    'button[type="submit"]'
  );

  if (button) button.disabled = true;

  setMessage("authMessage", "Account তৈরি হচ্ছে...");

  try {
    const { data, error } =
      await supabaseClient.auth.signUp({
        email,
        password,
        options: {
          data: {
            display_name: name,
            mobile_number: mobile
          }
        }
      });

    if (error) throw error;

    if (data?.user) {
      setMessage(
        "authMessage",
        data.session
          ? "Registration সফল হয়েছে।"
          : "Registration হয়েছে। Email verification প্রয়োজন হলে Gmail দেখুন।"
      );

      if (data.session) {
        currentUser = data.user;
        await loadApplication();
      }
    }
  } catch (error) {
    console.error("Registration error:", error);

    setMessage(
      "authMessage",
      getErrorMessage(error),
      true
    );
  } finally {
    if (button) button.disabled = false;
  }
}

/* =========================================================
   7. LOGIN
========================================================= */

async function loginPlayer(event) {
  if (event) {
    event.preventDefault();
    event.stopPropagation();
  }

  const emailInput = $("loginEmail");
  const passwordInput = $("loginPassword");

  const button = $("loginForm")?.querySelector(
    'button[type="submit"]'
  );

  const email = emailInput?.value.trim() || "";
  const password = passwordInput?.value || "";

  if (!email || !password) {
    setMessage(
      "authMessage",
      "Email ও Password দিন।",
      true
    );
    return;
  }

  if (button) button.disabled = true;

  setMessage("authMessage", "Login হচ্ছে...");

  try {
    const { data, error } =
      await supabaseClient.auth.signInWithPassword({
        email,
        password
      });

    if (error) throw error;

    if (!data?.user) {
      throw new Error("Login User পাওয়া যায়নি।");
    }

    currentUser = data.user;

    await loadApplication();

  } catch (error) {
    console.error("Login error:", error);

    setMessage(
      "authMessage",
      getErrorMessage(error),
      true
    );

  } finally {
    if (button) button.disabled = false;
  }
}

/* =========================================================
   8. PASSWORD RESET
========================================================= */

async function resetPassword(event) {
  if (event) {
    event.preventDefault();
    event.stopPropagation();
  }

  const email = $("resetEmail")?.value.trim() || "";

  if (!email) {
    setMessage(
      "authMessage",
      "আপনার Gmail দিন।",
      true
    );
    return;
  }

  const button = $("resetForm")?.querySelector(
    'button[type="submit"]'
  );

  if (button) button.disabled = true;

  setMessage(
    "authMessage",
    "Password reset link পাঠানো হচ্ছে..."
  );

  try {
    const { error } =
      await supabaseClient.auth.resetPasswordForEmail(
        email,
        {
          redirectTo: window.location.origin +
            window.location.pathname
        }
      );

    if (error) throw error;

    setMessage(
      "authMessage",
      "Gmail-এ Password Reset Link পাঠানো হয়েছে।"
    );

  } catch (error) {
    console.error("Password reset error:", error);

    setMessage(
      "authMessage",
      getErrorMessage(error),
      true
    );

  } finally {
    if (button) button.disabled = false;
  }
}

/* =========================================================
   PART 1 END
   NEXT: PART 2 — PLAYER PROFILE + APP LOADING
========================================================= */
/* =========================================================
   BIKASH12 BAJI
   ROYAL NEON PREMIUM EDITION
   PART 2 OF 5
========================================================= */

/* =========================================================
   9. LOAD PLAYER PROFILE
========================================================= */

async function loadPlayerProfile() {
  if (!currentUser) {
    throw new Error("Login User পাওয়া যায়নি।");
  }

  const { data, error } = await supabaseClient
    .from("players")
    .select("*")
    .eq("user_id", currentUser.id)
    .maybeSingle();

  if (error) {
    console.error("Player profile error:", error);
    throw error;
  }

  if (!data) {
    if (currentUser.id === ADMIN_UID) {
      currentPlayer = {
        user_id: currentUser.id,
        display_name: "Administrator",
        full_name: "Administrator",
        coins: 0,
        is_active: true
      };

      return;
    }

    throw new Error(
      "আপনার Player Profile পাওয়া যায়নি। Admin-এর সঙ্গে যোগাযোগ করুন।"
    );
  }

  currentPlayer = data;
}

/* =========================================================
   10. ADMIN AND PLAYER STATUS
========================================================= */

function checkAdminStatus() {
  isAdmin = Boolean(
    currentUser &&
    currentUser.id === ADMIN_UID
  );

  return isAdmin;
}

function checkBlockedStatus() {
  if (isAdmin) {
    isBlocked = false;
    return false;
  }

  isBlocked = Boolean(
    currentPlayer &&
    (
      currentPlayer.is_active === false ||
      currentPlayer.status === "blocked"
    )
  );

  return isBlocked;
}

/* =========================================================
   11. UPDATE HEADER INFORMATION
========================================================= */

function updateHeader() {
  const nameElement = $("headerPlayerName");
  const balanceElement = $("headerBalance");
  const adminButton = $("adminMenuBtn");

  const playerName =
    currentPlayer?.full_name ||
    currentPlayer?.display_name ||
    currentUser?.email ||
    "Player";

  const coins = Number(
    currentPlayer?.coins ??
    currentPlayer?.balance ??
    0
  );

  if (nameElement) {
    nameElement.textContent = playerName;
  }

  if (balanceElement) {
    balanceElement.textContent = money(coins);
  }

  if (adminButton) {
    adminButton.hidden = !isAdmin;
  }
}

/* =========================================================
   12. LOAD APPLICATION
========================================================= */

async function loadApplication() {
  if (applicationLoading) return;

  applicationLoading = true;

  try {
    if (!currentUser) {
      const { data, error } =
        await supabaseClient.auth.getSession();

      if (error) throw error;

      currentUser = data?.session?.user || null;
    }

    if (!currentUser) {
      showAuth();
      return;
    }

    checkAdminStatus();

    await loadPlayerProfile();

    checkBlockedStatus();

    updateHeader();

    showApplication();

    if (isBlocked) {
      notify(
        "আপনার Account সাময়িকভাবে বন্ধ। Support-এ যোগাযোগ করুন।",
        true
      );

      await showPage("support");
    } else {
      await showPage("home");
    }

  } catch (error) {
    console.error("Application loading error:", error);

    showAuth();

    setMessage(
      "authMessage",
      getErrorMessage(error),
      true
    );

  } finally {
    applicationLoading = false;
  }
}

/* =========================================================
   13. LOGOUT
========================================================= */

async function logoutPlayer() {
  try {
    const { error } =
      await supabaseClient.auth.signOut();

    if (error) throw error;

    currentUser = null;
    currentPlayer = null;

    isAdmin = false;
    isBlocked = false;

    currentPage = "home";

    showAuth();

    notify("Logout সফল হয়েছে।");

  } catch (error) {
    console.error("Logout error:", error);

    notify(getErrorMessage(error), true);
  }
}

/* =========================================================
   14. PAGE ELEMENT FINDER
========================================================= */

function pageElement(page) {
  const pageMap = {
    home: "homePage",
    aviator: "aviatorPage",
    profile: "profilePage",
    wallet: "walletPage",
    security: "securityPage",
    bonus: "bonusPage",
    history: "historyPage",
    support: "supportPage",
    about: "aboutPage",
    admin: "adminPage"
  };

  const elementId = pageMap[page];

  return elementId ? $(elementId) : null;
}

/* =========================================================
   15. PAGE NAVIGATION
========================================================= */

async function showPage(page) {
  if (!currentUser) {
    showAuth();
    return;
  }

  if (!pageElement(page)) {
    notify("এই Page পাওয়া যায়নি।", true);
    return;
  }

  if (isBlocked && page !== "support") {
    page = "support";
  }

  if (page === "admin" && !isAdmin) {
    notify("Admin Access অনুমোদিত নয়।", true);
    return;
  }

  document.querySelectorAll(".app-page").forEach((element) => {
    element.hidden = true;
  });

  const target = pageElement(page);

  if (target) {
    target.hidden = false;
  }

  currentPage = page;

  const menu = $("sideMenu");

  if (menu) {
    menu.hidden = true;
  }

  try {
    switch (page) {
      case "home":
        await loadHome();
        break;

      case "aviator":
        await loadAviatorPage();
        break;

      case "profile":
        await loadProfile();
        break;

      case "wallet":
        await loadWallet();
        break;

      case "security":
        await loadSecurityPage();
        break;

      case "bonus":
        await loadBonusPage();
        break;

      case "history":
        await loadHistoryPage();
        break;

      case "support":
        await loadSupportPage();
        break;

      case "about":
        await loadAboutPage();
        break;

      case "admin":
        await loadAdminPanel();
        break;
    }

  } catch (error) {
    console.error("Page loading error:", page, error);

    notify(
      "Page Load করা যায়নি: " + getErrorMessage(error),
      true
    );
  }
}

/* =========================================================
   16. HOME PAGE
========================================================= */

async function loadHome() {
  if (!currentUser) return;

  const nameElement = $("homePlayerName");
  const balanceElement = $("homeBalance");

  const name =
    currentPlayer?.full_name ||
    currentPlayer?.display_name ||
    "Player";

  const coins = Number(
    currentPlayer?.coins ??
    currentPlayer?.balance ??
    0
  );

  if (nameElement) {
    nameElement.textContent = name;
  }

  if (balanceElement) {
    balanceElement.textContent = money(coins);
  }

  updateHeader();
}

/* =========================================================
   17. PROFILE PAGE
========================================================= */

async function loadProfile() {
  if (!currentUser || !currentPlayer) return;

  const container = $("profileContent");

  if (!container) return;

  const name =
    currentPlayer.full_name ||
    currentPlayer.display_name ||
    "";

  const mobile =
    currentPlayer.mobile_number || "";

  const email =
    currentUser.email || "";

  const coins = Number(
    currentPlayer.coins ??
    currentPlayer.balance ??
    0
  );

  container.innerHTML = `
    <div class="royal-card">
      <h2>MY PROFILE</h2>

      <div class="profile-avatar">
        👤
      </div>

      <div class="profile-details">
        <p>
          <strong>Name:</strong>
          ${esc(name)}
        </p>

        <p>
          <strong>Email:</strong>
          ${esc(email)}
        </p>

        <p>
          <strong>Mobile:</strong>
          ${esc(mobile || "Not Added")}
        </p>

        <p>
          <strong>Balance:</strong>
          ${money(coins)}
        </p>

        <p>
          <strong>Account:</strong>
          ${isAdmin ? "Administrator" : "Player"}
        </p>
      </div>

      <form id="profileUpdateForm">

        <label>Full Name</label>

        <input
          id="profileName"
          type="text"
          value="${esc(name)}"
          maxlength="80"
          required
        >

        <label>Mobile Number</label>

        <input
          id="profileMobile"
          type="tel"
          value="${esc(mobile)}"
          maxlength="11"
          placeholder="01XXXXXXXXX"
        >

        <button
          class="royal-button"
          type="submit"
        >
          SAVE PROFILE
        </button>

      </form>

      <p id="profileMessage"></p>
    </div>
  `;

  $("profileUpdateForm")?.addEventListener(
    "submit",
    saveProfile
  );
}

/* =========================================================
   18. SAVE PROFILE
========================================================= */

async function saveProfile(event) {
  if (event) {
    event.preventDefault();
    event.stopPropagation();
  }

  const name = $("profileName")?.value.trim() || "";
  const mobile = $("profileMobile")?.value.trim() || "";

  if (!name) {
    setMessage(
      "profileMessage",
      "আপনার নাম লিখুন।",
      true
    );
    return;
  }

  if (mobile && !validBangladeshMobile(mobile)) {
    setMessage(
      "profileMessage",
      "সঠিক মোবাইল নম্বর দিন।",
      true
    );
    return;
  }

  try {
    setMessage(
      "profileMessage",
      "Profile Update হচ্ছে..."
    );

    const { error } = await supabaseClient.rpc(
      "update_player_profile",
      {
        p_display_name: name,
        p_mobile_number: mobile
      }
    );

    if (error) throw error;

    await loadPlayerProfile();

    updateHeader();

    setMessage(
      "profileMessage",
      "Profile সফলভাবে Update হয়েছে।"
    );

    await loadProfile();

  } catch (error) {
    console.error("Profile update error:", error);

    setMessage(
      "profileMessage",
      getErrorMessage(error),
      true
    );
  }
}

/* =========================================================
   PART 2 END
   NEXT: PART 3 — WALLET + DEPOSIT + WITHDRAWAL
========================================================= */
/* =========================================================
   BIKASH12 BAJI
   ROYAL NEON PREMIUM EDITION
   PART 3 OF 5
========================================================= */

/* =========================================================
   19. LOAD WALLET SETTINGS
========================================================= */

async function getWalletSettings() {
  const { data, error } = await supabaseClient
    .from("virtual_credit_settings")
    .select("*")
    .eq("id", 1)
    .maybeSingle();

  if (error) {
    console.error("Wallet settings error:", error);
    throw error;
  }

  walletSettings = data || {};

  return walletSettings;
}

/* =========================================================
   20. WALLET PAGE
========================================================= */

async function loadWallet() {
  if (!currentUser) return;

  const container = $("walletContent");

  if (!container) return;

  container.innerHTML = `
    <div class="royal-card">
      <h2>MY WALLET</h2>
      <p>Available Balance</p>
      <h1 id="walletBalance">${money(
        currentPlayer?.coins ??
        currentPlayer?.balance ??
        0
      )}</h1>
    </div>

    <div id="walletPaymentArea">
      <p>Payment information লোড হচ্ছে...</p>
    </div>

    <div id="walletForms"></div>

    <div id="depositHistory"></div>

    <div id="withdrawalHistory"></div>
  `;

  try {
    const settings = await getWalletSettings();

    const paymentArea = $("walletPaymentArea");

    if (paymentArea) {
      const bkash = settings.virtual_a || "";
      const nagad = settings.virtual_b || "";

      paymentArea.innerHTML = `
        <div class="royal-card">
          <h3>SELECT PAYMENT METHOD</h3>

          <div class="payment-method-card">
            <h3>🩷 bKash</h3>
            <p>${esc(bkash || "Number not available")}</p>

            ${
              bkash
                ? `<button type="button"
                    class="royal-button"
                    onclick="copyText('${esc(bkash)}')">
                    COPY bKASH NUMBER
                   </button>`
                : ""
            }
          </div>

          <div class="payment-method-card">
            <h3>🟠 Nagad</h3>
            <p>${esc(nagad || "Number not available")}</p>

            ${
              nagad
                ? `<button type="button"
                    class="royal-button"
                    onclick="copyText('${esc(nagad)}')">
                    COPY NAGAD NUMBER
                   </button>`
                : ""
            }
          </div>
        </div>
      `;
    }

    renderWalletForms();

    await loadPlayerDepositHistory();
    await loadPlayerWithdrawalHistory();

  } catch (error) {
    console.error("Wallet loading error:", error);

    if ($("walletPaymentArea")) {
      $("walletPaymentArea").innerHTML = `
        <p class="error-message">
          Wallet Settings লোড করা যায়নি:
          ${esc(getErrorMessage(error))}
        </p>
      `;
    }
  }
}

/* =========================================================
   21. WALLET FORMS
========================================================= */

function renderWalletForms() {
  const container = $("walletForms");

  if (!container) return;

  container.innerHTML = `
    <div class="royal-card">
      <h2>DEPOSIT REQUEST</h2>

      <form id="depositForm">

        <label>Payment Method</label>

        <select id="depositMethod" required>
          <option value="">Select Method</option>
          <option value="bKash">bKash</option>
          <option value="Nagad">Nagad</option>
        </select>

        <label>Deposit Amount</label>

        <input
          id="depositAmount"
          type="number"
          min="1"
          step="1"
          placeholder="Enter Amount"
          required
        >

        <label>Transaction Reference</label>

        <input
          id="depositReference"
          type="text"
          maxlength="100"
          placeholder="Transaction ID / Reference"
        >

        <button
          class="royal-button"
          type="submit"
        >
          SUBMIT DEPOSIT
        </button>

        <p id="depositMessage"></p>
      </form>
    </div>

    <div class="royal-card">
      <h2>WITHDRAWAL REQUEST</h2>

      <form id="withdrawalForm">

        <label>Payment Method</label>

        <select id="withdrawalMethod" required>
          <option value="">Select Method</option>
          <option value="bKash">bKash</option>
          <option value="Nagad">Nagad</option>
        </select>

        <label>Your Mobile Number</label>

        <input
          id="withdrawalMobile"
          type="tel"
          maxlength="11"
          placeholder="01XXXXXXXXX"
          required
        >

        <label>Withdrawal Amount</label>

        <input
          id="withdrawalAmount"
          type="number"
          min="1"
          step="1"
          placeholder="Enter Amount"
          required
        >

        <label>Transaction PIN</label>

        <input
          id="withdrawalPin"
          type="password"
          inputmode="numeric"
          minlength="4"
          maxlength="6"
          placeholder="Enter PIN"
          required
        >

        <button
          class="royal-button"
          type="submit"
        >
          SUBMIT WITHDRAWAL
        </button>

        <p id="withdrawalMessage"></p>
      </form>
    </div>
  `;

  $("depositForm")?.addEventListener(
    "submit",
    submitDeposit
  );

  $("withdrawalForm")?.addEventListener(
    "submit",
    submitWithdrawal
  );
}

/* =========================================================
   22. SUBMIT DEPOSIT
========================================================= */

async function submitDeposit(event) {
  if (event) {
    event.preventDefault();
    event.stopPropagation();
  }

  const method = $("depositMethod")?.value || "";

  const amount = Number(
    $("depositAmount")?.value || 0
  );

  const reference =
    $("depositReference")?.value.trim() || "";

  if (!["bKash", "Nagad"].includes(method)) {
    setMessage(
      "depositMessage",
      "Payment Method নির্বাচন করুন।",
      true
    );
    return;
  }

  if (!Number.isSafeInteger(amount) || amount < 1) {
    setMessage(
      "depositMessage",
      "সঠিক Deposit Amount দিন।",
      true
    );
    return;
  }

  const button = $("depositForm")?.querySelector(
    'button[type="submit"]'
  );

  if (button) button.disabled = true;

  setMessage(
    "depositMessage",
    "Deposit Request পাঠানো হচ্ছে..."
  );

  try {
    const { error } = await supabaseClient.rpc(
      "submit_deposit_request",
      {
        p_method: method,
        p_amount: amount,
        p_reference: reference
      }
    );

    if (error) throw error;

    $("depositForm")?.reset();

    setMessage(
      "depositMessage",
      "Deposit Request সফলভাবে জমা হয়েছে। Admin Approval-এর জন্য অপেক্ষা করুন।"
    );

    await loadPlayerDepositHistory();

  } catch (error) {
    console.error("Deposit error:", error);

    setMessage(
      "depositMessage",
      getErrorMessage(error),
      true
    );
  } finally {
    if (button) button.disabled = false;
  }
}

/* =========================================================
   23. SUBMIT WITHDRAWAL
========================================================= */

async function submitWithdrawal(event) {
  if (event) {
    event.preventDefault();
    event.stopPropagation();
  }

  const method =
    $("withdrawalMethod")?.value || "";

  const mobile =
    $("withdrawalMobile")?.value.trim() || "";

  const amount = Number(
    $("withdrawalAmount")?.value || 0
  );

  const pin =
    $("withdrawalPin")?.value || "";

  if (!["bKash", "Nagad"].includes(method)) {
    setMessage(
      "withdrawalMessage",
      "Payment Method নির্বাচন করুন।",
      true
    );
    return;
  }

  if (!validBangladeshMobile(mobile)) {
    setMessage(
      "withdrawalMessage",
      "সঠিক মোবাইল নম্বর দিন।",
      true
    );
    return;
  }

  if (!Number.isSafeInteger(amount) || amount < 1) {
    setMessage(
      "withdrawalMessage",
      "সঠিক Withdrawal Amount দিন।",
      true
    );
    return;
  }

  if (!/^\d{4,6}$/.test(pin)) {
    setMessage(
      "withdrawalMessage",
      "৪ অথবা ৬ সংখ্যার Transaction PIN দিন।",
      true
    );
    return;
  }

  const button = $("withdrawalForm")?.querySelector(
    'button[type="submit"]'
  );

  if (button) button.disabled = true;

  setMessage(
    "withdrawalMessage",
    "Withdrawal Request পাঠানো হচ্ছে..."
  );

  try {
    const { error } = await supabaseClient.rpc(
      "submit_withdrawal_request",
      {
        p_method: method,
        p_mobile_number: mobile,
        p_amount: amount,
        p_transaction_pin: pin
      }
    );

    if (error) throw error;

    $("withdrawalForm")?.reset();

    setMessage(
      "withdrawalMessage",
      "Withdrawal Request জমা হয়েছে। Admin Review-এর জন্য অপেক্ষা করুন।"
    );

    await loadPlayerWithdrawalHistory();

  } catch (error) {
    console.error("Withdrawal error:", error);

    setMessage(
      "withdrawalMessage",
      getErrorMessage(error),
      true
    );
  } finally {
    if (button) button.disabled = false;
  }
}

/* =========================================================
   24. PLAYER DEPOSIT HISTORY
========================================================= */

async function loadPlayerDepositHistory() {
  const container = $("depositHistory");

  if (!container || !currentUser) return;

  const { data, error } = await supabaseClient
    .from("deposit_requests")
    .select("*")
    .eq("user_id", currentUser.id)
    .order("created_at", { ascending: false })
    .limit(30);

  if (error) {
    console.error("Deposit history error:", error);

    container.innerHTML = `
      <div class="royal-card">
        <h3>DEPOSIT HISTORY</h3>
        <p>History লোড করা যায়নি।</p>
      </div>
    `;

    return;
  }

  const records = data || [];

  container.innerHTML = `
    <div class="royal-card">
      <h3>DEPOSIT HISTORY</h3>

      ${
        records.length
          ? records.map((item) => `
              <div class="history-item">
                <p>
                  <strong>${money(item.amount)}</strong>
                </p>

                <p>
                  Method: ${esc(item.method || "-")}
                </p>

                <p>
                  Status: ${esc(item.status || "pending")}
                </p>

                <p>
                  Date: ${esc(dateText(item.created_at))}
                </p>
              </div>
            `).join("")
          : "<p>No Deposit History Found.</p>"
      }
    </div>
  `;
}

/* =========================================================
   25. PLAYER WITHDRAWAL HISTORY
========================================================= */

async function loadPlayerWithdrawalHistory() {
  const container = $("withdrawalHistory");

  if (!container || !currentUser) return;

  const { data, error } = await supabaseClient
    .from("withdrawal_requests")
    .select("*")
    .eq("user_id", currentUser.id)
    .order("created_at", { ascending: false })
    .limit(30);

  if (error) {
    console.error("Withdrawal history error:", error);

    container.innerHTML = `
      <div class="royal-card">
        <h3>WITHDRAWAL HISTORY</h3>
        <p>History লোড করা যায়নি।</p>
      </div>
    `;

    return;
  }

  const records = data || [];

  container.innerHTML = `
    <div class="royal-card">
      <h3>WITHDRAWAL HISTORY</h3>

      ${
        records.length
          ? records.map((item) => `
              <div class="history-item">
                <p>
                  <strong>${money(item.amount)}</strong>
                </p>

                <p>
                  Method: ${esc(item.method || "-")}
                </p>

                <p>
                  Mobile: ${esc(item.mobile_number || "-")}
                </p>

                <p>
                  Status: ${esc(item.status || "pending")}
                </p>

                <p>
                  Date: ${esc(dateText(item.created_at))}
                </p>
              </div>
            `).join("")
          : "<p>No Withdrawal History Found.</p>"
      }
    </div>
  `;
}

/* =========================================================
   26. COPY PAYMENT NUMBER
========================================================= */

async function copyText(value) {
  try {
    await navigator.clipboard.writeText(
      String(value || "")
    );

    notify("Copy হয়েছে।");

  } catch (error) {
    console.error("Copy error:", error);

    notify(
      "Copy করা যায়নি। নম্বরটি হাতে Copy করুন।",
      true
    );
  }
}

/* =========================================================
   PART 3 END
   NEXT: PART 4 — SECURITY + BONUS + HISTORY + SUPPORT
========================================================= */

/* =========================================================
   BIKASH12 BAJI
   ROYAL NEON PREMIUM EDITION
   PART 4 OF 5
========================================================= */

/* =========================================================
   27. SECURITY PAGE
========================================================= */

async function loadSecurityPage() {
  const container = $("securityContent");

  if (!container) return;

  container.innerHTML = `
    <div class="royal-card">
      <h2>SECURITY SETTINGS</h2>

      <form id="pinSetupForm">
        <h3>SET / CHANGE TRANSACTION PIN</h3>

        <label>New PIN</label>
        <input
          id="newTransactionPin"
          type="password"
          inputmode="numeric"
          minlength="4"
          maxlength="6"
          required
        >

        <label>Confirm PIN</label>
        <input
          id="confirmTransactionPin"
          type="password"
          inputmode="numeric"
          minlength="4"
          maxlength="6"
          required
        >

        <button class="royal-button" type="submit">
          SAVE SECURITY PIN
        </button>

        <p id="pinSetupMessage"></p>
      </form>
    </div>

    <div class="royal-card">
      <h3>PIN RESET REQUEST</h3>

      <form id="pinResetForm">
        <label>Registered Mobile Number</label>

        <input
          id="pinResetMobile"
          type="tel"
          maxlength="11"
          placeholder="01XXXXXXXXX"
          required
        >

        <label>Reason</label>

        <textarea
          id="pinResetReason"
          maxlength="500"
          placeholder="Why do you need a PIN reset?"
        ></textarea>

        <button class="royal-button" type="submit">
          REQUEST PIN RESET
        </button>

        <p id="pinResetMessage"></p>
      </form>
    </div>
  `;

  $("pinSetupForm")?.addEventListener(
    "submit",
    setTransactionPin
  );

  $("pinResetForm")?.addEventListener(
    "submit",
    submitPinResetRequest
  );
}

/* =========================================================
   28. SET TRANSACTION PIN
========================================================= */

async function setTransactionPin(event) {
  if (event) {
    event.preventDefault();
    event.stopPropagation();
  }

  const pin = $("newTransactionPin")?.value || "";
  const confirmPin =
    $("confirmTransactionPin")?.value || "";

  if (!/^\d{4}(\d{2})?$/.test(pin)) {
    setMessage(
      "pinSetupMessage",
      "PIN ৪ অথবা ৬ সংখ্যার হতে হবে।",
      true
    );
    return;
  }

  if (pin !== confirmPin) {
    setMessage(
      "pinSetupMessage",
      "দুটি PIN মিলছে না।",
      true
    );
    return;
  }

  try {
    setMessage(
      "pinSetupMessage",
      "PIN সংরক্ষণ হচ্ছে..."
    );

    const { error } = await supabaseClient.rpc(
      "set_transaction_pin",
      {
        p_pin: pin
      }
    );

    if (error) throw error;

    $("pinSetupForm")?.reset();

    setMessage(
      "pinSetupMessage",
      "Transaction PIN সফলভাবে সংরক্ষিত হয়েছে।"
    );

  } catch (error) {
    console.error("PIN setup error:", error);

    setMessage(
      "pinSetupMessage",
      getErrorMessage(error),
      true
    );
  }
}

/* =========================================================
   29. PIN RESET REQUEST
========================================================= */

async function submitPinResetRequest(event) {
  if (event) {
    event.preventDefault();
    event.stopPropagation();
  }

  const mobile =
    $("pinResetMobile")?.value.trim() || "";

  const reason =
    $("pinResetReason")?.value.trim() || "";

  if (!validBangladeshMobile(mobile)) {
    setMessage(
      "pinResetMessage",
      "সঠিক মোবাইল নম্বর দিন।",
      true
    );
    return;
  }

  if (
    currentPlayer?.mobile_number &&
    currentPlayer.mobile_number !== mobile
  ) {
    setMessage(
      "pinResetMessage",
      "নম্বরটি আপনার Profile-এর নম্বরের সঙ্গে মিলছে না।",
      true
    );
    return;
  }

  try {
    setMessage(
      "pinResetMessage",
      "PIN Reset Request পাঠানো হচ্ছে..."
    );

    const { error } = await supabaseClient.rpc(
      "submit_pin_reset_request",
      {
        p_mobile_number: mobile,
        p_reason: reason
      }
    );

    if (error) throw error;

    $("pinResetForm")?.reset();

    setMessage(
      "pinResetMessage",
      "PIN Reset Request জমা হয়েছে। Admin Approval-এর জন্য অপেক্ষা করুন।"
    );

  } catch (error) {
    console.error("PIN reset error:", error);

    setMessage(
      "pinResetMessage",
      getErrorMessage(error),
      true
    );
  }
}

/* =========================================================
   30. BONUS PAGE
========================================================= */

async function loadBonusPage() {
  const container = $("bonusContent");

  if (!container) return;

  container.innerHTML = `
    <div class="royal-card">
      <h2>APP DOWNLOAD BONUS</h2>

      <h1>৳ 199</h1>

      <p>
        App Download সম্পন্ন করে Screenshot জমা দিন।
        Admin Approval-এর পর Bonus যুক্ত হবে।
      </p>

      <form id="appBonusForm">

        <label>Upload Screenshot</label>

        <input
          id="bonusScreenshot"
          type="file"
          accept="image/*"
          required
        >

        <label>Note (Optional)</label>

        <textarea
          id="bonusNote"
          maxlength="300"
          placeholder="Write a short note"
        ></textarea>

        <button class="royal-button" type="submit">
          SUBMIT BONUS REQUEST
        </button>

        <p id="bonusMessage"></p>

      </form>
    </div>

    <div id="bonusHistory"></div>
  `;

  $("appBonusForm")?.addEventListener(
    "submit",
    submitAppDownloadBonus
  );

  await loadBonusHistory();
}

/* =========================================================
   31. SUBMIT APP DOWNLOAD BONUS
========================================================= */

async function submitAppDownloadBonus(event) {
  if (event) {
    event.preventDefault();
    event.stopPropagation();
  }

  const file = $("bonusScreenshot")?.files?.[0];

  const note = $("bonusNote")?.value.trim() || "";

  if (!file) {
    setMessage(
      "bonusMessage",
      "Screenshot নির্বাচন করুন।",
      true
    );
    return;
  }

  if (!file.type.startsWith("image/")) {
    setMessage(
      "bonusMessage",
      "শুধু Image File Upload করা যাবে।",
      true
    );
    return;
  }

  if (file.size > 5 * 1024 * 1024) {
    setMessage(
      "bonusMessage",
      "Image সর্বোচ্চ ৫ MB হতে পারবে।",
      true
    );
    return;
  }

  const button = $("appBonusForm")?.querySelector(
    'button[type="submit"]'
  );

  if (button) button.disabled = true;

  try {
    setMessage(
      "bonusMessage",
      "Screenshot Upload হচ্ছে..."
    );

    const extension =
      file.name.split(".").pop().toLowerCase();

    const filePath =
      currentUser.id +
      "/" +
      Date.now() +
      "." +
      extension;

    const { error: uploadError } =
      await supabaseClient.storage
        .from("app-download-screenshots")
        .upload(filePath, file, {
          cacheControl: "3600",
          upsert: false
        });

    if (uploadError) throw uploadError;

    const { data: urlData } =
      supabaseClient.storage
        .from("app-download-screenshots")
        .getPublicUrl(filePath);

    const proofUrl = urlData?.publicUrl || "";

    const { error } = await supabaseClient.rpc(
      "submit_app_download_bonus",
      {
        p_screenshot_url: proofUrl,
        p_note: note
      }
    );

    if (error) throw error;

    $("appBonusForm")?.reset();

    setMessage(
      "bonusMessage",
      "Bonus Request জমা হয়েছে। Admin Approval-এর জন্য অপেক্ষা করুন।"
    );

    await loadBonusHistory();

  } catch (error) {
    console.error("Bonus submission error:", error);

    setMessage(
      "bonusMessage",
      getErrorMessage(error),
      true
    );
  } finally {
    if (button) button.disabled = false;
  }
}

/* =========================================================
   32. BONUS HISTORY
========================================================= */

async function loadBonusHistory() {
  const container = $("bonusHistory");

  if (!container || !currentUser) return;

  const { data, error } = await supabaseClient
    .from("app_download_bonus")
    .select("*")
    .eq("user_id", currentUser.id)
    .order("created_at", { ascending: false })
    .limit(20);

  if (error) {
    console.error("Bonus history error:", error);

    container.innerHTML = `
      <div class="royal-card">
        <h3>BONUS HISTORY</h3>
        <p>History লোড করা যায়নি।</p>
      </div>
    `;

    return;
  }

  const records = data || [];

  container.innerHTML = `
    <div class="royal-card">
      <h3>BONUS HISTORY</h3>

      ${
        records.length
          ? records.map((item) => `
              <div class="history-item">
                <p>
                  Amount: ${money(item.amount || 199)}
                </p>

                <p>
                  Status: ${esc(item.status || "pending")}
                </p>

                <p>
                  Date: ${esc(dateText(item.created_at))}
                </p>
              </div>
            `).join("")
          : "<p>No Bonus Request Found.</p>"
      }
    </div>
  `;
}

/* =========================================================
   33. TRANSACTION HISTORY
========================================================= */

async function loadHistoryPage() {
  const container = $("historyContent");

  if (!container || !currentUser) return;

  container.innerHTML = `
    <div class="royal-card">
      <h2>TRANSACTION HISTORY</h2>
      <p>Loading...</p>
    </div>
  `;

  const { data, error } = await supabaseClient
    .from("coin_transactions")
    .select("*")
    .eq("user_id", currentUser.id)
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    console.error("Transaction history error:", error);

    container.innerHTML = `
      <div class="royal-card">
        <h2>TRANSACTION HISTORY</h2>
        <p>History লোড করা যায়নি।</p>
      </div>
    `;

    return;
  }

  const records = data || [];

  container.innerHTML = `
    <div class="royal-card">
      <h2>TRANSACTION HISTORY</h2>

      ${
        records.length
          ? records.map((item) => `
              <div class="history-item">
                <p>
                  <strong>
                    ${money(item.amount)}
                  </strong>
                </p>

                <p>
                  Type:
                  ${esc(item.transaction_type || item.type || "-")}
                </p>

                <p>
                  Description:
                  ${esc(item.description || "-")}
                </p>

                <p>
                  Date:
                  ${esc(dateText(item.created_at))}
                </p>
              </div>
            `).join("")
          : "<p>No Transaction Found.</p>"
      }
    </div>
  `;
}

/* =========================================================
   34. SUPPORT PAGE
========================================================= */

async function loadSupportPage() {
  const container = $("supportContent");

  if (!container || !currentUser) return;

  container.innerHTML = `
    <div class="royal-card">
      <h2>CUSTOMER SUPPORT</h2>

      <form id="supportForm">

        <label>Your Message</label>

        <textarea
          id="supportMessage"
          rows="5"
          maxlength="2000"
          placeholder="Write your message..."
          required
        ></textarea>

        <button class="royal-button" type="submit">
          SEND MESSAGE
        </button>

        <p id="supportFormMessage"></p>
      </form>
    </div>

    <div id="supportHistory"></div>
  `;

  $("supportForm")?.addEventListener(
    "submit",
    submitSupportMessage
  );

  await loadSupportHistory();
}

/* =========================================================
   35. SEND SUPPORT MESSAGE
========================================================= */

async function submitSupportMessage(event) {
  if (event) {
    event.preventDefault();
    event.stopPropagation();
  }

  const message =
    $("supportMessage")?.value.trim() || "";

  if (!message) {
    setMessage(
      "supportFormMessage",
      "আপনার Message লিখুন।",
      true
    );
    return;
  }

  try {
    setMessage(
      "supportFormMessage",
      "Message পাঠানো হচ্ছে..."
    );

    const { error } = await supabaseClient.rpc(
      "submit_support_message",
      {
        p_message: message
      }
    );

    if (error) throw error;

    $("supportForm")?.reset();

    setMessage(
      "supportFormMessage",
      "আপনার Message পাঠানো হয়েছে।"
    );

    await loadSupportHistory();

  } catch (error) {
    console.error("Support message error:", error);

    setMessage(
      "supportFormMessage",
      getErrorMessage(error),
      true
    );
  }
}

/* =========================================================
   36. SUPPORT HISTORY
========================================================= */

async function loadSupportHistory() {
  const container = $("supportHistory");

  if (!container || !currentUser) return;

  const { data, error } = await supabaseClient
    .from("support_messages")
    .select("*")
    .eq("user_id", currentUser.id)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    console.error("Support history error:", error);

    container.innerHTML = `
      <div class="royal-card">
        <h3>MY SUPPORT MESSAGES</h3>
        <p>Message লোড করা যায়নি।</p>
      </div>
    `;

    return;
  }

  const records = data || [];

  container.innerHTML = `
    <div class="royal-card">
      <h3>MY SUPPORT MESSAGES</h3>

      ${
        records.length
          ? records.map((item) => `
              <div class="history-item">
                <p>
                  <strong>You:</strong>
                  ${esc(item.message || "")}
                </p>

                ${
                  item.admin_reply
                    ? `<p>
                        <strong>Admin Reply:</strong>
                        ${esc(item.admin_reply)}
                       </p>`
                    : "<p>Waiting for Admin Reply</p>"
                }

                <p>
                  ${esc(dateText(item.created_at))}
                </p>
              </div>
            `).join("")
          : "<p>No Support Message Found.</p>"
      }
    </div>
  `;
}

/* =========================================================
   37. ABOUT PAGE
========================================================= */

async function loadAboutPage() {
  const container = $("aboutContent");

  if (!container) return;

  container.innerHTML = `
    <div class="royal-card">
      <h2>BIKASH12 BAJI</h2>

      <h3>ROYAL NEON PREMIUM EDITION</h3>

      <p>
        Welcome to BIKASH12 BAJI.
      </p>

      <p>
        Enjoy the platform, manage your profile,
        check your wallet and contact support.
      </p>

      <p>
        Game Coins are Practice Coins.
      </p>

      <p>
        Thank you for being with us.
      </p>
    </div>
  `;
}

/* =========================================================
   PART 4 END
   NEXT: PART 5 — ADMIN + EVENT BINDING + INITIALIZATION
========================================================= */
/* =========================================================
   BIKASH12 BAJI
   ROYAL NEON PREMIUM EDITION
   PART 5 OF 5
========================================================= */

/* =========================================================
   38. ADMIN ACCESS CHECK
========================================================= */

function requireAdmin() {
  if (!currentUser || currentUser.id !== ADMIN_UID) {
    notify("Admin Access অনুমোদিত নয়।", true);
    return false;
  }

  return true;
}

/* =========================================================
   39. ADMIN PANEL
========================================================= */

async function loadAdminPanel() {
  if (!requireAdmin()) return;

  const container = $("adminContent");

  if (!container) return;

  container.innerHTML = `
    <div class="royal-card">
      <h2>👑 ADMIN CONTROL PANEL</h2>
      <p>Welcome, Administrator</p>
    </div>

    <div id="adminPaymentSettings"></div>

    <div id="adminAviatorSettings"></div>

    <div id="adminDepositRequests"></div>

    <div id="adminWithdrawalRequests"></div>

    <div id="adminPlayerSearch"></div>

    <div id="adminBonusRequests"></div>

    <div id="adminPinRequests"></div>

    <div id="adminSupportInbox"></div>
  `;

  await Promise.allSettled([
    loadAdminPaymentSettings(),
    loadAviatorAdminSettings(),
    loadAdminDepositRequests(),
    loadAdminWithdrawalRequests(),
    loadAdminPlayerSearch(),
    loadAdminBonusRequests(),
    loadAdminPinRequests(),
    loadAdminSupportInbox()
  ]);
}

/* =========================================================
   40. ADMIN PAYMENT NUMBER SETTINGS
========================================================= */

async function loadAdminPaymentSettings() {
  if (!requireAdmin()) return;

  const container = $("adminPaymentSettings");

  if (!container) return;

  try {
    const settings = await getWalletSettings();

    container.innerHTML = `
      <div class="royal-card">
        <h3>PAYMENT NUMBER MANAGEMENT</h3>

        <form id="adminPaymentForm">

          <label>bKash Number</label>

          <input
            id="adminBkashNumber"
            type="text"
            maxlength="30"
            value="${esc(settings.virtual_a || "")}"
          >

          <label>Nagad Number</label>

          <input
            id="adminNagadNumber"
            type="text"
            maxlength="30"
            value="${esc(settings.virtual_b || "")}"
          >

          <button class="royal-button" type="submit">
            SAVE PAYMENT NUMBERS
          </button>

          <p id="adminPaymentMessage"></p>
        </form>
      </div>
    `;

    $("adminPaymentForm")?.addEventListener(
      "submit",
      saveAdminPaymentNumber
    );

  } catch (error) {
    console.error("Admin payment settings error:", error);

    container.innerHTML = `
      <div class="royal-card">
        <h3>PAYMENT SETTINGS</h3>
        <p>${esc(getErrorMessage(error))}</p>
      </div>
    `;
  }
}

async function saveAdminPaymentNumber(event) {
  if (event) {
    event.preventDefault();
    event.stopPropagation();
  }

  if (!requireAdmin()) return;

  const bkash =
    $("adminBkashNumber")?.value.trim() || "";

  const nagad =
    $("adminNagadNumber")?.value.trim() || "";

  try {
    setMessage(
      "adminPaymentMessage",
      "Payment Numbers সংরক্ষণ হচ্ছে..."
    );

    const { error } = await supabaseClient
      .from("virtual_credit_settings")
      .upsert(
        {
          id: 1,
          virtual_a: bkash,
          virtual_b: nagad
        },
        {
          onConflict: "id"
        }
      );

    if (error) throw error;

    walletSettings = {
      id: 1,
      virtual_a: bkash,
      virtual_b: nagad
    };

    setMessage(
      "adminPaymentMessage",
      "Payment Numbers সংরক্ষিত হয়েছে।"
    );

  } catch (error) {
    console.error("Save payment number error:", error);

    setMessage(
      "adminPaymentMessage",
      getErrorMessage(error),
      true
    );
  }
}

/* =========================================================
   41. ADMIN AVIATOR SETTINGS
========================================================= */

async function loadAviatorAdminSettings() {
  if (!requireAdmin()) return;

  const container = $("adminAviatorSettings");

  if (!container) return;

  try {
    const { data, error } = await supabaseClient
      .from("game_settings")
      .select("*")
      .eq("game_key", "aviator")
      .maybeSingle();

    if (error) throw error;

    const settings = data || {
      is_enabled: false,
      published_rtp: 70,
      min_bet: 10,
      max_bet: 10000
    };

    container.innerHTML = `
      <div class="royal-card">
        <h3>AVIATOR GAME SETTINGS</h3>

        <form id="adminAviatorForm">

          <label>Game Status</label>

          <select id="adminAviatorEnabled">
            <option value="false"
              ${settings.is_enabled ? "" : "selected"}>
              OFF
            </option>

            <option value="true"
              ${settings.is_enabled ? "selected" : ""}>
              ON
            </option>
          </select>

          <label>Published RTP (%)</label>

          <input
            id="adminAviatorRtp"
            type="number"
            min="1"
            max="100"
            step="0.01"
            value="${esc(settings.published_rtp)}"
            required
          >

          <label>Minimum Bet</label>

          <input
            id="adminAviatorMin"
            type="number"
            min="1"
            value="${esc(settings.min_bet)}"
            required
          >

          <label>Maximum Bet</label>

          <input
            id="adminAviatorMax"
            type="number"
            min="1"
            value="${esc(settings.max_bet)}"
            required
          >

          <button class="royal-button" type="submit">
            SAVE AVIATOR SETTINGS
          </button>

          <p id="adminAviatorMessage"></p>
        </form>

        <p>
          Game settings প্রকাশ্য থাকবে।
          Player outcome গোপনে পরিবর্তনের কোনো নিয়ন্ত্রণ নেই।
        </p>
      </div>
    `;

    $("adminAviatorForm")?.addEventListener(
      "submit",
      saveAviatorAdminSettings
    );

  } catch (error) {
    console.error("Aviator settings error:", error);

    container.innerHTML = `
      <div class="royal-card">
        <h3>AVIATOR SETTINGS</h3>
        <p>${esc(getErrorMessage(error))}</p>
      </div>
    `;
  }
}

async function saveAviatorAdminSettings(event) {
  if (event) {
    event.preventDefault();
    event.stopPropagation();
  }

  if (!requireAdmin()) return;

  const enabled =
    $("adminAviatorEnabled")?.value === "true";

  const rtp = Number(
    $("adminAviatorRtp")?.value
  );

  const minBet = Number(
    $("adminAviatorMin")?.value
  );

  const maxBet = Number(
    $("adminAviatorMax")?.value
  );

  if (
    !Number.isFinite(rtp) ||
    rtp <= 0 ||
    rtp > 100 ||
    !Number.isSafeInteger(minBet) ||
    !Number.isSafeInteger(maxBet) ||
    minBet < 1 ||
    maxBet < minBet
  ) {
    setMessage(
      "adminAviatorMessage",
      "Settings-এর মান সঠিক নয়।",
      true
    );
    return;
  }

  try {
    setMessage(
      "adminAviatorMessage",
      "Settings সংরক্ষণ হচ্ছে..."
    );

    const { error } = await supabaseClient
      .from("game_settings")
      .upsert(
        {
          game_key: "aviator",
          game_name: "ROYAL AVIATOR",
          is_enabled: enabled,
          published_rtp: rtp,
          min_bet: minBet,
          max_bet: maxBet,
          updated_by: currentUser.id,
          updated_at: new Date().toISOString()
        },
        {
          onConflict: "game_key"
        }
      );

    if (error) throw error;

    setMessage(
      "adminAviatorMessage",
      "Aviator Settings সংরক্ষিত হয়েছে।"
    );

  } catch (error) {
    console.error("Aviator save error:", error);

    setMessage(
      "adminAviatorMessage",
      getErrorMessage(error),
      true
    );
  }
}

/* =========================================================
   42. ADMIN DEPOSIT REQUESTS
========================================================= */

async function loadAdminDepositRequests() {
  if (!requireAdmin()) return;

  const container = $("adminDepositRequests");

  if (!container) return;

  const { data, error } = await supabaseClient
    .from("deposit_requests")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    container.innerHTML = `
      <div class="royal-card">
        <h3>DEPOSIT REQUESTS</h3>
        <p>${esc(getErrorMessage(error))}</p>
      </div>
    `;
    return;
  }

  const records = data || [];

  container.innerHTML = `
    <div class="royal-card">
      <h3>DEPOSIT REQUESTS</h3>

      ${
        records.length
          ? records.map((item) => `
              <div class="history-item">
                <p>Amount: ${money(item.amount)}</p>
                <p>Method: ${esc(item.method || "-")}</p>
                <p>User: ${esc(item.user_id)}</p>
                <p>Status: ${esc(item.status || "pending")}</p>

                ${
                  item.status === "pending"
                    ? `
                      <button
                        type="button"
                        class="royal-button"
                        data-admin-action="deposit"
                        data-id="${esc(item.id)}"
                        data-status="approved">
                        APPROVE
                      </button>

                      <button
                        type="button"
                        class="royal-button"
                        data-admin-action="deposit"
                        data-id="${esc(item.id)}"
                        data-status="rejected">
                        REJECT
                      </button>
                    `
                    : ""
                }
              </div>
            `).join("")
          : "<p>No Deposit Requests.</p>"
      }
    </div>
  `;
}

/* =========================================================
   43. ADMIN WITHDRAWAL REQUESTS
========================================================= */

async function loadAdminWithdrawalRequests() {
  if (!requireAdmin()) return;

  const container = $("adminWithdrawalRequests");

  if (!container) return;

  const { data, error } = await supabaseClient
    .from("withdrawal_requests")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    container.innerHTML = `
      <div class="royal-card">
        <h3>WITHDRAWAL REQUESTS</h3>
        <p>${esc(getErrorMessage(error))}</p>
      </div>
    `;
    return;
  }

  const records = data || [];

  container.innerHTML = `
    <div class="royal-card">
      <h3>WITHDRAWAL REQUESTS</h3>

      ${
        records.length
          ? records.map((item) => `
              <div class="history-item">
                <p>Amount: ${money(item.amount)}</p>
                <p>Method: ${esc(item.method || "-")}</p>
                <p>Mobile: ${esc(item.mobile_number || "-")}</p>
                <p>User: ${esc(item.user_id)}</p>
                <p>Status: ${esc(item.status || "pending")}</p>

                ${
                  item.status === "pending"
                    ? `
                      <button
                        type="button"
                        class="royal-button"
                        data-admin-action="withdrawal"
                        data-id="${esc(item.id)}"
                        data-status="approved">
                        MARK PAID
                      </button>

                      <button
                        type="button"
                        class="royal-button"
                        data-admin-action="withdrawal"
                        data-id="${esc(item.id)}"
                        data-status="rejected">
                        REJECT
                      </button>
                    `
                    : ""
                }
              </div>
            `).join("")
          : "<p>No Withdrawal Requests.</p>"
      }
    </div>
  `;
}

/* =========================================================
   44. ADMIN REQUEST REVIEW
========================================================= */

async function reviewAdminRequest(type, id, status) {
  if (!requireAdmin()) return;

  const allowedTypes = {
    deposit: "deposit_requests",
    withdrawal: "withdrawal_requests",
    bonus: "app_download_bonus",
    pin: "pin_reset_requests"
  };

  const table = allowedTypes[type];

  if (!table) {
    notify("Invalid Request Type", true);
    return;
  }

  if (!["approved", "rejected"].includes(status)) {
    notify("Invalid Status", true);
    return;
  }

  if (!confirm(
    "আপনি কি এই Request " + status + " করতে চান?"
  )) {
    return;
  }

  try {
    const { error } = await supabaseClient
      .from(table)
      .update({
        status: status
      })
      .eq("id", id)
      .eq("status", "pending");

    if (error) throw error;

    notify("Request Status Update হয়েছে।");

    await loadAdminPanel();

  } catch (error) {
    console.error("Admin review error:", error);

    notify(getErrorMessage(error), true);
  }
}

/* =========================================================
   45. ADMIN PLAYER SEARCH
========================================================= */

async function loadAdminPlayerSearch() {
  if (!requireAdmin()) return;

  const container = $("adminPlayerSearch");

  if (!container) return;

  container.innerHTML = `
    <div class="royal-card">
      <h3>PLAYER MANAGEMENT</h3>

      <form id="adminPlayerSearchForm">
        <input
          id="adminPlayerSearchInput"
          type="text"
          placeholder="Search Email / Name / User ID"
          required
        >

        <button class="royal-button" type="submit">
          SEARCH PLAYER
        </button>
      </form>

      <div id="adminPlayerResults"></div>
    </div>
  `;

  $("adminPlayerSearchForm")?.addEventListener(
    "submit",
    searchAdminPlayers
  );
}

async function searchAdminPlayers(event) {
  if (event) {
    event.preventDefault();
    event.stopPropagation();
  }

  if (!requireAdmin()) return;

  const query =
    $("adminPlayerSearchInput")?.value.trim() || "";

  const result = $("adminPlayerResults");

  if (!query || !result) return;

  result.innerHTML = "<p>Searching...</p>";

  try {
    let request = supabaseClient
      .from("players")
      .select("*")
      .limit(50);

    if (/^[0-9a-f-]{36}$/i.test(query)) {
      request = request.eq("user_id", query);
    } else {
      request = request.ilike("display_name", `%${query}%`);
    }

    const { data, error } = await request;

    if (error) throw error;

    const players = data || [];

    result.innerHTML = players.length
      ? players.map((player) => `
          <div class="history-item">
            <p>Name: ${esc(
              player.full_name ||
              player.display_name ||
              "-"
            )}</p>

            <p>User ID: ${esc(player.user_id)}</p>

            <p>Balance: ${money(
              player.coins ?? player.balance ?? 0
            )}</p>

            <p>Status:
              ${
                player.is_active === false
                  ? "BLOCKED"
                  : "ACTIVE"
              }
            </p>

            <button
              type="button"
              class="royal-button"
              data-player-action="toggle"
              data-id="${esc(player.user_id)}"
              data-active="${
                player.is_active === false
                  ? "true"
                  : "false"
              }">
              ${
                player.is_active === false
                  ? "UNBLOCK PLAYER"
                  : "BLOCK PLAYER"
              }
            </button>
          </div>
        `).join("")
      : "<p>No Player Found.</p>";

  } catch (error) {
    console.error("Player search error:", error);

    result.innerHTML = `
      <p>${esc(getErrorMessage(error))}</p>
    `;
  }
}

/* =========================================================
   46. BLOCK / UNBLOCK PLAYER
========================================================= */

async function toggleAdminPlayerStatus(userId, makeActive) {
  if (!requireAdmin()) return;

  if (userId === ADMIN_UID) {
    notify("Main Admin Account Block করা যাবে না।", true);
    return;
  }

  if (!confirm(
    makeActive
      ? "এই Player-কে Unblock করবেন?"
      : "এই Player-কে Block করবেন?"
  )) {
    return;
  }

  try {
    const { error } = await supabaseClient
      .from("players")
      .update({
        is_active: makeActive
      })
      .eq("user_id", userId);

    if (error) throw error;

    notify(
      makeActive
        ? "Player Unblocked হয়েছে।"
        : "Player Blocked হয়েছে।"
    );

    await searchAdminPlayers();

  } catch (error) {
    console.error("Player status error:", error);

    notify(getErrorMessage(error), true);
  }
}

/* =========================================================
   47. ADMIN BONUS REQUESTS
========================================================= */

async function loadAdminBonusRequests() {
  if (!requireAdmin()) return;

  const container = $("adminBonusRequests");

  if (!container) return;

  const { data, error } = await supabaseClient
    .from("app_download_bonus")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    container.innerHTML = `
      <div class="royal-card">
        <h3>BONUS REQUESTS</h3>
        <p>${esc(getErrorMessage(error))}</p>
      </div>
    `;
    return;
  }

  const records = data || [];

  container.innerHTML = `
    <div class="royal-card">
      <h3>APP DOWNLOAD BONUS REQUESTS</h3>

      ${
        records.length
          ? records.map((item) => `
              <div class="history-item">
                <p>User: ${esc(item.user_id)}</p>
                <p>Status: ${esc(item.status || "pending")}</p>
                <p>Date: ${esc(dateText(item.created_at))}</p>

                ${
                  item.screenshot_url
                    ? `<a
                        href="${esc(item.screenshot_url)}"
                        target="_blank"
                        rel="noopener">
                        VIEW SCREENSHOT
                       </a>`
                    : ""
                }

                ${
                  item.status === "pending"
                    ? `
                      <button
                        type="button"
                        class="royal-button"
                        data-admin-action="bonus"
                        data-id="${esc(item.id)}"
                        data-status="approved">
                        APPROVE
                      </button>

                      <button
                        type="button"
                        class="royal-button"
                        data-admin-action="bonus"
                        data-id="${esc(item.id)}"
                        data-status="rejected">
                        REJECT
                      </button>
                    `
                    : ""
                }
              </div>
            `).join("")
          : "<p>No Bonus Requests.</p>"
      }
    </div>
  `;
}

/* =========================================================
   48. ADMIN PIN RESET REQUESTS
========================================================= */

async function loadAdminPinRequests() {
  if (!requireAdmin()) return;

  const container = $("adminPinRequests");

  if (!container) return;

  const { data, error } = await supabaseClient
    .from("pin_reset_requests")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    container.innerHTML = `
      <div class="royal-card">
        <h3>PIN RESET REQUESTS</h3>
        <p>${esc(getErrorMessage(error))}</p>
      </div>
    `;
    return;
  }

  const records = data || [];

  container.innerHTML = `
    <div class="royal-card">
      <h3>PIN RESET REQUESTS</h3>

      ${
        records.length
          ? records.map((item) => `
              <div class="history-item">
                <p>User: ${esc(item.user_id)}</p>
                <p>Mobile: ${esc(item.mobile_number || "-")}</p>
                <p>Status: ${esc(item.status || "pending")}</p>

                ${
                  item.status === "pending"
                    ? `
                      <button
                        type="button"
                        class="royal-button"
                        data-admin-action="pin"
                        data-id="${esc(item.id)}"
                        data-status="approved">
                        APPROVE REQUEST
                      </button>

                      <button
                        type="button"
                        class="royal-button"
                        data-admin-action="pin"
                        data-id="${esc(item.id)}"
                        data-status="rejected">
                        REJECT
                      </button>
                    `
                    : ""
                }
              </div>
            `).join("")
          : "<p>No PIN Reset Requests.</p>"
      }
    </div>
  `;
}

/* =========================================================
   49. ADMIN SUPPORT INBOX
========================================================= */

async function loadAdminSupportInbox() {
  if (!requireAdmin()) return;

  const container = $("adminSupportInbox");

  if (!container) return;

  const { data, error } = await supabaseClient
    .from("support_messages")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    container.innerHTML = `
      <div class="royal-card">
        <h3>SUPPORT INBOX</h3>
        <p>${esc(getErrorMessage(error))}</p>
      </div>
    `;
    return;
  }

  const records = data || [];

  container.innerHTML = `
    <div class="royal-card">
      <h3>SUPPORT INBOX</h3>

      ${
        records.length
          ? records.map((item) => `
              <div class="history-item">
                <p>User: ${esc(item.user_id)}</p>

                <p>
                  Message:
                  ${esc(item.message || "")}
                </p>

                <p>
                  Current Reply:
                  ${esc(item.admin_reply || "No Reply")}
                </p>

                <textarea
                  id="reply-${esc(item.id)}"
                  maxlength="2000"
                  placeholder="Write Admin Reply"
                ></textarea>

                <button
                  type="button"
                  class="royal-button"
                  data-support-reply="${esc(item.id)}">
                  SEND REPLY
                </button>
              </div>
            `).join("")
          : "<p>No Support Messages.</p>"
      }
    </div>
  `;
}

async function replyAdminSupport(id) {
  if (!requireAdmin()) return;

  const reply =
    $("reply-" + id)?.value.trim() || "";

  if (!reply) {
    notify("Reply লিখুন।", true);
    return;
  }

  try {
    const { error } = await supabaseClient.rpc(
      "admin_reply_support_message",
      {
        p_message_id: id,
        p_reply: reply
      }
    );

    if (error) throw error;

    notify("Admin Reply পাঠানো হয়েছে।");

    await loadAdminSupportInbox();

  } catch (error) {
    console.error("Support reply error:", error);

    notify(getErrorMessage(error), true);
  }
}

/* =========================================================
   50. AVIATOR PAGE
   PRACTICE COINS ONLY
========================================================= */

async function loadAviatorPage() {
  const container = $("aviatorPage");

  if (!container) return;

  const { data, error } = await supabaseClient
    .from("game_settings")
    .select("*")
    .eq("game_key", "aviator")
    .maybeSingle();

  if (error) {
    console.error("Aviator game settings error:", error);
  }

  if (!data || data.is_enabled !== true) {
    const status = $("aviatorStatus");

    if (status) {
      status.textContent = "GAME CURRENTLY UNAVAILABLE";
    }

    const playButton = $("aviatorPlayBtn");

    if (playButton) {
      playButton.disabled = true;
    }

    return;
  }

  const status = $("aviatorStatus");

  if (status) {
    status.textContent =
      "Practice Coins — Game Engine Not Connected";
  }

  const playButton = $("aviatorPlayBtn");

  if (playButton) {
    playButton.disabled = true;
  }

  const cashoutButton = $("aviatorCashoutBtn");

  if (cashoutButton) {
    cashoutButton.disabled = true;
  }

  const message = $("aviatorMessage");

  if (message) {
    message.textContent =
      "Practice Coins gameplay চালুর আগে নিরাপদ Server-side Game Engine প্রয়োজন।";
  }
}

/* =========================================================
   51. EVENT BINDING
========================================================= */

function bindAppEvents() {
  if (appInitialized) return;

  appInitialized = true;

  $("loginForm")?.addEventListener(
    "submit",
    loginPlayer
  );

  $("registerForm")?.addEventListener(
    "submit",
    registerPlayer
  );

  $("resetForm")?.addEventListener(
    "submit",
    resetPassword
  );

  $("logoutBtn")?.addEventListener(
    "click",
    logoutPlayer
  );

  $("menuBtn")?.addEventListener(
    "click",
    () => {
      const menu = $("sideMenu");

      if (menu) {
        menu.hidden = !menu.hidden;
      }
    }
  );

  document.addEventListener("click", async (event) => {
    const pageButton = event.target.closest("[data-page]");

    if (pageButton) {
      event.preventDefault();

      await showPage(
        pageButton.getAttribute("data-page")
      );

      return;
    }

    const authButton = event.target.closest("[data-auth]");

    if (authButton) {
      event.preventDefault();

      showAuthTab(
        authButton.getAttribute("data-auth")
      );

      return;
    }

    const adminAction = event.target.closest(
      "[data-admin-action]"
    );

    if (adminAction) {
      event.preventDefault();

      await reviewAdminRequest(
        adminAction.dataset.adminAction,
        adminAction.dataset.id,
        adminAction.dataset.status
      );

      return;
    }

    const playerAction = event.target.closest(
      "[data-player-action]"
    );

    if (playerAction) {
      event.preventDefault();

      await toggleAdminPlayerStatus(
        playerAction.dataset.id,
        playerAction.dataset.active === "true"
      );

      return;
    }

    const replyButton = event.target.closest(
      "[data-support-reply]"
    );

    if (replyButton) {
      event.preventDefault();

      await replyAdminSupport(
        replyButton.dataset.supportReply
      );
    }
  });
}

/* =========================================================
   52. AUTH SESSION INITIALIZATION
========================================================= */

async function initializeApp() {
  bindAppEvents();

  showAuth();

  try {
    const { data, error } =
      await supabaseClient.auth.getSession();

    if (error) throw error;

    const session = data?.session;

    if (session?.user) {
      currentUser = session.user;

      await loadApplication();
    }

  } catch (error) {
    console.error("Initial session error:", error);

    showAuth();

    setMessage(
      "authMessage",
      getErrorMessage(error),
      true
    );
  }

  supabaseClient.auth.onAuthStateChange(
    (event, session) => {
      setTimeout(async () => {
        if (session?.user) {
          if (
            currentUser?.id !== session.user.id &&
            !applicationLoading
          ) {
            currentUser = session.user;

            await loadApplication();
          }
        } else if (
          event === "SIGNED_OUT"
        ) {
          currentUser = null;
          currentPlayer = null;

          isAdmin = false;
          isBlocked = false;

          showAuth();
        }
      }, 0);
    }
  );
}

/* =========================================================
   53. GLOBAL FUNCTIONS
========================================================= */

window.showPage = showPage;
window.showAuthTab = showAuthTab;
window.copyText = copyText;

window.saveAdminPaymentNumber =
  saveAdminPaymentNumber;

window.reviewAdminRequest =
  reviewAdminRequest;

window.replyAdminSupport =
  replyAdminSupport;

window.searchAdminPlayers =
  searchAdminPlayers;

window.toggleAdminPlayerStatus =
  toggleAdminPlayerStatus;

window.saveAviatorAdminSettings =
  saveAviatorAdminSettings;

/* =========================================================
   54. START APPLICATION
========================================================= */

if (document.readyState === "loading") {
  document.addEventListener(
    "DOMContentLoaded",
    initializeApp,
    { once: true }
  );
} else {
  initializeApp();
}

/* =========================================================
   BIKASH12 BAJI
   COMPLETE APP.JS — END
========================================================= */

