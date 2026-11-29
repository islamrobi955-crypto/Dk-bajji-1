/* ==========================================
   BIKASH12 BAJI
   COMPLETE app.js — PART 1 OF 5
   AUTHENTICATION + CORE FUNCTIONS
========================================== */

"use strict";

/* ==========================================
   1. SUPABASE CONFIGURATION
========================================== */

const SUPABASE_URL = "https://yfvntswzolcagfauxons.supabase.co";

const SUPABASE_KEY = "sb_publishable_TPjwrOvBZBPffBbfGg2g_A_Zws001wL";

const ADMIN_UID = "1470dafc-ecc1-49b7-afc3-6b9662f00015";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

/* ==========================================
   2. GLOBAL VARIABLES
========================================== */

let currentUser = null;
let currentPlayer = null;
let isAdmin = false;
let isPlayerBlocked = false;
let currentPage = "home";

/* ==========================================
   3. COMMON HELPERS
========================================== */

const $ = (id) => document.getElementById(id);

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function money(value) {
  return Number(value || 0).toLocaleString("en-BD");
}

function dateText(value) {
  if (!value) return "-";

  return new Date(value).toLocaleString("en-BD", {
    dateStyle: "medium",
    timeStyle: "short"
  });
}

function notify(message, type = "info") {
  let box = $("toastMessage");

  if (!box) {
    box = document.createElement("div");
    box.id = "toastMessage";

    box.style.cssText = `
      position:fixed;
      bottom:25px;
      left:50%;
      transform:translateX(-50%);
      z-index:99999;
      padding:13px 20px;
      border-radius:12px;
      background:#171717;
      color:#fff;
      border:1px solid #d6a600;
      box-shadow:0 0 18px #d6a60055;
      max-width:90%;
      text-align:center;
    `;

    document.body.appendChild(box);
  }

  box.textContent = message;
  box.style.display = "block";

  clearTimeout(box.hideTimer);

  box.hideTimer = setTimeout(() => {
    box.style.display = "none";
  }, 3500);
}

function setMessage(message, type = "error") {
  const box = $("authMessage");

  if (!box) {
    notify(message, type);
    return;
  }

  box.textContent = message;
  box.style.display = "block";
  box.style.color = type === "success" ? "#00d68f" : "#ff6464";
}

function validBangladeshMobile(number) {
  return /^01[3-9]\d{8}$/.test(
    String(number || "").replace(/\s+/g, "")
  );
}

/* ==========================================
   4. AUTH SECTION CONTROL
========================================== */

function showAuthSection() {
  if ($("authSection")) $("authSection").style.display = "block";
  if ($("appSection")) $("appSection").style.display = "none";
}

function showAppSection() {
  if ($("authSection")) $("authSection").style.display = "none";
  if ($("appSection")) $("appSection").style.display = "block";
}

function showLoginForm() {
  if ($("loginForm")) $("loginForm").style.display = "block";
  if ($("registerForm")) $("registerForm").style.display = "none";
  if ($("resetForm")) $("resetForm").style.display = "none";

  if ($("loginTab")) $("loginTab").classList.add("active");
  if ($("registerTab")) $("registerTab").classList.remove("active");

  if ($("authMessage")) $("authMessage").textContent = "";
}

function showRegisterForm() {
  if ($("loginForm")) $("loginForm").style.display = "none";
  if ($("registerForm")) $("registerForm").style.display = "block";
  if ($("resetForm")) $("resetForm").style.display = "none";

  if ($("loginTab")) $("loginTab").classList.remove("active");
  if ($("registerTab")) $("registerTab").classList.add("active");

  if ($("authMessage")) $("authMessage").textContent = "";
}

function showResetForm() {
  if ($("loginForm")) $("loginForm").style.display = "none";
  if ($("registerForm")) $("registerForm").style.display = "none";
  if ($("resetForm")) $("resetForm").style.display = "block";

  if ($("authMessage")) $("authMessage").textContent = "";
}

/* ==========================================
   5. PLAYER REGISTRATION
========================================== */

async function registerPlayer(event) {
  if (event) event.preventDefault();

  const name = $("registerName")?.value.trim() || "";
  const mobile = $("registerMobile")?.value.trim() || "";
  const email = $("registerEmail")?.value.trim() || "";
  const password = $("registerPassword")?.value || "";
  const confirmPassword = $("confirmPassword")?.value || "";

  if (!name || !email || !password) {
    setMessage("সব প্রয়োজনীয় তথ্য পূরণ করুন।");
    return;
  }

  if (mobile && !validBangladeshMobile(mobile)) {
    setMessage("সঠিক বাংলাদেশি মোবাইল নম্বর দিন।");
    return;
  }

  if (password.length < 6) {
    setMessage("পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।");
    return;
  }

  if (password !== confirmPassword) {
    setMessage("দুটি পাসওয়ার্ড মিলছে না।");
    return;
  }

  const button = $("registerForm")?.querySelector(
    'button[type="submit"]'
  );

  if (button) button.disabled = true;

  try {
    const { data, error } = await supabaseClient.auth.signUp({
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

    if (data.user && !data.session) {
      setMessage(
        "রেজিস্ট্রেশন সফল। ইমেইল যাচাই করে Login করুন।",
        "success"
      );
    } else {
      setMessage("রেজিস্ট্রেশন সফল হয়েছে।", "success");
    }

    if ($("registerForm")) $("registerForm").reset();

    showLoginForm();

  } catch (error) {
    console.error("Registration error:", error);
    setMessage(error.message || "রেজিস্ট্রেশন করা যায়নি।");

  } finally {
    if (button) button.disabled = false;
  }
}

/* ==========================================
   6. PLAYER LOGIN
========================================== */

async function loginPlayer(event) {
  if (event) event.preventDefault();

  const email = $("loginEmail")?.value.trim() || "";
  const password = $("loginPassword")?.value || "";

  if (!email || !password) {
    setMessage("Gmail এবং Password দিন।");
    return;
  }

  const button = $("loginForm")?.querySelector(
    'button[type="submit"]'
  );

  if (button) button.disabled = true;

  try {
    const { data, error } =
      await supabaseClient.auth.signInWithPassword({
        email,
        password
      });

    if (error) throw error;

    currentUser = data.user;

    await loadApplication();

  } catch (error) {
    console.error("Login error:", error);
    setMessage(error.message || "Login করা যায়নি।");

  } finally {
    if (button) button.disabled = false;
  }
}

/* ==========================================
   7. FORGOT PASSWORD
========================================== */

async function sendPasswordReset(event) {
  if (event) event.preventDefault();

  const email = $("resetEmail")?.value.trim() || "";

  if (!email) {
    setMessage("আপনার Gmail লিখুন।");
    return;
  }

  try {
    const { error } =
      await supabaseClient.auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin +
          window.location.pathname
      });

    if (error) throw error;

    setMessage(
      "Password reset link আপনার Gmail-এ পাঠানো হয়েছে।",
      "success"
    );

  } catch (error) {
    console.error("Password reset error:", error);
    setMessage(error.message || "Reset link পাঠানো যায়নি।");
  }
}

/* ==========================================
   8. LOGOUT
========================================== */

async function logoutPlayer() {
  try {
    const { error } = await supabaseClient.auth.signOut();

    if (error) throw error;

    currentUser = null;
    currentPlayer = null;
    isAdmin = false;
    isPlayerBlocked = false;

    showAuthSection();
    showLoginForm();

  } catch (error) {
    console.error("Logout error:", error);
    notify("Logout করা যায়নি।");
  }
}

/* ==========================================
   9. LOAD APPLICATION
========================================== */

async function loadApplication() {
  if (!currentUser) {
    const { data } = await supabaseClient.auth.getUser();
    currentUser = data?.user || null;
  }

  if (!currentUser) {
    showAuthSection();
    showLoginForm();
    return;
  }

  isAdmin = currentUser.id === ADMIN_UID;

  currentPlayer = null;
  isPlayerBlocked = false;

  if (!isAdmin) {
    const { data, error } = await supabaseClient
      .from("players")
      .select("*")
      .eq("user_id", currentUser.id)
      .maybeSingle();

    if (error) {
      console.error("Player profile error:", error);
      notify("Player profile লোড করা যায়নি।");
      return;
    }

    if (!data) {
      notify("Player profile পাওয়া যায়নি।");
      return;
    }

    currentPlayer = data;

    isPlayerBlocked =
      data.is_blocked === true ||
      data.status === "blocked" ||
      data.is_active === false;
  }

  showAppSection();

  if (isAdmin) {
    if ($("adminMenuBtn")) {
      $("adminMenuBtn").style.display = "block";
    }

    if (typeof loadAdminPanel === "function") {
      await loadAdminPanel();
    }

    if (typeof showPage === "function") {
      showPage("admin");
    }

    return;
  }

  if ($("adminMenuBtn")) {
    $("adminMenuBtn").style.display = "none";
  }

  if (isPlayerBlocked) {
    notify("আপনার অ্যাকাউন্ট সাময়িকভাবে Block করা হয়েছে। Support-এ যোগাযোগ করুন।");

    if (typeof showPage === "function") {
      showPage("support");
    }

    return;
  }

  if (typeof updateHeader === "function") {
    updateHeader();
  }

  if (typeof showPage === "function") {
    showPage("home");
  }
}

/* ==========================================
   PART 1 END
   NEXT: PART 2
========================================== */

/* ==========================================
   BIKASH12 BAJI
   COMPLETE app.js — PART 2 OF 5
   HEADER + NAVIGATION + HOME + PROFILE
========================================== */

/* ==========================================
   10. UPDATE HEADER
========================================== */

function updateHeader() {
  const name =
    currentPlayer?.full_name ||
    currentPlayer?.display_name ||
    currentUser?.user_metadata?.display_name ||
    currentUser?.email?.split("@")[0] ||
    "Player";

  const welcome = $("welcomeName");
  if (welcome) welcome.textContent = name;

  const profileName = $("profileName");
  if (profileName) profileName.textContent = name;

  const email = $("profileEmail");
  if (email) email.textContent = currentUser?.email || "";

  const avatar = $("playerAvatar");
  if (avatar) {
    avatar.textContent = name.charAt(0).toUpperCase();
  }
}

/* ==========================================
   11. PAGE NAVIGATION
========================================== */

function showPage(page) {
  if (isPlayerBlocked && !isAdmin && page !== "support") {
    notify("অ্যাকাউন্ট Block আছে। Support ব্যবহার করুন।");
    page = "support";
  }

  currentPage = page;

  const pages = [
    "home",
    "profile",
    "wallet",
    "security",
    "bonus",
    "history",
    "support",
    "about",
    "admin"
  ];

  pages.forEach((name) => {
    const section = $(name + "Page");

    if (section) {
      section.style.display = name === page ? "block" : "none";
    }
  });

  document.querySelectorAll("[data-page]").forEach((button) => {
    button.classList.toggle(
      "active",
      button.dataset.page === page
    );
  });

  if ($("sideMenu")) {
    $("sideMenu").classList.remove("open");
  }

  if (page === "home") loadHomePage();
  if (page === "profile") loadProfilePage();
  if (page === "wallet") loadWallet();
  if (page === "security") loadSecurityPage();
  if (page === "bonus") loadBonusPage();
  if (page === "history") loadHistoryPage();
  if (page === "support") loadSupportPage();
  if (page === "about") loadAboutPage();
  if (page === "admin" && isAdmin) loadAdminPanel();

  window.scrollTo({ top: 0, behavior: "smooth" });
}

/* ==========================================
   12. HOME PAGE
========================================== */

async function loadHomePage() {
  if (isAdmin || !currentUser) return;

  const container = $("homePlayerInfo");
  if (!container) return;

  const player = currentPlayer || {};

  const name =
    player.full_name ||
    player.display_name ||
    currentUser.email?.split("@")[0] ||
    "Player";

  const coins = Number(player.coins || player.balance || 0);

  container.innerHTML = `
    <div class="royal-player-card">
      <div class="royal-player-avatar">
        ${esc(name.charAt(0).toUpperCase())}
      </div>

      <div class="royal-player-details">
        <h2>Welcome, ${esc(name)}</h2>
        <p>ROYAL PLAYER</p>
      </div>

      <div class="royal-player-balance">
        <small>My Coins</small>
        <h2>৳ ${money(coins)}</h2>
      </div>
    </div>

    <div class="royal-home-shortcuts">
      <button type="button" onclick="showPage('wallet')">
        <span>♢</span>
        <b>Wallet</b>
      </button>

      <button type="button" onclick="showPage('bonus')">
        <span>🎁</span>
        <b>Bonus</b>
      </button>

      <button type="button" onclick="showPage('history')">
        <span>▤</span>
        <b>History</b>
      </button>

      <button type="button" onclick="showPage('support')">
        <span>✉</span>
        <b>Support</b>
      </button>
    </div>

    <div class="royal-welcome-card">
      <h3>♛ BIKASH12 BAJI</h3>
      <p>Welcome to the Royal Player Zone.</p>
      <p>আপনার অ্যাকাউন্ট ও কার্যক্রম এখানে পরিচালনা করুন।</p>
    </div>
  `;
}

/* ==========================================
   13. PROFILE PAGE
========================================== */

async function loadProfilePage() {
  if (!currentUser) return;

  const container = $("profileContent");
  if (!container) return;

  const player = currentPlayer || {};

  container.innerHTML = `
    <div class="royal-section-card">
      <h2>♛ My Profile</h2>

      <div class="royal-profile-avatar">
        ${esc(
          (player.full_name || currentUser.email || "P")
            .charAt(0)
            .toUpperCase()
        )}
      </div>

      <label>Full Name</label>
      <input
        id="editProfileName"
        type="text"
        value="${esc(player.full_name || "")}"
        maxlength="60"
        placeholder="আপনার নাম"
      >

      <label>Email Address</label>
      <input
        type="email"
        value="${esc(currentUser.email || "")}"
        disabled
      >

      <label>Mobile Number</label>
      <input
        id="editProfileMobile"
        type="tel"
        value="${esc(player.mobile_number || "")}"
        maxlength="11"
        placeholder="01XXXXXXXXX"
      >

      <button
        type="button"
        onclick="saveProfile()"
        class="royal-primary-btn"
      >
        Save Profile
      </button>
    </div>
  `;
}

async function saveProfile() {
  if (!currentUser || isAdmin) return;

  const name = $("editProfileName")?.value.trim() || "";
  const mobile = $("editProfileMobile")?.value.trim() || "";

  if (!name) {
    notify("আপনার নাম লিখুন।");
    return;
  }

  if (mobile && !validBangladeshMobile(mobile)) {
    notify("সঠিক মোবাইল নম্বর দিন।");
    return;
  }

  try {
    const { data, error } = await supabaseClient
      .from("players")
      .update({
        full_name: name,
        mobile_number: mobile
      })
      .eq("user_id", currentUser.id)
      .select()
      .single();

    if (error) throw error;

    currentPlayer = data;

    updateHeader();
    notify("Profile সফলভাবে আপডেট হয়েছে।");

    loadProfilePage();

  } catch (error) {
    console.error("Save profile error:", error);
    notify(error.message || "Profile আপডেট করা যায়নি।");
  }
}

/* ==========================================
   14. WALLET PAGE SETTINGS
========================================== */

function setWalletPaymentMethod(method) {
  const select = $("depositMethod");

  if (select) {
    select.value = method;
  }

  const form = $("depositForm");

  if (form) {
    form.scrollIntoView({
      behavior: "smooth",
      block: "center"
    });
  }
}

function setWithdrawalMethod(method) {
  const select = $("withdrawMethod");

  if (select) {
    select.value = method;
  }

  const form = $("withdrawalForm");

  if (form) {
    form.scrollIntoView({
      behavior: "smooth",
      block: "center"
    });
  }
}

/* ==========================================
   15. WALLET PAGE
========================================== */

async function loadWallet() {
  const container = $("walletContent");

  if (!container || !currentUser || isAdmin) return;

  const { data: player, error } = await supabaseClient
    .from("players")
    .select("*")
    .eq("user_id", currentUser.id)
    .maybeSingle();

  if (error) {
    console.error("Wallet player error:", error);
    container.innerHTML = `
      <p class="error-message">Wallet তথ্য লোড করা যায়নি।</p>
    `;
    return;
  }

  if (player) {
    currentPlayer = player;
  }

  const coins = Number(
    currentPlayer?.coins ||
    currentPlayer?.balance ||
    0
  );

  container.innerHTML = `
    <div class="royal-section-card">
      <h2>♢ My Wallet</h2>

      <div class="royal-wallet-balance">
        <small>Available Coins</small>
        <h1>৳ ${money(coins)}</h1>
      </div>

      <div class="royal-wallet-actions">
        <button
          type="button"
          onclick="setWalletPaymentMethod('bkash')"
        >
          Deposit bKash
        </button>

        <button
          type="button"
          onclick="setWalletPaymentMethod('nagad')"
        >
          Deposit Nagad
        </button>

        <button
          type="button"
          onclick="setWithdrawalMethod('bkash')"
        >
          Withdraw bKash
        </button>

        <button
          type="button"
          onclick="setWithdrawalMethod('nagad')"
        >
          Withdraw Nagad
        </button>
      </div>

      <div class="royal-wallet-form">
        <h3>Deposit Request</h3>

        <form id="depositForm" onsubmit="submitDeposit(event)">
          <label>Payment Method</label>

          <select id="depositMethod" required>
            <option value="bkash">bKash</option>
            <option value="nagad">Nagad</option>
          </select>

          <label>Amount</label>

          <input
            id="depositAmount"
            type="number"
            min="1"
            step="1"
            required
            placeholder="Amount"
          >

          <label>Sender Mobile Number</label>

          <input
            id="depositMobile"
            type="tel"
            maxlength="11"
            required
            placeholder="01XXXXXXXXX"
          >

          <label>Transaction ID</label>

          <input
            id="depositTrxId"
            type="text"
            required
            placeholder="Transaction ID"
          >

          <button type="submit" class="royal-primary-btn">
            Submit Deposit Request
          </button>
        </form>
      </div>

      <div class="royal-wallet-form">
        <h3>Withdrawal Request</h3>

        <form
          id="withdrawalForm"
          onsubmit="submitWithdrawal(event)"
        >
          <label>Payment Method</label>

          <select id="withdrawMethod" required>
            <option value="bkash">bKash</option>
            <option value="nagad">Nagad</option>
          </select>

          <label>Withdrawal Amount</label>

          <input
            id="withdrawAmount"
            type="number"
            min="1"
            step="1"
            required
            placeholder="Amount"
          >

          <label>Payment Mobile Number</label>

          <input
            id="withdrawMobile"
            type="tel"
            maxlength="11"
            required
            autocomplete="off"
            placeholder="01XXXXXXXXX"
          >

          <label>Security PIN</label>

          <input
            id="withdrawPin"
            type="password"
            inputmode="numeric"
            maxlength="6"
            required
            placeholder="Your PIN"
          >

          <button type="submit" class="royal-primary-btn">
            Submit Withdrawal Request
          </button>
        </form>
      </div>

      <div id="walletHistory"></div>
    </div>
  `;

  await loadWalletHistory();
}

/* ==========================================
   PART 2 END
   NEXT: PART 3
========================================== */

/* ==========================================
   BIKASH12 BAJI
   COMPLETE app.js — PART 3 OF 5
   DEPOSIT + WITHDRAWAL + SECURITY
========================================== */

/* ==========================================
   16. SUBMIT DEPOSIT REQUEST
========================================== */

async function submitDeposit(event) {
  if (event) event.preventDefault();

  if (!currentUser || isAdmin || isPlayerBlocked) {
    notify("এই কাজটি করার অনুমতি নেই।");
    return;
  }

  const method = $("depositMethod")?.value || "";
  const amount = Number($("depositAmount")?.value || 0);
  const mobile = $("depositMobile")?.value.trim() || "";
  const trxId = $("depositTrxId")?.value.trim() || "";

  if (!["bkash", "nagad"].includes(method)) {
    notify("সঠিক Payment Method নির্বাচন করুন।");
    return;
  }

  if (!Number.isFinite(amount) || amount <= 0) {
    notify("সঠিক Amount লিখুন।");
    return;
  }

  if (!validBangladeshMobile(mobile)) {
    notify("সঠিক Sender Mobile Number দিন।");
    return;
  }

  if (!trxId) {
    notify("Transaction ID লিখুন।");
    return;
  }

  const button = $("depositForm")?.querySelector(
    'button[type="submit"]'
  );

  if (button) button.disabled = true;

  try {
    const { error } = await supabaseClient
      .from("deposit_requests")
      .insert({
        user_id: currentUser.id,
        amount,
        payment_method: method,
        mobile_number: mobile,
        transaction_id: trxId,
        status: "pending"
      });

    if (error) throw error;

    $("depositForm")?.reset();

    notify("Deposit Request Admin-এর কাছে পাঠানো হয়েছে।");

    await loadWalletHistory();

  } catch (error) {
    console.error("Deposit request error:", error);
    notify(error.message || "Deposit Request পাঠানো যায়নি।");

  } finally {
    if (button) button.disabled = false;
  }
}

/* ==========================================
   17. SUBMIT WITHDRAWAL REQUEST
========================================== */

async function submitWithdrawal(event) {
  if (event) event.preventDefault();

  if (!currentUser || isAdmin || isPlayerBlocked) {
    notify("এই কাজটি করার অনুমতি নেই।");
    return;
  }

  const method = $("withdrawMethod")?.value || "";
  const amount = Number($("withdrawAmount")?.value || 0);
  const mobile = $("withdrawMobile")?.value.trim() || "";
  const pin = $("withdrawPin")?.value || "";

  if (!["bkash", "nagad"].includes(method)) {
    notify("সঠিক Payment Method নির্বাচন করুন।");
    return;
  }

  if (!Number.isFinite(amount) || amount <= 0) {
    notify("সঠিক Withdrawal Amount লিখুন।");
    return;
  }

  if (!validBangladeshMobile(mobile)) {
    notify("সঠিক Payment Mobile Number দিন।");
    return;
  }

  if (!/^\d{4,6}$/.test(pin)) {
    notify("৪ থেকে ৬ সংখ্যার Security PIN দিন।");
    return;
  }

  const button = $("withdrawalForm")?.querySelector(
    'button[type="submit"]'
  );

  if (button) button.disabled = true;

  try {
    const { error } = await supabaseClient.rpc(
      "submit_withdrawal_request",
      {
        p_mobile_number: mobile,
        p_amount: amount,
        p_pin: pin,
        p_payment_method: method
      }
    );

    if (error) throw error;

    $("withdrawalForm")?.reset();

    notify("Withdrawal Request সফলভাবে পাঠানো হয়েছে।");

    await loadWallet();
    await loadWalletHistory();

  } catch (error) {
    console.error("Withdrawal error:", error);
    notify(error.message || "Withdrawal Request পাঠানো যায়নি।");

  } finally {
    if (button) button.disabled = false;
  }
}

/* ==========================================
   18. LOAD WALLET HISTORY
========================================== */

async function loadWalletHistory() {
  const container = $("walletHistory");

  if (!container || !currentUser) return;

  container.innerHTML = `
    <h3>Recent Wallet Requests</h3>
    <p>Loading...</p>
  `;

  try {
    const [depositsResult, withdrawalsResult] = await Promise.all([
      supabaseClient
        .from("deposit_requests")
        .select("*")
        .eq("user_id", currentUser.id)
        .order("created_at", { ascending: false })
        .limit(10),

      supabaseClient
        .from("withdrawal_requests")
        .select("*")
        .eq("user_id", currentUser.id)
        .order("created_at", { ascending: false })
        .limit(10)
    ]);

    if (depositsResult.error) throw depositsResult.error;
    if (withdrawalsResult.error) throw withdrawalsResult.error;

    const deposits = depositsResult.data || [];
    const withdrawals = withdrawalsResult.data || [];

    const records = [
      ...deposits.map((item) => ({
        ...item,
        request_type: "Deposit"
      })),

      ...withdrawals.map((item) => ({
        ...item,
        request_type: "Withdrawal"
      }))
    ].sort((a, b) =>
      new Date(b.created_at) - new Date(a.created_at)
    );

    container.innerHTML = `
      <h3>Recent Wallet Requests</h3>

      ${
        records.length
          ? records.map((item) => `
            <div class="royal-history-item">
              <div>
                <b>${esc(item.request_type)}</b>
                <small>${dateText(item.created_at)}</small>
                <small>${esc(item.payment_method || "-")}</small>
              </div>

              <div>
                <b>৳ ${money(item.amount)}</b>
                <small class="status-${esc(item.status || "pending")}">
                  ${esc(item.status || "pending")}
                </small>
              </div>
            </div>
          `).join("")
          : "<p>কোনো Wallet Request পাওয়া যায়নি।</p>"
      }
    `;

  } catch (error) {
    console.error("Wallet history error:", error);

    container.innerHTML = `
      <h3>Recent Wallet Requests</h3>
      <p>History লোড করা যায়নি।</p>
    `;
  }
}

/* ==========================================
   19. SECURITY PAGE
========================================== */

async function loadSecurityPage() {
  const container = $("securityContent");

  if (!container || !currentUser || isAdmin) return;

  container.innerHTML = `
    <div class="royal-section-card">
      <h2>♜ Security Center</h2>

      <h3>Set / Change Security PIN</h3>

      <form id="securityPinForm" onsubmit="setPlayerPin(event)">
        <label>New PIN</label>

        <input
          id="newSecurityPin"
          type="password"
          inputmode="numeric"
          minlength="4"
          maxlength="6"
          required
          placeholder="৪-৬ সংখ্যার PIN"
        >

        <label>Confirm PIN</label>

        <input
          id="confirmSecurityPin"
          type="password"
          inputmode="numeric"
          minlength="4"
          maxlength="6"
          required
          placeholder="আবার PIN লিখুন"
        >

        <button type="submit" class="royal-primary-btn">
          Save Security PIN
        </button>
      </form>

      <hr>

      <h3>Forgot Security PIN?</h3>

      <p>Admin-এর কাছে PIN Reset Request পাঠান।</p>

      <button
        type="button"
        onclick="requestPinReset()"
        class="royal-primary-btn"
      >
        Request PIN Reset
      </button>
    </div>
  `;
}

/* ==========================================
   20. SET PLAYER PIN
========================================== */

async function setPlayerPin(event) {
  if (event) event.preventDefault();

  if (!currentUser || isAdmin || isPlayerBlocked) {
    notify("এই কাজটি করার অনুমতি নেই।");
    return;
  }

  const pin = $("newSecurityPin")?.value || "";
  const confirmPin = $("confirmSecurityPin")?.value || "";

  if (!/^\d{4,6}$/.test(pin)) {
    notify("PIN অবশ্যই ৪ থেকে ৬ সংখ্যার হতে হবে।");
    return;
  }

  if (pin !== confirmPin) {
    notify("দুটি PIN মিলছে না।");
    return;
  }

  try {
    const { error } = await supabaseClient.rpc(
      "set_security_pin",
      {
        p_new_pin: pin
      }
    );

    if (error) throw error;

    $("securityPinForm")?.reset();

    notify("Security PIN সফলভাবে সেট হয়েছে।");

  } catch (error) {
    console.error("Set PIN error:", error);
    notify(error.message || "PIN সেট করা যায়নি।");
  }
}

/* ==========================================
   21. REQUEST PIN RESET
========================================== */

async function requestPinReset() {
  if (!currentUser || isAdmin || isPlayerBlocked) {
    notify("এই কাজটি করার অনুমতি নেই।");
    return;
  }

  const confirmed = window.confirm(
    "আপনি কি Admin-এর কাছে PIN Reset Request পাঠাতে চান?"
  );

  if (!confirmed) return;

  try {
    const { error } = await supabaseClient.rpc(
      "request_pin_reset"
    );

    if (error) throw error;

    notify("PIN Reset Request Admin-এর কাছে পাঠানো হয়েছে।");

  } catch (error) {
    console.error("PIN reset request error:", error);
    notify(error.message || "PIN Reset Request পাঠানো যায়নি।");
  }
}

/* ==========================================
   PART 3 END
   NEXT: PART 4
========================================== */
/* ==========================================
   BIKASH12 BAJI
   COMPLETE app.js — PART 4 OF 5
   BONUS + HISTORY + SUPPORT + ABOUT
========================================== */

/* ==========================================
   22. BONUS PAGE
========================================== */

async function loadBonusPage() {
  const container = $("bonusContent");

  if (!container || !currentUser || isAdmin) return;

  container.innerHTML = `
    <div class="royal-section-card">
      <h2>🎁 Royal Bonus Center</h2>

      <div class="royal-bonus-card">
        <h3>App Download Bonus</h3>
        <p>অ্যাপ ইনস্টল করার প্রমাণ Admin-এর কাছে পাঠান।</p>

        <form id="downloadBonusForm" onsubmit="submitDownloadBonus(event)">
          <label>Screenshot Upload</label>

          <input
            id="downloadBonusScreenshot"
            type="file"
            accept="image/*"
            required
          >

          <button type="submit" class="royal-primary-btn">
            Submit Bonus Request
          </button>
        </form>

        <p id="downloadBonusStatus"></p>
      </div>

      <div id="bonusHistory"></div>
    </div>
  `;

  await loadBonusHistory();
}

/* ==========================================
   23. SUBMIT APP DOWNLOAD BONUS
========================================== */

async function submitDownloadBonus(event) {
  if (event) event.preventDefault();

  if (!currentUser || isAdmin || isPlayerBlocked) {
    notify("এই কাজটি করার অনুমতি নেই।");
    return;
  }

  const file = $("downloadBonusScreenshot")?.files?.[0];

  if (!file) {
    notify("Screenshot নির্বাচন করুন।");
    return;
  }

  if (!file.type.startsWith("image/")) {
    notify("শুধু Image File আপলোড করা যাবে।");
    return;
  }

  if (file.size > 5 * 1024 * 1024) {
    notify("Image সর্বোচ্চ ৫ MB হতে পারবে।");
    return;
  }

  const button = $("downloadBonusForm")?.querySelector(
    'button[type="submit"]'
  );

  if (button) button.disabled = true;

  try {
    const extension = file.name.split(".").pop() || "jpg";

    const filePath =
      currentUser.id + "/" +
      Date.now() + "." +
      extension;

    const { data: uploadData, error: uploadError } =
      await supabaseClient.storage
        .from("app-download-screenshots")
        .upload(filePath, file, {
          cacheControl: "3600",
          upsert: false
        });

    if (uploadError) throw uploadError;

    const { data: publicData } = supabaseClient.storage
      .from("app-download-screenshots")
      .getPublicUrl(uploadData.path);

    const imageUrl = publicData.publicUrl;

    const { error } = await supabaseClient.rpc(
      "submit_app_download_bonus",
      {
        p_screenshot_url: imageUrl
      }
    );

    if (error) throw error;

    $("downloadBonusForm")?.reset();

    if ($("downloadBonusStatus")) {
      $("downloadBonusStatus").textContent =
        "Request সফলভাবে পাঠানো হয়েছে। Admin Approval-এর অপেক্ষায় থাকুন।";
    }

    notify("Bonus Request পাঠানো হয়েছে।");

    await loadBonusHistory();

  } catch (error) {
    console.error("Download bonus error:", error);
    notify(error.message || "Bonus Request পাঠানো যায়নি।");

  } finally {
    if (button) button.disabled = false;
  }
}

/* ==========================================
   24. BONUS HISTORY
========================================== */

async function loadBonusHistory() {
  const container = $("bonusHistory");

  if (!container || !currentUser) return;

  try {
    const { data, error } = await supabaseClient
      .from("app_download_bonus_requests")
      .select("*")
      .eq("user_id", currentUser.id)
      .order("created_at", { ascending: false });

    if (error) throw error;

    const records = data || [];

    container.innerHTML = `
      <h3>My Bonus Requests</h3>

      ${
        records.length
          ? records.map((item) => `
            <div class="royal-history-item">
              <div>
                <b>App Download Bonus</b>
                <small>${dateText(item.created_at)}</small>
              </div>

              <span class="status-${esc(item.status || "pending")}">
                ${esc(item.status || "pending")}
              </span>
            </div>
          `).join("")
          : "<p>এখনো কোনো Bonus Request নেই।</p>"
      }
    `;

  } catch (error) {
    console.error("Bonus history error:", error);

    container.innerHTML =
      "<p>Bonus History লোড করা যায়নি।</p>";
  }
}

/* ==========================================
   25. TRANSACTION HISTORY PAGE
========================================== */

async function loadHistoryPage() {
  const container = $("historyContent");

  if (!container || !currentUser || isAdmin) return;

  container.innerHTML = `
    <div class="royal-section-card">
      <h2>▤ Transaction History</h2>
      <p>Loading...</p>
    </div>
  `;

  try {
    const { data, error } = await supabaseClient
      .from("coin_transactions")
      .select("*")
      .eq("user_id", currentUser.id)
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) throw error;

    const records = data || [];

    container.innerHTML = `
      <div class="royal-section-card">
        <h2>▤ Transaction History</h2>

        ${
          records.length
            ? records.map((item) => `
              <div class="royal-history-item">
                <div>
                  <b>${esc(item.description || item.type || "Transaction")}</b>
                  <small>${dateText(item.created_at)}</small>
                </div>

                <b>
                  ${Number(item.amount || 0) >= 0 ? "+" : ""}
                  ৳ ${money(item.amount)}
                </b>
              </div>
            `).join("")
            : "<p>কোনো Transaction পাওয়া যায়নি।</p>"
        }
      </div>
    `;

  } catch (error) {
    console.error("Transaction history error:", error);

    container.innerHTML = `
      <div class="royal-section-card">
        <h2>Transaction History</h2>
        <p>History লোড করা যায়নি।</p>
      </div>
    `;
  }
}

/* ==========================================
   26. SUPPORT PAGE
========================================== */

async function loadSupportPage() {
  const container = $("supportContent");

  if (!container || !currentUser) return;

  container.innerHTML = `
    <div class="royal-section-card">
      <h2>✉ Support Center</h2>

      <p>আপনার সমস্যা বা প্রশ্ন Admin-কে জানান।</p>

      <form id="supportForm" onsubmit="submitSupportMessage(event)">
        <label>Subject</label>

        <input
          id="supportSubject"
          type="text"
          maxlength="120"
          required
          placeholder="সমস্যার বিষয়"
        >

        <label>Message</label>

        <textarea
          id="supportMessage"
          rows="5"
          maxlength="2000"
          required
          placeholder="আপনার বিস্তারিত Message লিখুন"
        ></textarea>

        <button type="submit" class="royal-primary-btn">
          Send Message
        </button>
      </form>

      <div id="mySupportMessages"></div>
    </div>
  `;

  await loadMySupportMessages();
}

/* ==========================================
   27. SUBMIT SUPPORT MESSAGE
========================================== */

async function submitSupportMessage(event) {
  if (event) event.preventDefault();

  if (!currentUser) return;

  const subject = $("supportSubject")?.value.trim() || "";
  const message = $("supportMessage")?.value.trim() || "";

  if (!subject || !message) {
    notify("Subject এবং Message লিখুন।");
    return;
  }

  const button = $("supportForm")?.querySelector(
    'button[type="submit"]'
  );

  if (button) button.disabled = true;

  try {
    const { error } = await supabaseClient.rpc(
      "submit_support_message",
      {
        p_subject: subject,
        p_message: message
      }
    );

    if (error) throw error;

    $("supportForm")?.reset();

    notify("Support Message পাঠানো হয়েছে।");

    await loadMySupportMessages();

  } catch (error) {
    console.error("Support message error:", error);
    notify(error.message || "Message পাঠানো যায়নি।");

  } finally {
    if (button) button.disabled = false;
  }
}

/* ==========================================
   28. LOAD MY SUPPORT MESSAGES
========================================== */

async function loadMySupportMessages() {
  const container = $("mySupportMessages");

  if (!container || !currentUser) return;

  try {
    const { data, error } = await supabaseClient
      .from("support_messages")
      .select("*")
      .eq("user_id", currentUser.id)
      .order("created_at", { ascending: false })
      .limit(30);

    if (error) throw error;

    const messages = data || [];

    container.innerHTML = `
      <h3>My Support Messages</h3>

      ${
        messages.length
          ? messages.map((item) => `
            <div class="royal-support-message">
              <b>${esc(item.subject || "Support Message")}</b>

              <p>${esc(item.message || "")}</p>

              <small>${dateText(item.created_at)}</small>

              <div class="royal-admin-reply">
                <b>Admin Reply:</b>
                <p>${esc(item.admin_reply || "এখনো Reply দেওয়া হয়নি।")}</p>
              </div>

              <small>Status: ${esc(item.status || "pending")}</small>
            </div>
          `).join("")
          : "<p>আপনি এখনো কোনো Support Message পাঠাননি।</p>"
      }
    `;

  } catch (error) {
    console.error("My support messages error:", error);

    container.innerHTML =
      "<p>Support Messages লোড করা যায়নি।</p>";
  }
}

/* ==========================================
   29. ABOUT PAGE
========================================== */

async function loadAboutPage() {
  const container = $("aboutContent");

  if (!container) return;

  container.innerHTML = `
    <div class="royal-section-card">
      <h2>♛ BIKASH12 BAJI</h2>

      <p>Welcome to the Royal Player Zone.</p>

      <p>
        আপনার Profile, Wallet, Bonus, Transaction History
        এবং Support সুবিধা এখানে পাওয়া যাবে।
      </p>

      <p>Version: Royal Neon Premium Edition</p>
    </div>
  `;
}

/* ==========================================
   PART 4 END
   NEXT: PART 5
========================================== */

/* ==========================================
   BIKASH12 BAJI
   COMPLETE app.js — PART 5 OF 5
   ADMIN + EVENTS + INITIALIZATION
========================================== */

/* ==========================================
   30. ADMIN PANEL
========================================== */

async function loadAdminPanel() {
  if (!isAdmin || !currentUser) return;

  const container = $("adminContent");

  if (!container) return;

  container.innerHTML = `
    <div class="royal-section-card">
      <h2>♛ ADMIN CONTROL PANEL</h2>
      <p>Welcome, Administrator.</p>

      <div class="royal-admin-menu">
        <button type="button" onclick="loadAdminPanel()">
          Refresh Dashboard
        </button>

        <button type="button" onclick="loadAdminDeposits()">
          Deposit Requests
        </button>

        <button type="button" onclick="loadAdminWithdrawals()">
          Withdrawal Requests
        </button>

        <button type="button" onclick="loadAdminPinRequests()">
          PIN Reset Requests
        </button>

        <button type="button" onclick="loadAdminSupport()">
          Support Messages
        </button>

        <button type="button" onclick="loadAdminPlayers()">
          Player Management
        </button>
      </div>

      <div id="adminDashboardStats"></div>

      <div id="adminWorkArea">
        <p>Admin Option নির্বাচন করুন।</p>
      </div>
    </div>
  `;

  await loadAdminDashboardStats();
}

/* ==========================================
   31. ADMIN DASHBOARD SUMMARY
========================================== */

async function loadAdminDashboardStats() {
  if (!isAdmin) return;

  const container = $("adminDashboardStats");

  if (!container) return;

  try {
    const [playersResult, depositsResult, withdrawalsResult] =
      await Promise.all([
        supabaseClient
          .from("players")
          .select("user_id", { count: "exact", head: true }),

        supabaseClient
          .from("deposit_requests")
          .select("id", { count: "exact", head: true })
          .eq("status", "pending"),

        supabaseClient
          .from("withdrawal_requests")
          .select("id", { count: "exact", head: true })
          .eq("status", "pending")
      ]);

    if (playersResult.error) throw playersResult.error;
    if (depositsResult.error) throw depositsResult.error;
    if (withdrawalsResult.error) throw withdrawalsResult.error;

    container.innerHTML = `
      <div class="royal-admin-stats">
        <div>
          <small>Total Players</small>
          <h2>${money(playersResult.count || 0)}</h2>
        </div>

        <div>
          <small>Pending Deposits</small>
          <h2>${money(depositsResult.count || 0)}</h2>
        </div>

        <div>
          <small>Pending Withdrawals</small>
          <h2>${money(withdrawalsResult.count || 0)}</h2>
        </div>
      </div>
    `;

  } catch (error) {
    console.error("Admin dashboard error:", error);

    container.innerHTML =
      "<p>Dashboard তথ্য লোড করা যায়নি।</p>";
  }
}

/* ==========================================
   32. ADMIN DEPOSIT REQUESTS
========================================== */

async function loadAdminDeposits() {
  if (!isAdmin) return;

  const container = $("adminWorkArea");

  if (!container) return;

  container.innerHTML = "<p>Loading Deposit Requests...</p>";

  try {
    const { data, error } = await supabaseClient
      .from("deposit_requests")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) throw error;

    const records = data || [];

    container.innerHTML = `
      <h3>Deposit Requests</h3>

      ${
        records.length
          ? records.map((item) => `
            <div class="royal-admin-item">
              <b>৳ ${money(item.amount)}</b>

              <p>Player ID: ${esc(item.user_id)}</p>
              <p>Method: ${esc(item.payment_method || "-")}</p>
              <p>Mobile: ${esc(item.mobile_number || "-")}</p>
              <p>Transaction ID: ${esc(item.transaction_id || "-")}</p>
              <p>Date: ${dateText(item.created_at)}</p>
              <p>Status: ${esc(item.status || "pending")}</p>

              ${
                item.status === "pending"
                  ? `
                    <button
                      type="button"
                      onclick="updateDepositStatus('${esc(item.id)}','approved')"
                    >
                      Approve
                    </button>

                    <button
                      type="button"
                      onclick="updateDepositStatus('${esc(item.id)}','rejected')"
                    >
                      Reject
                    </button>
                  `
                  : ""
              }
            </div>
          `).join("")
          : "<p>কোনো Deposit Request নেই।</p>"
      }
    `;

  } catch (error) {
    console.error("Admin deposits error:", error);
    container.innerHTML = "<p>Deposit Requests লোড করা যায়নি।</p>";
  }
}

/* ==========================================
   33. UPDATE DEPOSIT STATUS
========================================== */

async function updateDepositStatus(id, status) {
  if (!isAdmin) return;

  if (!["approved", "rejected"].includes(status)) return;

  const confirmed = window.confirm(
    status === "approved"
      ? "এই Deposit Request Approve করবেন?"
      : "এই Deposit Request Reject করবেন?"
  );

  if (!confirmed) return;

  try {
    const { error } = await supabaseClient.rpc(
      "admin_update_deposit_status",
      {
        p_request_id: id,
        p_status: status
      }
    );

    if (error) throw error;

    notify("Deposit Request আপডেট হয়েছে।");

    await loadAdminDeposits();
    await loadAdminDashboardStats();

  } catch (error) {
    console.error("Update deposit error:", error);
    notify(error.message || "Deposit Status পরিবর্তন করা যায়নি।");
  }
}

/* ==========================================
   34. ADMIN WITHDRAWAL REQUESTS
========================================== */

async function loadAdminWithdrawals() {
  if (!isAdmin) return;

  const container = $("adminWorkArea");

  if (!container) return;

  container.innerHTML = "<p>Loading Withdrawal Requests...</p>";

  try {
    const { data, error } = await supabaseClient
      .from("withdrawal_requests")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) throw error;

    const records = data || [];

    container.innerHTML = `
      <h3>Withdrawal Requests</h3>

      ${
        records.length
          ? records.map((item) => `
            <div class="royal-admin-item">
              <b>৳ ${money(item.amount)}</b>

              <p>Player ID: ${esc(item.user_id)}</p>
              <p>Method: ${esc(item.payment_method || "-")}</p>
              <p>Mobile: ${esc(item.mobile_number || "-")}</p>
              <p>Date: ${dateText(item.created_at)}</p>
              <p>Status: ${esc(item.status || "pending")}</p>

              ${
                item.status === "pending"
                  ? `
                    <button
                      type="button"
                      onclick="updateWithdrawalStatus('${esc(item.id)}','paid')"
                    >
                      Mark Paid
                    </button>

                    <button
                      type="button"
                      onclick="updateWithdrawalStatus('${esc(item.id)}','rejected')"
                    >
                      Reject
                    </button>
                  `
                  : ""
              }
            </div>
          `).join("")
          : "<p>কোনো Withdrawal Request নেই।</p>"
      }
    `;

  } catch (error) {
    console.error("Admin withdrawals error:", error);

    container.innerHTML =
      "<p>Withdrawal Requests লোড করা যায়নি।</p>";
  }
}

/* ==========================================
   35. UPDATE WITHDRAWAL STATUS
========================================== */

async function updateWithdrawalStatus(id, status) {
  if (!isAdmin) return;

  if (!["paid", "rejected"].includes(status)) return;

  const confirmed = window.confirm(
    status === "paid"
      ? "Withdrawal সম্পন্ন হয়েছে নিশ্চিত করছেন?"
      : "Withdrawal Request Reject করবেন?"
  );

  if (!confirmed) return;

  try {
    const { error } = await supabaseClient.rpc(
      "admin_update_withdrawal_status",
      {
        p_request_id: id,
        p_status: status
      }
    );

    if (error) throw error;

    notify("Withdrawal Status আপডেট হয়েছে।");

    await loadAdminWithdrawals();
    await loadAdminDashboardStats();

  } catch (error) {
    console.error("Update withdrawal error:", error);
    notify(error.message || "Withdrawal Status আপডেট করা যায়নি।");
  }
}

/* ==========================================
   36. ADMIN PIN RESET REQUESTS
========================================== */

async function loadAdminPinRequests() {
  if (!isAdmin) return;

  const container = $("adminWorkArea");

  if (!container) return;

  container.innerHTML = "<p>Loading PIN Reset Requests...</p>";

  try {
    const { data, error } = await supabaseClient
      .from("pin_reset_requests")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) throw error;

    const records = data || [];

    container.innerHTML = `
      <h3>PIN Reset Requests</h3>

      ${
        records.length
          ? records.map((item) => `
            <div class="royal-admin-item">
              <p>Player ID: ${esc(item.user_id)}</p>
              <p>Date: ${dateText(item.created_at)}</p>
              <p>Status: ${esc(item.status || "pending")}</p>

              ${
                item.status === "pending"
                  ? `
                    <button
                      type="button"
                      onclick="updatePinResetStatus('${esc(item.id)}','approved')"
                    >
                      Approve
                    </button>

                    <button
                      type="button"
                      onclick="updatePinResetStatus('${esc(item.id)}','rejected')"
                    >
                      Reject
                    </button>
                  `
                  : ""
              }
            </div>
          `).join("")
          : "<p>কোনো PIN Reset Request নেই।</p>"
      }
    `;

  } catch (error) {
    console.error("PIN reset requests error:", error);

    container.innerHTML =
      "<p>PIN Reset Requests লোড করা যায়নি।</p>";
  }
}

async function updatePinResetStatus(id, status) {
  if (!isAdmin) return;

  if (!["approved", "rejected"].includes(status)) return;

  try {
    const { error } = await supabaseClient.rpc(
      "admin_update_pin_reset_status",
      {
        p_request_id: id,
        p_status: status
      }
    );

    if (error) throw error;

    notify("PIN Reset Request আপডেট হয়েছে।");

    await loadAdminPinRequests();

  } catch (error) {
    console.error("PIN reset update error:", error);
    notify(error.message || "PIN Reset Status আপডেট করা যায়নি।");
  }
}

/* ==========================================
   37. ADMIN SUPPORT INBOX
========================================== */

async function loadAdminSupport() {
  if (!isAdmin) return;

  const container = $("adminWorkArea");

  if (!container) return;

  container.innerHTML = "<p>Loading Support Messages...</p>";

  try {
    const { data, error } = await supabaseClient
      .from("support_messages")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) throw error;

    const messages = data || [];

    container.innerHTML = `
      <h3>Support Inbox</h3>

      ${
        messages.length
          ? messages.map((item) => `
            <div class="royal-admin-item">
              <b>${esc(item.subject || "Support Message")}</b>

              <p>Player ID: ${esc(item.user_id)}</p>
              <p>${esc(item.message || "")}</p>
              <small>${dateText(item.created_at)}</small>

              <p>Previous Reply:</p>
              <p>${esc(item.admin_reply || "No Reply")}</p>

              <textarea
                id="reply-${esc(item.id)}"
                rows="3"
                placeholder="Admin Reply লিখুন"
              ></textarea>

              <button
                type="button"
                onclick="sendAdminReply('${esc(item.id)}')"
              >
                Send Reply
              </button>
            </div>
          `).join("")
          : "<p>কোনো Support Message নেই।</p>"
      }
    `;

  } catch (error) {
    console.error("Admin support error:", error);

    container.innerHTML =
      "<p>Support Inbox লোড করা যায়নি।</p>";
  }
}

async function sendAdminReply(id) {
  if (!isAdmin) return;

  const reply = $("reply-" + id)?.value.trim() || "";

  if (!reply) {
    notify("Reply লিখুন।");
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

    await loadAdminSupport();

  } catch (error) {
    console.error("Admin reply error:", error);
    notify(error.message || "Reply পাঠানো যায়নি।");
  }
}

/* ==========================================
   38. ADMIN PLAYER LIST
========================================== */

async function loadAdminPlayers() {
  if (!isAdmin) return;

  const container = $("adminWorkArea");

  if (!container) return;

  container.innerHTML = `
    <h3>Player Management</h3>

    <input
      id="adminPlayerSearch"
      type="text"
      placeholder="Player ID বা নাম দিয়ে খুঁজুন"
    >

    <button type="button" onclick="searchAdminPlayers()">
      Search Player
    </button>

    <div id="adminPlayerResults"></div>
  `;

  await searchAdminPlayers();
}

async function searchAdminPlayers() {
  if (!isAdmin) return;

  const container = $("adminPlayerResults");

  if (!container) return;

  const search = $("adminPlayerSearch")?.value.trim() || "";

  container.innerHTML = "<p>Loading Players...</p>";

  try {
    let query = supabaseClient
      .from("players")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);

    if (search) {
      query = query.or(
        `full_name.ilike.%${search}%,user_id.eq.${search}`
      );
    }

    const { data, error } = await query;

    if (error) throw error;

    const players = data || [];

    container.innerHTML = `
      ${
        players.length
          ? players.map((player) => `
            <div class="royal-admin-item">
              <b>${esc(player.full_name || "Player")}</b>

              <p>Player ID: ${esc(player.user_id)}</p>
              <p>Coins: ৳ ${money(player.coins || player.balance)}</p>

              <p>
                Status:
                ${
                  player.is_blocked === true ||
                  player.status === "blocked" ||
                  player.is_active === false
                    ? "Blocked"
                    : "Active"
                }
              </p>
            </div>
          `).join("")
          : "<p>কোনো Player পাওয়া যায়নি।</p>"
      }
    `;

  } catch (error) {
    console.error("Player search error:", error);

    container.innerHTML =
      "<p>Player List লোড করা যায়নি।</p>";
  }
}

/* ==========================================
   39. COPY TEXT HELPER
========================================== */

async function copyText(value) {
  try {
    await navigator.clipboard.writeText(String(value || ""));
    notify("Copy করা হয়েছে।");

  } catch (error) {
    console.error("Copy error:", error);
    notify("Copy করা যায়নি।");
  }
}

/* ==========================================
   40. EVENT LISTENERS
========================================== */

function bindApplicationEvents() {
  $("loginForm")?.addEventListener("submit", loginPlayer);

  $("registerForm")?.addEventListener("submit", registerPlayer);

  $("resetForm")?.addEventListener("submit", sendPasswordReset);

  $("loginTab")?.addEventListener("click", showLoginForm);

  $("registerTab")?.addEventListener("click", showRegisterForm);

  $("forgotPasswordBtn")?.addEventListener("click", showResetForm);

  $("backToLogin")?.addEventListener("click", showLoginForm);

  $("logoutBtn")?.addEventListener("click", logoutPlayer);

  $("menuBtn")?.addEventListener("click", () => {
    $("sideMenu")?.classList.toggle("open");
  });

  $("adminMenuBtn")?.addEventListener("click", () => {
    if (!isAdmin) return;
    showPage("admin");
  });

  document.querySelectorAll("[data-page]").forEach((button) => {
    button.addEventListener("click", () => {
      showPage(button.dataset.page);
    });
  });
}

/* ==========================================
   41. APPLICATION INITIALIZATION
========================================== */

async function initializeApplication() {
  if (!window.supabase) {
    console.error("Supabase library not found.");
    notify("Supabase সংযোগ পাওয়া যায়নি।");
    return;
  }

  bindApplicationEvents();

  try {
    const { data, error } =
      await supabaseClient.auth.getSession();

    if (error) throw error;

    currentUser = data.session?.user || null;

    if (currentUser) {
      await loadApplication();
    } else {
      showAuthSection();
      showLoginForm();
    }

  } catch (error) {
    console.error("Application initialization error:", error);

    showAuthSection();
    showLoginForm();

    notify("App চালু করতে সমস্যা হয়েছে।");
  }

  supabaseClient.auth.onAuthStateChange(
    async (event, session) => {
      if (event === "SIGNED_IN" && session?.user) {
        currentUser = session.user;
        await loadApplication();
      }

      if (event === "SIGNED_OUT") {
        currentUser = null;
        currentPlayer = null;
        isAdmin = false;
        isPlayerBlocked = false;

        showAuthSection();
        showLoginForm();
      }
    }
  );
}

/* ==========================================
   42. GLOBAL FUNCTION ACCESS
========================================== */

window.showPage = showPage;
window.loginPlayer = loginPlayer;
window.registerPlayer = registerPlayer;
window.logoutPlayer = logoutPlayer;
window.showLoginForm = showLoginForm;
window.showRegisterForm = showRegisterForm;
window.showResetForm = showResetForm;
window.sendPasswordReset = sendPasswordReset;
window.saveProfile = saveProfile;
window.loadWallet = loadWallet;
window.submitDeposit = submitDeposit;
window.submitWithdrawal = submitWithdrawal;
window.setWalletPaymentMethod = setWalletPaymentMethod;
window.setWithdrawalMethod = setWithdrawalMethod;
window.setPlayerPin = setPlayerPin;
window.requestPinReset = requestPinReset;
window.submitDownloadBonus = submitDownloadBonus;
window.submitSupportMessage = submitSupportMessage;
window.loadAdminPanel = loadAdminPanel;
window.loadAdminDeposits = loadAdminDeposits;
window.updateDepositStatus = updateDepositStatus;
window.loadAdminWithdrawals = loadAdminWithdrawals;
window.updateWithdrawalStatus = updateWithdrawalStatus;
window.loadAdminPinRequests = loadAdminPinRequests;
window.updatePinResetStatus = updatePinResetStatus;
window.loadAdminSupport = loadAdminSupport;
window.sendAdminReply = sendAdminReply;
window.loadAdminPlayers = loadAdminPlayers;
window.searchAdminPlayers = searchAdminPlayers;
window.copyText = copyText;

/* ==========================================
   BIKASH12 BAJI
   COMPLETE app.js — PART 5 OF 5
   END OF FILE
========================================== */

document.addEventListener(
  "DOMContentLoaded",
  initializeApplication
);

