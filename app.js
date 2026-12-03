/* =========================================================
   BIKASH12 BAJI
   ROYAL NEON PREMIUM EDITION
   COMPLETE app.js — PART 1 OF 5
   SUPABASE + AUTHENTICATION + CORE FUNCTIONS
========================================================= */

"use strict";

/* =========================================================
   1. SUPABASE CONFIGURATION
========================================================= */

const SUPABASE_URL =
  "https://yfvntswzolcagfauxons.supabase.co";

const SUPABASE_ANON_KEY =
  "sb_publishable_TPjwrOvBZBPffBbfGg2g_A_Zws001wL";

const MAIN_ADMIN_UID =
  "1470dafc-ecc1-49b7-afc3-6b9662f00015";

const MAIN_ADMIN_EMAIL =
  "robi98837@gmail.com";

if (
  !window.supabase ||
  typeof window.supabase.createClient !== "function"
) {
  document.body.innerHTML =
    "<h2 style='color:red;padding:25px'>Supabase লোড হয়নি। ইন্টারনেট সংযোগ বা CDN পরীক্ষা করুন।</h2>";

  throw new Error("Supabase CDN failed to load");
}

const supabase = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY
);
/* =========================================================
   2. GLOBAL APP VARIABLES
========================================================= */

let currentUser = null;
let currentPlayer = null;

let isAdmin = false;
let isBlocked = false;

let currentPage = "home";
let walletSettings = {};

let selectedAviatorBetAmount = 10;

let appInitialized = false;

/* =========================================================
   3. COMMON HELPERS
========================================================= */

function $(id) {
  return document.getElementById(id);
}

function showMessage(message, type = "info") {
  const box = $("globalMessage");

  if (box) {
    box.textContent = message;
    box.className = "global-message " + type;
    box.style.display = "block";
    return;
  }

  alert(message);
}

function hideMessage() {
  const box = $("globalMessage");

  if (box) {
    box.textContent = "";
    box.style.display = "none";
  }
}

function formatMoney(amount) {
  const number = Number(amount || 0);

  return "৳ " + number.toLocaleString("en-IN");
}

function escapeHtml(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    function (character) {
      const entities = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
      };

      return entities[character];
    }
  );
}

function setButtonLoading(button, loading, loadingText = "অপেক্ষা করুন...") {
  if (!button) return;

  if (loading) {
    button.dataset.originalText = button.textContent;
    button.disabled = true;
    button.textContent = loadingText;
  } else {
    button.disabled = false;

    if (button.dataset.originalText) {
      button.textContent = button.dataset.originalText;
    }
  }
}

function getInputValue(id) {
  const element = $(id);

  return element ? element.value.trim() : "";
}

function setText(id, value) {
  const element = $(id);

  if (element) {
    element.textContent = value ?? "";
  }
}

/* =========================================================
   4. AUTH SECTION
========================================================= */

function showAuth() {
  const authSection = $("authSection");
  const appSection = $("appSection");

  if (authSection) {
    authSection.style.display = "block";
  }

  if (appSection) {
    appSection.style.display = "none";
  }

  currentUser = null;
  currentPlayer = null;
  isAdmin = false;
  isBlocked = false;
}

function showApplication() {
  const authSection = $("authSection");
  const appSection = $("appSection");

  if (authSection) {
    authSection.style.display = "none";
  }

  if (appSection) {
    appSection.style.display = "block";
  }
}

/* =========================================================
   5. LOGIN
========================================================= */

async function loginPlayer(event) {
  if (event) event.preventDefault();

  hideMessage();

  const email = getInputValue("loginEmail");
  const password = getInputValue("loginPassword");

  if (!email || !password) {
    showMessage("Gmail এবং Password লিখুন।", "error");
    return;
  }

  const button = $("loginButton");
  setButtonLoading(button, true, "Login হচ্ছে...");

  try {
    const { data, error } =
      await supabase.auth.signInWithPassword({
        email: email,
        password: password
      });

    if (error) throw error;

    currentUser = data.user;

    await loadApplication();

  } catch (error) {
    console.error("Login Error:", error);

    showMessage(
      error.message || "Login করা যায়নি। আবার চেষ্টা করুন।",
      "error"
    );

  } finally {
    setButtonLoading(button, false);
  }
}

/* =========================================================
   6. REGISTRATION
========================================================= */

async function registerPlayer(event) {
  if (event) event.preventDefault();

  hideMessage();

  const name =
    getInputValue("registerName") ||
    getInputValue("registerFullName");

  const email = getInputValue("registerEmail");
  const password = getInputValue("registerPassword");

  const mobile =
    getInputValue("registerMobile") ||
    getInputValue("registerMobileNumber");

  const referralCode = getInputValue("referralCode");

  if (!name || !email || !password) {
    showMessage("নাম, Gmail ও Password পূরণ করুন।", "error");
    return;
  }

  if (password.length < 6) {
    showMessage("Password কমপক্ষে ৬ অক্ষরের হতে হবে।", "error");
    return;
  }

  if (
    mobile &&
    !/^01[3-9][0-9]{8}$/.test(mobile)
  ) {
    showMessage("সঠিক বাংলাদেশি Mobile Number লিখুন।", "error");
    return;
  }

  const button = $("registerButton");
  setButtonLoading(button, true, "Account তৈরি হচ্ছে...");

  try {
    const { data, error } =
      await supabase.auth.signUp({
        email: email,
        password: password,
        options: {
          data: {
            display_name: name,
            full_name: name,
            mobile_number: mobile,
            referral_code: referralCode
          }
        }
      });

    if (error) throw error;

    if (data.user && data.session) {
      currentUser = data.user;
      await loadApplication();

    } else {
      showMessage(
        "Registration হয়েছে। Email verification প্রয়োজন হলে Gmail যাচাই করুন।",
        "success"
      );
    }

  } catch (error) {
    console.error("Registration Error:", error);

    showMessage(
      error.message || "Registration করা যায়নি।",
      "error"
    );

  } finally {
    setButtonLoading(button, false);
  }
}

/* =========================================================
   7. PASSWORD RESET
========================================================= */

async function resetPassword(event) {
  if (event) event.preventDefault();

  hideMessage();

  const email =
    getInputValue("resetEmail") ||
    getInputValue("loginEmail");

  if (!email) {
    showMessage("আপনার Gmail লিখুন।", "error");
    return;
  }

  const button = $("resetPasswordButton");
  setButtonLoading(button, true, "পাঠানো হচ্ছে...");

  try {
    const { error } =
      await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: window.location.href
      });

    if (error) throw error;

    showMessage(
      "Password Reset Link আপনার Gmail-এ পাঠানো হয়েছে।",
      "success"
    );

  } catch (error) {
    console.error("Password Reset Error:", error);

    showMessage(
      error.message || "Reset Link পাঠানো যায়নি।",
      "error"
    );

  } finally {
    setButtonLoading(button, false);
  }
}

/* =========================================================
   PART 1 END
   NEXT: PART 2 — PLAYER PROFILE + ADMIN + PAGE SYSTEM
========================================================= */
/* =========================================================
   BIKASH12 BAJI
   COMPLETE app.js — PART 2 OF 5
   PLAYER PROFILE + ADMIN + PAGE SYSTEM
========================================================= */

/* =========================================================
   1. LOAD PLAYER PROFILE
========================================================= */

async function loadPlayerProfile() {
  if (!currentUser) {
    throw new Error("Player login পাওয়া যায়নি।");
  }

  const { data, error } = await supabase
    .from("players")
    .select("*")
    .eq("user_id", currentUser.id)
    .maybeSingle();

  if (error) throw error;

  if (!data) {
    throw new Error(
      "Player Profile পাওয়া যায়নি। Supabase players table যাচাই করুন।"
    );
  }

  currentPlayer = data;

  return data;
}

/* =========================================================
   2. ADMIN STATUS
========================================================= */

function checkAdminStatus() {
  isAdmin = Boolean(
    currentUser &&
    currentUser.id === MAIN_ADMIN_UID &&
    currentUser.email &&
    currentUser.email.toLowerCase() ===
      MAIN_ADMIN_EMAIL.toLowerCase()
  );

  return isAdmin;
}

/* =========================================================
   3. BLOCK STATUS
========================================================= */

function checkBlockedStatus() {
  isBlocked = Boolean(
    currentPlayer &&
    currentPlayer.is_active === false
  );

  return isBlocked;
}

/* =========================================================
   4. UPDATE HEADER
========================================================= */

function updateHeader() {
  if (!currentUser) return;

  const name =
    currentPlayer?.display_name ||
    currentPlayer?.full_name ||
    currentUser.email ||
    "Player";

  const balance =
    currentPlayer?.coins ??
    currentPlayer?.balance ??
    0;

  setText("headerPlayerName", name);
  setText("welcomeName", name);
  setText("headerBalance", formatMoney(balance));
  setText("playerBalance", formatMoney(balance));
  setText("profileEmail", currentUser.email || "");
}

/* =========================================================
   5. LOAD APPLICATION
========================================================= */

async function loadApplication() {
  try {
    if (!currentUser) {
      const { data } = await supabase.auth.getUser();
      currentUser = data.user;
    }

    if (!currentUser) {
      showAuth();
      return;
    }

    await loadPlayerProfile();

    checkAdminStatus();
    checkBlockedStatus();

    showApplication();
    updateHeader();

    if (isBlocked) {
      showPage("support");
      showMessage(
        "আপনার Account সাময়িকভাবে বন্ধ। Support-এর মাধ্যমে যোগাযোগ করুন।",
        "error"
      );
      return;
    }

    if (isAdmin) {
      setText("adminWelcome", "Welcome, Administrator");
    }

    await loadHomePage();

    showPage("home");

  } catch (error) {
    console.error("Application Load Error:", error);

    showAuth();

    showMessage(
      error.message || "App Load করা যায়নি।",
      "error"
    );
  }
}

/* =========================================================
   6. PAGE NAVIGATION
========================================================= */

function hideAllPages() {
  const pages = [
    "homePage",
    "profilePage",
    "walletPage",
    "securityPage",
    "bonusPage",
    "historyPage",
    "supportPage",
    "aboutPage",
    "adminPage",
    "aviatorPage"
  ];

  pages.forEach(function (pageId) {
    const page = $(pageId);

    if (page) {
      page.style.display = "none";
    }
  });
}

async function showPage(pageName) {
  if (!currentUser) {
    showAuth();
    return;
  }

  if (isBlocked && pageName !== "support") {
    pageName = "support";
  }

  if (
    !isAdmin &&
    pageName === "admin"
  ) {
    showMessage("Admin Access অনুমোদিত নয়।", "error");
    pageName = "home";
  }

  hideAllPages();

  currentPage = pageName;

  const pageMap = {
    home: "homePage",
    profile: "profilePage",
    wallet: "walletPage",
    security: "securityPage",
    bonus: "bonusPage",
    history: "historyPage",
    support: "supportPage",
    about: "aboutPage",
    admin: "adminPage",
    aviator: "aviatorPage"
  };

  const pageElement = $(pageMap[pageName]);

  if (pageElement) {
    pageElement.style.display = "block";
  }

  updateActiveNavigation(pageName);

  try {
    switch (pageName) {
      case "home":
        await loadHomePage();
        break;

      case "profile":
        await loadProfilePage();
        break;

      case "wallet":
        await loadWallet();
        break;

      case "security":
        await loadSecurity();
        break;

      case "bonus":
        await loadBonus();
        break;

      case "history":
        await loadTransactionHistory();
        break;

      case "support":
        await loadSupport();
        break;

      case "about":
        await loadAbout();
        break;

      case "admin":
        await loadAdminPanel();
        break;

      case "aviator":
        await loadAviatorPage();
        break;
    }

  } catch (error) {
    console.error("Page Load Error:", pageName, error);

    showMessage(
      "এই Page Load করতে সমস্যা হয়েছে: " + error.message,
      "error"
    );
  }
}

/* =========================================================
   7. ACTIVE NAVIGATION
========================================================= */

function updateActiveNavigation(pageName) {
  document
    .querySelectorAll("[data-page]")
    .forEach(function (item) {
      const active =
        item.dataset.page === pageName;

      item.classList.toggle("active", active);
    });
}

/* =========================================================
   8. HOME PAGE
========================================================= */

async function loadHomePage() {
  if (!currentUser) return;

  const name =
    currentPlayer?.display_name ||
    currentPlayer?.full_name ||
    "Player";

  const welcome = $("welcomeName");

  if (welcome) {
    welcome.textContent = "স্বাগতম, " + name;
  }

  updateHeader();
}

/* =========================================================
   9. PROFILE PAGE
========================================================= */

async function loadProfilePage() {
  if (!currentUser) return;

  const name =
    currentPlayer?.display_name ||
    currentPlayer?.full_name ||
    "";

  setText("profileName", name);
  setText("profileEmail", currentUser.email || "");
  setText(
    "profileMobile",
    currentPlayer?.mobile_number || ""
  );

  setText(
    "profileBalance",
    formatMoney(
      currentPlayer?.coins ??
      currentPlayer?.balance ??
      0
    )
  );

  const nameInput = $("editProfileName");
  const mobileInput = $("editProfileMobile");

  if (nameInput) nameInput.value = name;

  if (mobileInput) {
    mobileInput.value =
      currentPlayer?.mobile_number || "";
  }
}

/* =========================================================
   10. SAVE PROFILE
========================================================= */

async function saveProfile(event) {
  if (event) event.preventDefault();

  if (!currentUser) return;

  const name =
    getInputValue("editProfileName");

  const mobile =
    getInputValue("editProfileMobile");

  if (!name) {
    showMessage("আপনার নাম লিখুন।", "error");
    return;
  }

  if (
    mobile &&
    !/^01[3-9][0-9]{8}$/.test(mobile)
  ) {
    showMessage("সঠিক Mobile Number লিখুন।", "error");
    return;
  }

  const button = $("saveProfileButton");
  setButtonLoading(button, true, "সংরক্ষণ হচ্ছে...");

  try {
    const { data, error } = await supabase
      .from("players")
      .update({
        display_name: name,
        mobile_number: mobile
      })
      .eq("user_id", currentUser.id)
      .select()
      .single();

    if (error) throw error;

    currentPlayer = data;

    updateHeader();

    await loadProfilePage();

    showMessage("Profile সফলভাবে Update হয়েছে।", "success");

  } catch (error) {
    console.error("Profile Update Error:", error);

    showMessage(
      error.message || "Profile Update করা যায়নি।",
      "error"
    );

  } finally {
    setButtonLoading(button, false);
  }
}

/* =========================================================
   11. LOGOUT
========================================================= */

async function logoutPlayer() {
  try {
    const { error } = await supabase.auth.signOut();

    if (error) throw error;

    currentUser = null;
    currentPlayer = null;
    isAdmin = false;
    isBlocked = false;

    showAuth();

  } catch (error) {
    console.error("Logout Error:", error);

    showMessage(
      error.message || "Logout করা যায়নি।",
      "error"
    );
  }
}

/* =========================================================
   PART 2 END
   NEXT: PART 3 — WALLET + DEPOSIT + WITHDRAWAL
========================================================= */
/* =========================================================
   BIKASH12 BAJI
   COMPLETE app.js — PART 3 OF 5
   WALLET + DEPOSIT + WITHDRAWAL + HISTORY
========================================================= */

/* =========================================================
   1. LOAD WALLET SETTINGS
========================================================= */

async function getWalletSettings() {
  const { data, error } = await supabase
    .from("virtual_credit_settings")
    .select("*");

  if (error) {
    console.error("Wallet Settings Error:", error);
    throw error;
  }

  const settings = {
    virtual_a: "",
    virtual_b: ""
  };

  (data || []).forEach(function (row) {
    const method = String(row.method || "").toLowerCase();

    if (
      method === "virtual_a" ||
      method === "bkash"
    ) {
      settings.virtual_a = row.account_number || "";
    }

    if (
      method === "virtual_b" ||
      method === "nagad"
    ) {
      settings.virtual_b = row.account_number || "";
    }
  });

  walletSettings = settings;

  return settings;
}

/* =========================================================
   2. LOAD WALLET PAGE
========================================================= */

async function loadWallet() {
  const walletContent = $("walletContent");

  if (!walletContent) return;

  walletContent.innerHTML = `
    <div class="wallet-loading">
      Wallet তথ্য লোড হচ্ছে...
    </div>
  `;

  try {
    const settings = await getWalletSettings();

    const balance =
      currentPlayer?.coins ??
      currentPlayer?.balance ??
      0;

    walletContent.innerHTML = `
      <div class="wallet-balance-card">
        <span>বর্তমান Balance</span>
        <h2>${formatMoney(balance)}</h2>
      </div>

      <div class="wallet-methods">

        <div class="wallet-method-card bkash-card">
          <h3>বিকাশ</h3>
          <p>Payment Number</p>
          <strong>${escapeHtml(settings.virtual_a || "Admin নম্বর সেট করেননি")}</strong>

          <button
            type="button"
            onclick="copyText('${escapeHtml(settings.virtual_a)}')"
            ${settings.virtual_a ? "" : "disabled"}
          >
            নম্বর কপি করুন
          </button>
        </div>

        <div class="wallet-method-card nagad-card">
          <h3>নগদ</h3>
          <p>Payment Number</p>
          <strong>${escapeHtml(settings.virtual_b || "Admin নম্বর সেট করেননি")}</strong>

          <button
            type="button"
            onclick="copyText('${escapeHtml(settings.virtual_b)}')"
            ${settings.virtual_b ? "" : "disabled"}
          >
            নম্বর কপি করুন
          </button>
        </div>

      </div>

      <div class="wallet-form-grid">

        <form id="depositForm" class="wallet-form">
          <h3>Deposit Request</h3>

          <label>Payment Method</label>
          <select id="depositMethod" required>
            <option value="virtual_a">bKash</option>
            <option value="virtual_b">Nagad</option>
          </select>

          <label>Amount</label>
          <input
            id="depositAmount"
            type="number"
            min="1"
            placeholder="Deposit Amount"
            required
          >

          <label>Transaction Reference</label>
          <input
            id="depositReference"
            type="text"
            placeholder="Transaction ID"
          >

          <button type="submit" id="depositSubmitButton">
            Deposit Request পাঠান
          </button>
        </form>

        <form id="withdrawForm" class="wallet-form">
          <h3>Withdrawal Request</h3>

          <label>Payment Method</label>
          <select id="withdrawMethod" required>
            <option value="virtual_a">bKash</option>
            <option value="virtual_b">Nagad</option>
          </select>

          <label>Mobile Number</label>
          <input
            id="withdrawMobile"
            type="tel"
            placeholder="01XXXXXXXXX"
            required
          >

          <label>Amount</label>
          <input
            id="withdrawAmount"
            type="number"
            min="1"
            placeholder="Withdrawal Amount"
            required
          >

          <label>Transaction PIN</label>
          <input
            id="withdrawPin"
            type="password"
            inputmode="numeric"
            placeholder="PIN"
            required
          >

          <button type="submit" id="withdrawSubmitButton">
            Withdrawal Request পাঠান
          </button>
        </form>

      </div>

      <div class="wallet-history-section">
        <h3>Deposit History</h3>
        <div id="playerDepositHistory">
          লোড হচ্ছে...
        </div>

        <h3>Withdrawal History</h3>
        <div id="playerWithdrawalHistory">
          লোড হচ্ছে...
        </div>
      </div>
    `;

    bindWalletFormEvents();

    await Promise.all([
      loadPlayerDepositHistory(),
      loadPlayerWithdrawalHistory()
    ]);

  } catch (error) {
    console.error("Wallet Load Error:", error);

    walletContent.innerHTML = `
      <div class="error-message">
        Wallet Load করা যায়নি:
        ${escapeHtml(error.message)}
      </div>
    `;
  }
}

/* =========================================================
   3. WALLET FORM EVENTS
========================================================= */

function bindWalletFormEvents() {
  const depositForm = $("depositForm");
  const withdrawForm = $("withdrawForm");

  if (depositForm) {
    depositForm.addEventListener(
      "submit",
      submitDeposit
    );
  }

  if (withdrawForm) {
    withdrawForm.addEventListener(
      "submit",
      submitWithdrawal
    );
  }
}

/* =========================================================
   4. SUBMIT DEPOSIT
========================================================= */

async function submitDeposit(event) {
  event.preventDefault();

  if (!currentUser) return;

  const method = getInputValue("depositMethod");
  const amount = Number(getInputValue("depositAmount"));
  const reference = getInputValue("depositReference");

  if (!Number.isFinite(amount) || amount <= 0) {
    showMessage("সঠিক Deposit Amount লিখুন।", "error");
    return;
  }

  const button = $("depositSubmitButton");

  setButtonLoading(button, true, "Request পাঠানো হচ্ছে...");

  try {
    const { error } = await supabase.rpc(
      "submit_deposit_request",
      {
        p_method: method,
        p_amount: amount,
        p_reference: reference
      }
    );

    if (error) throw error;

    showMessage(
      "Deposit Request সফলভাবে পাঠানো হয়েছে। Admin অনুমোদনের অপেক্ষায় থাকুন।",
      "success"
    );

    $("depositForm").reset();

    await loadPlayerDepositHistory();

  } catch (error) {
    console.error("Deposit Error:", error);

    showMessage(
      error.message || "Deposit Request পাঠানো যায়নি।",
      "error"
    );

  } finally {
    setButtonLoading(button, false);
  }
}

/* =========================================================
   5. SUBMIT WITHDRAWAL
========================================================= */

async function submitWithdrawal(event) {
  event.preventDefault();

  if (!currentUser) return;

  const method = getInputValue("withdrawMethod");
  const mobile = getInputValue("withdrawMobile");
  const amount = Number(getInputValue("withdrawAmount"));
  const pin = getInputValue("withdrawPin");

  if (!/^01[3-9][0-9]{8}$/.test(mobile)) {
    showMessage("সঠিক Mobile Number লিখুন।", "error");
    return;
  }

  if (!Number.isFinite(amount) || amount <= 0) {
    showMessage("সঠিক Withdrawal Amount লিখুন।", "error");
    return;
  }

  if (!/^[0-9]{4,6}$/.test(pin)) {
    showMessage("৪ অথবা ৬ সংখ্যার Transaction PIN লিখুন।", "error");
    return;
  }

  const button = $("withdrawSubmitButton");

  setButtonLoading(button, true, "Request পাঠানো হচ্ছে...");

  try {
    const { error } = await supabase.rpc(
      "submit_withdrawal_request",
      {
        p_method: method,
        p_mobile_number: mobile,
        p_amount: amount,
        p_transaction_pin: pin
      }
    );

    if (error) throw error;

    showMessage(
      "Withdrawal Request সফলভাবে পাঠানো হয়েছে।",
      "success"
    );

    $("withdrawForm").reset();

    await loadPlayerWithdrawalHistory();

  } catch (error) {
    console.error("Withdrawal Error:", error);

    showMessage(
      error.message || "Withdrawal Request পাঠানো যায়নি।",
      "error"
    );

  } finally {
    setButtonLoading(button, false);
  }
}

/* =========================================================
   6. DEPOSIT HISTORY
========================================================= */

async function loadPlayerDepositHistory() {
  const container = $("playerDepositHistory");

  if (!container || !currentUser) return;

  const { data, error } = await supabase
    .from("deposit_requests")
    .select("*")
    .eq("user_id", currentUser.id)
    .order("created_at", { ascending: false })
    .limit(30);

  if (error) {
    console.error("Deposit History Error:", error);

    container.textContent = "Deposit History লোড করা যায়নি।";
    return;
  }

  if (!data || data.length === 0) {
    container.textContent = "কোনো Deposit History নেই।";
    return;
  }

  container.innerHTML = data.map(function (item) {
    return `
      <div class="wallet-history-item">
        <strong>${formatMoney(item.amount)}</strong>
        <span>${escapeHtml(item.method || "")}</span>
        <small>${escapeHtml(item.status || "pending")}</small>
        <small>${escapeHtml(item.created_at || "")}</small>
      </div>
    `;
  }).join("");
}

/* =========================================================
   7. WITHDRAWAL HISTORY
========================================================= */

async function loadPlayerWithdrawalHistory() {
  const container = $("playerWithdrawalHistory");

  if (!container || !currentUser) return;

  const { data, error } = await supabase
    .from("withdrawal_requests")
    .select("*")
    .eq("user_id", currentUser.id)
    .order("created_at", { ascending: false })
    .limit(30);

  if (error) {
    console.error("Withdrawal History Error:", error);

    container.textContent = "Withdrawal History লোড করা যায়নি।";
    return;
  }

  if (!data || data.length === 0) {
    container.textContent = "কোনো Withdrawal History নেই।";
    return;
  }

  container.innerHTML = data.map(function (item) {
    return `
      <div class="wallet-history-item">
        <strong>${formatMoney(item.amount)}</strong>
        <span>${escapeHtml(item.method || "")}</span>
        <small>${escapeHtml(item.status || "pending")}</small>
        <small>${escapeHtml(item.created_at || "")}</small>
      </div>
    `;
  }).join("");
}

/* =========================================================
   8. COPY TEXT
========================================================= */

async function copyText(value) {
  if (!value) {
    showMessage("কপি করার মতো নম্বর নেই।", "error");
    return;
  }

  try {
    await navigator.clipboard.writeText(String(value));

    showMessage("সফলভাবে Copy হয়েছে।", "success");

  } catch (error) {
    console.error("Copy Error:", error);

    showMessage(
      "Copy করা যায়নি। নম্বরটি হাতে Copy করুন।",
      "error"
    );
  }
}

/* =========================================================
   PART 3 END
   NEXT: PART 4 — SECURITY + BONUS + HISTORY + SUPPORT
========================================================= */

/* =========================================================
   BIKASH12 BAJI
   COMPLETE app.js — PART 4 OF 5
   SECURITY + BONUS + HISTORY + SUPPORT
========================================================= */

/* =========================================================
   1. SECURITY PAGE
========================================================= */

async function loadSecurity() {
  if (!currentUser) return;

  const pinStatus = $("pinStatus");

  if (pinStatus) {
    pinStatus.textContent =
      currentPlayer?.transaction_pin_hash
        ? "Transaction PIN সেট করা আছে"
        : "এখনো Transaction PIN সেট করা হয়নি";
  }

  const resetStatus = $("pinResetStatus");

  if (resetStatus) {
    resetStatus.textContent = "";
  }
}

/* =========================================================
   2. SET TRANSACTION PIN
========================================================= */

async function setTransactionPin(event) {
  if (event) event.preventDefault();

  if (!currentUser) return;

  const pin = getInputValue("newTransactionPin");
  const confirmPin = getInputValue("confirmTransactionPin");

  if (!/^[0-9]{4}$|^[0-9]{6}$/.test(pin)) {
    showMessage("৪ অথবা ৬ সংখ্যার PIN লিখুন।", "error");
    return;
  }

  if (pin !== confirmPin) {
    showMessage("দুইটি PIN মিলছে না।", "error");
    return;
  }

  showMessage(
    "PIN পরিবর্তনের জন্য নিরাপদ Server-side PIN Function প্রয়োজন।",
    "error"
  );
}

/* =========================================================
   3. REQUEST PIN RESET
========================================================= */

async function requestPinReset(event) {
  if (event) event.preventDefault();

  if (!currentUser) return;

  const mobile = getInputValue("pinResetMobile");

  if (!/^01[3-9][0-9]{8}$/.test(mobile)) {
    showMessage("সঠিক Mobile Number লিখুন।", "error");
    return;
  }

  if (mobile !== currentPlayer?.mobile_number) {
    showMessage(
      "আপনার Profile-এর Mobile Number-এর সাথে মিলছে না।",
      "error"
    );
    return;
  }

  const button = $("pinResetButton");

  setButtonLoading(button, true, "Request পাঠানো হচ্ছে...");

  try {
    const { error } = await supabase
      .from("pin_reset_requests")
      .insert({
        user_id: currentUser.id,
        mobile_number: mobile,
        status: "pending"
      });

    if (error) throw error;

    showMessage(
      "PIN Reset Request পাঠানো হয়েছে। Admin-এর অপেক্ষা করুন।",
      "success"
    );

    const status = $("pinResetStatus");

    if (status) {
      status.textContent = "Request Pending";
    }

    $("pinResetForm")?.reset();

  } catch (error) {
    console.error("PIN Reset Error:", error);

    showMessage(
      error.message || "PIN Reset Request পাঠানো যায়নি।",
      "error"
    );

  } finally {
    setButtonLoading(button, false);
  }
}

/* =========================================================
   4. APP DOWNLOAD BONUS PAGE
========================================================= */

async function loadBonus() {
  if (!currentUser) return;

  const container = $("bonusContent");

  if (!container) return;

  container.innerHTML = `
    <div class="bonus-card">
      <h2>App Download Bonus</h2>
      <h1>৳ 199</h1>
      <p>App Download-এর Screenshot জমা দিন।</p>

      <form id="bonusForm">
        <label>Screenshot Proof</label>

        <input
          id="bonusProof"
          type="file"
          accept="image/*"
          required
        >

        <button
          type="submit"
          id="bonusSubmitButton"
        >
          Bonus Request পাঠান
        </button>
      </form>

      <div id="bonusRequestStatus"></div>
    </div>
  `;

  const { data, error } = await supabase
    .from("app_download_bonus")
    .select("*")
    .eq("user_id", currentUser.id)
    .order("created_at", { ascending: false })
    .limit(1);

  if (error) {
    console.error("Bonus Status Error:", error);
  }

  if (data && data.length > 0) {
    const item = data[0];

    setText(
      "bonusRequestStatus",
      "Bonus Status: " + (item.status || "pending")
    );
  }

  const form = $("bonusForm");

  if (form) {
    form.addEventListener("submit", submitBonusRequest);
  }
}

/* =========================================================
   5. SUBMIT BONUS REQUEST
========================================================= */

async function submitBonusRequest(event) {
  event.preventDefault();

  if (!currentUser) return;

  const fileInput = $("bonusProof");
  const file = fileInput?.files?.[0];

  if (!file) {
    showMessage("Screenshot নির্বাচন করুন।", "error");
    return;
  }

  if (!file.type.startsWith("image/")) {
    showMessage("শুধু Image Upload করা যাবে।", "error");
    return;
  }

  if (file.size > 5 * 1024 * 1024) {
    showMessage("Image সর্বোচ্চ ৫ MB হতে পারবে।", "error");
    return;
  }

  const button = $("bonusSubmitButton");

  setButtonLoading(button, true, "Upload হচ্ছে...");

  try {
    const extension =
      file.name.split(".").pop().toLowerCase();

    const filePath =
      currentUser.id +
      "/" +
      Date.now() +
      "." +
      extension;

    const { error: uploadError } =
      await supabase.storage
        .from("app-bonus-proofs")
        .upload(filePath, file, {
          upsert: false
        });

    if (uploadError) throw uploadError;

    const { data: publicData } =
      supabase.storage
        .from("app-bonus-proofs")
        .getPublicUrl(filePath);

    const proofUrl = publicData.publicUrl;

    const { error } = await supabase
      .from("app_download_bonus")
      .insert({
        user_id: currentUser.id,
        proof_url: proofUrl,
        status: "pending"
      });

    if (error) throw error;

    showMessage(
      "Bonus Request পাঠানো হয়েছে। Main Admin অনুমোদনের অপেক্ষায় থাকুন।",
      "success"
    );

    await loadBonus();

  } catch (error) {
    console.error("Bonus Submit Error:", error);

    showMessage(
      error.message || "Bonus Request পাঠানো যায়নি।",
      "error"
    );

  } finally {
    setButtonLoading(button, false);
  }
}

/* =========================================================
   6. TRANSACTION HISTORY
========================================================= */

async function loadTransactionHistory() {
  if (!currentUser) return;

  const container = $("transactionHistory");

  if (!container) return;

  container.innerHTML = "Transaction History লোড হচ্ছে...";

  try {
    const { data, error } = await supabase
      .from("coin_transactions")
      .select("*")
      .eq("user_id", currentUser.id)
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) throw error;

    if (!data || data.length === 0) {
      container.innerHTML = "কোনো Transaction পাওয়া যায়নি।";
      return;
    }

    container.innerHTML = data.map(function (item) {
      const amount = Number(item.amount || 0);

      return `
        <div class="wallet-history-item">
          <strong>${formatMoney(amount)}</strong>
          <span>${escapeHtml(item.type || item.transaction_type || "Transaction")}</span>
          <small>${escapeHtml(item.description || "")}</small>
          <small>${escapeHtml(item.created_at || "")}</small>
        </div>
      `;
    }).join("");

  } catch (error) {
    console.error("Transaction History Error:", error);

    container.textContent =
      "Transaction History লোড করা যায়নি: " + error.message;
  }
}

/* =========================================================
   7. SUPPORT PAGE
========================================================= */

async function loadSupport() {
  if (!currentUser) return;

  const container = $("supportContent");

  if (!container) return;

  container.innerHTML = `
    <div class="support-card">
      <h2>Customer Support</h2>

      <form id="supportForm">
        <textarea
          id="supportMessage"
          rows="4"
          placeholder="আপনার সমস্যা লিখুন..."
          required
        ></textarea>

        <button
          type="submit"
          id="supportSubmitButton"
        >
          Message পাঠান
        </button>
      </form>

      <div id="supportHistory"></div>
    </div>
  `;

  const form = $("supportForm");

  if (form) {
    form.addEventListener("submit", submitSupportMessage);
  }

  await loadSupportHistory();
}

/* =========================================================
   8. SEND SUPPORT MESSAGE
========================================================= */

async function submitSupportMessage(event) {
  event.preventDefault();

  if (!currentUser) return;

  const message = getInputValue("supportMessage");

  if (!message) {
    showMessage("আপনার Message লিখুন।", "error");
    return;
  }

  const button = $("supportSubmitButton");

  setButtonLoading(button, true, "পাঠানো হচ্ছে...");

  try {
    const { error } = await supabase
      .from("support_messages")
      .insert({
        user_id: currentUser.id,
        message: message,
        status: "pending"
      });

    if (error) throw error;

    showMessage("Support Message পাঠানো হয়েছে।", "success");

    $("supportForm")?.reset();

    await loadSupportHistory();

  } catch (error) {
    console.error("Support Message Error:", error);

    showMessage(
      error.message || "Message পাঠানো যায়নি।",
      "error"
    );

  } finally {
    setButtonLoading(button, false);
  }
}

/* =========================================================
   9. LOAD SUPPORT HISTORY
========================================================= */

async function loadSupportHistory() {
  const container = $("supportHistory");

  if (!container || !currentUser) return;

  const { data, error } = await supabase
    .from("support_messages")
    .select("*")
    .eq("user_id", currentUser.id)
    .order("created_at", { ascending: false })
    .limit(30);

  if (error) {
    console.error("Support History Error:", error);

    container.textContent = "Support History লোড করা যায়নি।";
    return;
  }

  if (!data || data.length === 0) {
    container.textContent = "এখনো কোনো Support Message নেই।";
    return;
  }

  container.innerHTML = data.map(function (item) {
    return `
      <div class="support-history-item">
        <p><strong>আপনার Message:</strong></p>
        <p>${escapeHtml(item.message || "")}</p>

        ${
          item.admin_reply
            ? `
              <div class="admin-reply">
                <strong>Admin Reply:</strong>
                <p>${escapeHtml(item.admin_reply)}</p>
              </div>
            `
            : `
              <small>Admin Reply Pending</small>
            `
        }

        <small>${escapeHtml(item.created_at || "")}</small>
      </div>
    `;
  }).join("");
}

/* =========================================================
   10. ABOUT PAGE
========================================================= */

async function loadAbout() {
  setText("aboutAppName", "BIKASH12 BAJI");
  setText("aboutVersion", "ROYAL NEON PREMIUM EDITION");
}

/* =========================================================
   PART 4 END
   NEXT: PART 5 — ADMIN + AVIATOR UI + EVENT BINDING
========================================================= */
/* =========================================================
   BIKASH12 BAJI
   COMPLETE app.js — PART 5 OF 5
   ADMIN + AVIATOR UI + EVENTS + INITIALIZATION
========================================================= */

/* =========================================================
   1. ADMIN ACCESS CHECK
========================================================= */

function requireAdmin() {
  if (!checkAdminStatus()) {
    showMessage("শুধু Main Admin এই কাজ করতে পারবেন।", "error");
    return false;
  }

  return true;
}

/* =========================================================
   2. ADMIN PANEL
========================================================= */

async function loadAdminPanel() {
  if (!requireAdmin()) return;

  const container = $("adminContent");

  if (!container) return;

  container.innerHTML = `
    <div class="admin-panel-card">
      <h2>ROYAL ADMIN PANEL</h2>
      <p>Welcome, Administrator</p>

      <div class="admin-section">
        <h3>Payment Number Settings</h3>

        <label>bKash Number</label>
        <input id="adminBkashNumber" placeholder="01XXXXXXXXX">

        <button id="saveBkashButton" type="button">
          Save bKash
        </button>

        <label>Nagad Number</label>
        <input id="adminNagadNumber" placeholder="01XXXXXXXXX">

        <button id="saveNagadButton" type="button">
          Save Nagad
        </button>
      </div>

      <div class="admin-section">
        <h3>Aviator Game Settings</h3>

        <label>Game Status</label>
        <select id="adminAviatorEnabled">
          <option value="false">OFF</option>
          <option value="true">ON</option>
        </select>

        <label>Published RTP (%)</label>
        <input id="adminAviatorRtp" type="number" min="1" max="100">

        <label>Minimum Bet</label>
        <input id="adminAviatorMinBet" type="number" min="1">

        <label>Maximum Bet</label>
        <input id="adminAviatorMaxBet" type="number" min="1">

        <button id="saveAviatorSettingsButton" type="button">
          Save Game Settings
        </button>
      </div>

      <div class="admin-section">
        <h3>Player Search</h3>

        <input
          id="adminPlayerSearch"
          placeholder="Player Gmail / Name / ID"
        >

        <button id="adminSearchButton" type="button">
          Search Player
        </button>

        <div id="adminPlayerResults"></div>
      </div>

      <div class="admin-section">
        <h3>Pending Deposit Requests</h3>
        <div id="adminDepositRequests">Loading...</div>
      </div>

      <div class="admin-section">
        <h3>Pending Withdrawal Requests</h3>
        <div id="adminWithdrawalRequests">Loading...</div>
      </div>

      <div class="admin-section">
        <h3>PIN Reset Requests</h3>
        <div id="adminPinRequests">Loading...</div>
      </div>

      <div class="admin-section">
        <h3>App Download Bonus Requests</h3>
        <div id="adminBonusRequests">Loading...</div>
      </div>

      <div class="admin-section">
        <h3>Support Inbox</h3>
        <div id="adminSupportInbox">Loading...</div>
      </div>
    </div>
  `;

  await Promise.all([
    loadAdminPaymentNumbers(),
    loadAdminAviatorSettings(),
    loadAdminRequests(),
    loadAdminSupportInbox()
  ]);

  bindAdminPanelEvents();
}

/* =========================================================
   3. ADMIN PAYMENT NUMBERS
========================================================= */

async function loadAdminPaymentNumbers() {
  if (!requireAdmin()) return;

  const { data, error } = await supabase
    .from("virtual_credit_settings")
    .select("*");

  if (error) {
    console.error("Payment Settings Error:", error);
    return;
  }

  let bkash = "";
  let nagad = "";

  (data || []).forEach(function (row) {
    const method = String(row.method || "").toLowerCase();

    if (method === "virtual_a" || method === "bkash") {
      bkash = row.account_number || "";
    }

    if (method === "virtual_b" || method === "nagad") {
      nagad = row.account_number || "";
    }
  });

  if ($("adminBkashNumber")) {
    $("adminBkashNumber").value = bkash;
  }

  if ($("adminNagadNumber")) {
    $("adminNagadNumber").value = nagad;
  }
}

/* =========================================================
   4. SAVE PAYMENT NUMBER
========================================================= */

async function saveAdminPaymentNumber(method) {
  if (!requireAdmin()) return;

  const isBkash = method === "virtual_a";

  const input = isBkash
    ? $("adminBkashNumber")
    : $("adminNagadNumber");

  const number = input?.value.trim();

  if (!number || !/^01[3-9][0-9]{8}$/.test(number)) {
    showMessage("সঠিক Payment Number লিখুন।", "error");
    return;
  }

  try {
    const { data: existing, error: findError } = await supabase
      .from("virtual_credit_settings")
      .select("id")
      .eq("method", method)
      .limit(1);

    if (findError) throw findError;

    let result;

    if (existing && existing.length > 0) {
      result = await supabase
        .from("virtual_credit_settings")
        .update({
          account_number: number
        })
        .eq("id", existing[0].id);
    } else {
      result = await supabase
        .from("virtual_credit_settings")
        .insert({
          method: method,
          account_number: number
        });
    }

    if (result.error) throw result.error;

    showMessage("Payment Number Update হয়েছে।", "success");

    await loadAdminPaymentNumbers();

  } catch (error) {
    console.error("Save Payment Number Error:", error);

    showMessage(error.message, "error");
  }
}

/* =========================================================
   5. AVIATOR ADMIN SETTINGS
========================================================= */

async function loadAdminAviatorSettings() {
  if (!requireAdmin()) return;

  const { data, error } = await supabase
    .from("game_settings")
    .select("*")
    .eq("game_key", "aviator")
    .maybeSingle();

  if (error) {
    console.error("Aviator Settings Error:", error);
    return;
  }

  if (!data) return;

  if ($("adminAviatorEnabled")) {
    $("adminAviatorEnabled").value =
      String(Boolean(data.is_enabled));
  }

  if ($("adminAviatorRtp")) {
    $("adminAviatorRtp").value =
      data.published_rtp ?? 70;
  }

  if ($("adminAviatorMinBet")) {
    $("adminAviatorMinBet").value =
      data.min_bet ?? 10;
  }

  if ($("adminAviatorMaxBet")) {
    $("adminAviatorMaxBet").value =
      data.max_bet ?? 10000;
  }
}

async function saveAdminAviatorSettings() {
  if (!requireAdmin()) return;

  const enabled =
    getInputValue("adminAviatorEnabled") === "true";

  const rtp = Number(getInputValue("adminAviatorRtp"));
  const minBet = Number(getInputValue("adminAviatorMinBet"));
  const maxBet = Number(getInputValue("adminAviatorMaxBet"));

  if (
    !Number.isFinite(rtp) ||
    rtp < 1 ||
    rtp > 100
  ) {
    showMessage("RTP ১ থেকে ১০০-এর মধ্যে দিন।", "error");
    return;
  }

  if (
    !Number.isFinite(minBet) ||
    !Number.isFinite(maxBet) ||
    minBet < 1 ||
    maxBet < minBet
  ) {
    showMessage("Bet Limit সঠিক নয়।", "error");
    return;
  }

  try {
    const { error } = await supabase
      .from("game_settings")
      .update({
        is_enabled: enabled,
        published_rtp: rtp,
        min_bet: minBet,
        max_bet: maxBet
      })
      .eq("game_key", "aviator");

    if (error) throw error;

    showMessage(
      "Aviator Settings Update হয়েছে।",
      "success"
    );

  } catch (error) {
    console.error("Aviator Admin Error:", error);

    showMessage(error.message, "error");
  }
}

/* =========================================================
   6. ADMIN REQUESTS
========================================================= */

async function loadAdminRequests() {
  if (!requireAdmin()) return;

  await Promise.all([
    loadAdminDepositRequests(),
    loadAdminWithdrawalRequests(),
    loadAdminPinRequests(),
    loadAdminBonusRequests()
  ]);
}

async function loadAdminDepositRequests() {
  const container = $("adminDepositRequests");
  if (!container) return;

  const { data, error } = await supabase
    .from("deposit_requests")
    .select("*")
    .eq("status", "pending")
    .order("created_at", { ascending: false });

  if (error) {
    container.textContent = error.message;
    return;
  }

  if (!data?.length) {
    container.textContent = "কোনো Pending Deposit নেই।";
    return;
  }

  container.innerHTML = data.map(function (item) {
    return `
      <div class="admin-request-item">
        <p>Amount: ${formatMoney(item.amount)}</p>
        <p>Method: ${escapeHtml(item.method || "")}</p>
        <p>Reference: ${escapeHtml(item.reference || "")}</p>

        <button data-admin-action="approve-deposit" data-id="${escapeHtml(item.id)}">
          Approve
        </button>

        <button data-admin-action="reject-deposit" data-id="${escapeHtml(item.id)}">
          Reject
        </button>
      </div>
    `;
  }).join("");
}

async function loadAdminWithdrawalRequests() {
  const container = $("adminWithdrawalRequests");
  if (!container) return;

  const { data, error } = await supabase
    .from("withdrawal_requests")
    .select("*")
    .eq("status", "pending")
    .order("created_at", { ascending: false });

  if (error) {
    container.textContent = error.message;
    return;
  }

  if (!data?.length) {
    container.textContent = "কোনো Pending Withdrawal নেই।";
    return;
  }

  container.innerHTML = data.map(function (item) {
    return `
      <div class="admin-request-item">
        <p>Amount: ${formatMoney(item.amount)}</p>
        <p>Method: ${escapeHtml(item.method || "")}</p>
        <p>Mobile: ${escapeHtml(item.mobile_number || "")}</p>

        <button data-admin-action="approve-withdrawal" data-id="${escapeHtml(item.id)}">
          Approve
        </button>

        <button data-admin-action="reject-withdrawal" data-id="${escapeHtml(item.id)}">
          Reject
        </button>
      </div>
    `;
  }).join("");
}

async function loadAdminPinRequests() {
  const container = $("adminPinRequests");
  if (!container) return;

  const { data, error } = await supabase
    .from("pin_reset_requests")
    .select("*")
    .eq("status", "pending")
    .order("created_at", { ascending: false });

  if (error) {
    container.textContent = error.message;
    return;
  }

  if (!data?.length) {
    container.textContent = "কোনো PIN Reset Request নেই।";
    return;
  }

  container.innerHTML = data.map(function (item) {
    return `
      <div class="admin-request-item">
        <p>Mobile: ${escapeHtml(item.mobile_number || "")}</p>

        <button data-admin-action="approve-pin" data-id="${escapeHtml(item.id)}">
          Approve
        </button>

        <button data-admin-action="reject-pin" data-id="${escapeHtml(item.id)}">
          Reject
        </button>
      </div>
    `;
  }).join("");
}

async function loadAdminBonusRequests() {
  const container = $("adminBonusRequests");
  if (!container) return;

  const { data, error } = await supabase
    .from("app_download_bonus")
    .select("*")
    .eq("status", "pending")
    .order("created_at", { ascending: false });

  if (error) {
    container.textContent = error.message;
    return;
  }

  if (!data?.length) {
    container.textContent = "কোনো Pending Bonus নেই।";
    return;
  }

  container.innerHTML = data.map(function (item) {
    return `
      <div class="admin-request-item">
        <p>Player: ${escapeHtml(item.user_id)}</p>

        ${
          item.proof_url
            ? `<a href="${escapeHtml(item.proof_url)}" target="_blank" rel="noopener">View Proof</a>`
            : ""
        }

        <button data-admin-action="approve-bonus" data-id="${escapeHtml(item.id)}">
          Approve
        </button>

        <button data-admin-action="reject-bonus" data-id="${escapeHtml(item.id)}">
          Reject
        </button>
      </div>
    `;
  }).join("");
}

/* =========================================================
   7. ADMIN REQUEST STATUS
   NOTE: Coins must be credited only by secure server RPC.
========================================================= */

async function updateAdminRequestStatus(table, id, status) {
  if (!requireAdmin()) return;

  const allowedTables = [
    "deposit_requests",
    "withdrawal_requests",
    "pin_reset_requests",
    "app_download_bonus"
  ];

  if (!allowedTables.includes(table)) return;

  try {
    const { error } = await supabase
      .from(table)
      .update({
        status: status
      })
      .eq("id", id)
      .eq("status", "pending");

    if (error) throw error;

    showMessage("Request Status Update হয়েছে।", "success");

    await loadAdminRequests();

  } catch (error) {
    console.error("Request Status Error:", error);

    showMessage(error.message, "error");
  }
}

/* =========================================================
   8. PLAYER SEARCH
========================================================= */

async function searchAdminPlayers() {
  if (!requireAdmin()) return;

  const search = getInputValue("adminPlayerSearch");

  const container = $("adminPlayerResults");

  if (!container) return;

  if (!search) {
    container.textContent = "Search লিখুন।";
    return;
  }

  container.textContent = "Searching...";

  try {
    const { data, error } = await supabase
      .from("players")
      .select("user_id,display_name,mobile_number,coins,is_active")
      .or(
        "display_name.ilike.%" + search + "%," +
        "mobile_number.ilike.%" + search + "%"
      )
      .limit(20);

    if (error) throw error;

    if (!data?.length) {
      container.textContent = "Player পাওয়া যায়নি।";
      return;
    }

    container.innerHTML = data.map(function (player) {
      return `
        <div class="admin-player-item">
          <strong>${escapeHtml(player.display_name || "Player")}</strong>
          <p>${escapeHtml(player.mobile_number || "")}</p>
          <p>${formatMoney(player.coins)}</p>
          <p>${player.is_active === false ? "Blocked" : "Active"}</p>

          <button
            data-admin-action="toggle-player"
            data-id="${escapeHtml(player.user_id)}"
            data-active="${player.is_active === false ? "false" : "true"}"
          >
            ${player.is_active === false ? "Unblock" : "Block"}
          </button>
        </div>
      `;
    }).join("");

  } catch (error) {
    console.error("Player Search Error:", error);

    container.textContent = error.message;
  }
}

/* =========================================================
   9. BLOCK / UNBLOCK PLAYER
========================================================= */

async function togglePlayerStatus(userId, currentlyActive) {
  if (!requireAdmin()) return;

  if (userId === MAIN_ADMIN_UID) {
    showMessage("Main Admin Account Block করা যাবে না।", "error");
    return;
  }

  try {
    const { error } = await supabase
      .from("players")
      .update({
        is_active: !currentlyActive
      })
      .eq("user_id", userId);

    if (error) throw error;

    showMessage(
      currentlyActive
        ? "Player Block হয়েছে।"
        : "Player Unblock হয়েছে।",
      "success"
    );

    await searchAdminPlayers();

  } catch (error) {
    console.error("Player Status Error:", error);

    showMessage(error.message, "error");
  }
}

/* =========================================================
   10. SUPPORT INBOX
========================================================= */

async function loadAdminSupportInbox() {
  if (!requireAdmin()) return;

  const container = $("adminSupportInbox");
  if (!container) return;

  const { data, error } = await supabase
    .from("support_messages")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    container.textContent = error.message;
    return;
  }

  if (!data?.length) {
    container.textContent = "কোনো Support Message নেই।";
    return;
  }

  container.innerHTML = data.map(function (item) {
    return `
      <div class="admin-support-item">
        <p>Player ID: ${escapeHtml(item.user_id)}</p>
        <p>${escapeHtml(item.message || "")}</p>

        <textarea
          id="reply-${escapeHtml(item.id)}"
          placeholder="Admin Reply লিখুন..."
        >${escapeHtml(item.admin_reply || "")}</textarea>

        <button
          data-admin-action="support-reply"
          data-id="${escapeHtml(item.id)}"
        >
          Reply পাঠান
        </button>
      </div>
    `;
  }).join("");
}

async function sendAdminSupportReply(id) {
  if (!requireAdmin()) return;

  const reply = getInputValue("reply-" + id);

  if (!reply) {
    showMessage("Reply লিখুন।", "error");
    return;
  }

  try {
    const { error } = await supabase
      .from("support_messages")
      .update({
        admin_reply: reply,
        replied_at: new Date().toISOString(),
        status: "replied"
      })
      .eq("id", id);

    if (error) throw error;

    showMessage("Support Reply পাঠানো হয়েছে।", "success");

    await loadAdminSupportInbox();

  } catch (error) {
    console.error("Support Reply Error:", error);

    showMessage(error.message, "error");
  }
}

/* =========================================================
   11. ADMIN PANEL EVENTS
========================================================= */

function bindAdminPanelEvents() {
  $("saveBkashButton")?.addEventListener("click", function () {
    saveAdminPaymentNumber("virtual_a");
  });

  $("saveNagadButton")?.addEventListener("click", function () {
    saveAdminPaymentNumber("virtual_b");
  });

  $("saveAviatorSettingsButton")?.addEventListener(
    "click",
    saveAdminAviatorSettings
  );

  $("adminSearchButton")?.addEventListener(
    "click",
    searchAdminPlayers
  );
}

/* =========================================================
   12. AVIATOR PAGE
========================================================= */

async function loadAviatorPage() {
  const status = $("aviatorStatus");
  const multiplier = $("aviatorMultiplier");

  if (multiplier) multiplier.textContent = "1.00x";

  if (status) {
    status.textContent = "Practice Coins Game Engine প্রস্তুত নয়";
  }

  const buttons = [
    "aviatorPlayBtn",
    "aviatorCashoutBtn",
    "aviatorPlayBtn2",
    "aviatorCashoutBtn2"
  ];

  buttons.forEach(function (id) {
    const button = $(id);

    if (button) {
      button.disabled = true;
    }
  });

  try {
    const { data, error } = await supabase
      .from("game_settings")
      .select("is_enabled")
      .eq("game_key", "aviator")
      .maybeSingle();

    if (error) throw error;

    if (data && data.is_enabled === false) {
      if (status) {
        status.textContent = "GAME CURRENTLY UNAVAILABLE";
      }
    }

  } catch (error) {
    console.error("Aviator Status Error:", error);
  }

  setText(
    "aviatorMessage",
    "Practice Coins Game Engine সংযুক্ত হলে খেলা চালু হবে।"
  );

  setText(
    "aviatorMessage2",
    "Practice Coins Game Engine সংযুক্ত হলে খেলা চালু হবে।"
  );
}

/* =========================================================
   13. AVIATOR BET AMOUNT SELECTION
========================================================= */

function selectAviatorBetAmount(amount) {
  const value = Number(amount);

  const allowedAmounts = [
    10, 50, 100, 500, 1000, 5000, 10000
  ];

  if (!allowedAmounts.includes(value)) return;

  selectedAviatorBetAmount = value;

  const first = $("aviatorBetAmount");
  const second = $("aviatorBetAmount2");

  if (first) first.value = value;
  if (second) second.value = value;

  document
    .querySelectorAll("[data-bet]")
    .forEach(function (button) {
      button.classList.toggle(
        "active",
        Number(button.dataset.bet) === value
      );
    });
}

/* =========================================================
   14. AVIATOR UI EVENTS
========================================================= */

function bindAviatorEvents() {
  document
    .querySelectorAll("[data-bet]")
    .forEach(function (button) {
      button.addEventListener("click", function () {
        selectAviatorBetAmount(button.dataset.bet);
      });
    });

  const custom1 = $("aviatorBetAmount");
  const custom2 = $("aviatorBetAmount2");

  [custom1, custom2].forEach(function (input) {
    if (!input) return;

    input.addEventListener("change", function () {
      const value = Number(input.value);

      if (
        Number.isFinite(value) &&
        value >= 10 &&
        value <= 10000
      ) {
        selectedAviatorBetAmount = value;
      }
    });
  });

  [
    "aviatorPlayBtn",
    "aviatorCashoutBtn",
    "aviatorPlayBtn2",
    "aviatorCashoutBtn2"
  ].forEach(function (id) {
    const button = $(id);

    if (button) {
      button.disabled = true;
    }
  });
}

/* =========================================================
   15. GLOBAL ADMIN ACTION EVENTS
========================================================= */

function bindAdminActionEvents() {
  document.addEventListener("click", async function (event) {
    const button = event.target.closest("[data-admin-action]");

    if (!button) return;

    const action = button.dataset.adminAction;
    const id = button.dataset.id;

    if (!requireAdmin()) return;

    button.disabled = true;

    try {
      switch (action) {
        case "approve-deposit":
          await updateAdminRequestStatus(
            "deposit_requests",
            id,
            "approved"
          );
          break;

        case "reject-deposit":
          await updateAdminRequestStatus(
            "deposit_requests",
            id,
            "rejected"
          );
          break;

        case "approve-withdrawal":
          await updateAdminRequestStatus(
            "withdrawal_requests",
            id,
            "approved"
          );
          break;

        case "reject-withdrawal":
          await updateAdminRequestStatus(
            "withdrawal_requests",
            id,
            "rejected"
          );
          break;

        case "approve-pin":
          await updateAdminRequestStatus(
            "pin_reset_requests",
            id,
            "approved"
          );
          break;

        case "reject-pin":
          await updateAdminRequestStatus(
            "pin_reset_requests",
            id,
            "rejected"
          );
          break;

        case "approve-bonus":
          await updateAdminRequestStatus(
            "app_download_bonus",
            id,
            "approved"
          );
          break;

        case "reject-bonus":
          await updateAdminRequestStatus(
            "app_download_bonus",
            id,
            "rejected"
          );
          break;

        case "toggle-player":
          await togglePlayerStatus(
            id,
            button.dataset.active === "true"
          );
          break;

        case "support-reply":
          await sendAdminSupportReply(id);
          break;
      }

    } finally {
      button.disabled = false;
    }
  });
}

/* =========================================================
   16. APP EVENTS
========================================================= */

function bindAppEvents() {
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

  $("profileForm")?.addEventListener(
    "submit",
    saveProfile
  );

  $("pinForm")?.addEventListener(
    "submit",
    setTransactionPin
  );

  $("pinResetForm")?.addEventListener(
    "submit",
    requestPinReset
  );

  document
    .querySelectorAll("[data-page]")
    .forEach(function (button) {
      button.addEventListener("click", function () {
        showPage(button.dataset.page);
      });
    });

  bindAviatorEvents();
  bindAdminActionEvents();
}

/* =========================================================
   17. INITIALIZE APP
========================================================= */

async function initializeApp() {
  if (appInitialized) return;

  appInitialized = true;

  bindAppEvents();

  showAuth();

  try {
    const { data, error } =
      await supabase.auth.getSession();

    if (error) throw error;

    currentUser = data.session?.user || null;

    if (currentUser) {
      await loadApplication();
    }

  } catch (error) {
    console.error("Initialize Error:", error);

    showAuth();

    showMessage(
      error.message || "App চালু করা যায়নি।",
      "error"
    );
  }

  supabase.auth.onAuthStateChange(
    async function (event, session) {
      if (event === "SIGNED_OUT") {
        currentUser = null;
        currentPlayer = null;
        isAdmin = false;
        isBlocked = false;

        showAuth();
        return;
      }

      if (
        event === "SIGNED_IN" &&
        session?.user
      ) {
        currentUser = session.user;

        await loadApplication();
      }
    }
  );
}

/* =========================================================
   18. GLOBAL FUNCTIONS
========================================================= */

window.showPage = showPage;
window.logoutPlayer = logoutPlayer;
window.copyText = copyText;

window.saveAdminPaymentNumber =
  saveAdminPaymentNumber;

window.saveAdminAviatorSettings =
  saveAdminAviatorSettings;

window.searchAdminPlayers =
  searchAdminPlayers;

window.selectAviatorBetAmount =
  selectAviatorBetAmount;

/* =========================================================
   19. START APPLICATION
========================================================= */

if (document.readyState === "loading") {
  document.addEventListener(
    "DOMContentLoaded",
    initializeApp
  );
} else {
  initializeApp();
}

/* =========================================================
   COMPLETE app.js — ALL 5 PARTS END
========================================================= */
