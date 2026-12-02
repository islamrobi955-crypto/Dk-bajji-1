/* =========================================================
   BIKASH12 BAJI — Complete Fixed app.js
   ROYAL NEON PREMIUM EDITION
   ========================================================= */

"use strict";

/* ======================= CONFIGURATION ======================= */

const SUPABASE_URL = "https://yfvntswzolcagfauxons.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_TPjwrOvBZBPffBbfGg2g_A_Zws001wL";
const ADMIN_UID = "1470dafc-ecc1-49b7-afc3-6b9662f00015";

if (!window.supabase) {
  document.body.innerHTML =
    '<div style="background:#05070d;color:white;padding:25px;text-align:center">Supabase library load হয়নি। Internet connection পরীক্ষা করে আবার চেষ্টা করুন।</div>';
  throw new Error("Supabase library not loaded");
}

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY
);

let currentUser = null;
let currentPlayer = null;
let isAdmin = false;
let isBlocked = false;
let currentPage = "home";
let authListenerRegistered = false;

let walletSettings = {
  virtual_a_number: "",
  virtual_b_number: ""
};

const $ = (id) => document.getElementById(id);

/* ======================= HELPERS ======================= */

const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;"
}[c]));

const money = (value) =>
  "৳ " + Number(value || 0).toLocaleString("en-US");

const dateText = (value) =>
  value ? new Date(value).toLocaleString("en-BD") : "—";

function notify(message, type = "info") {
  let box = $("appToast");

  if (!box) {
    box = document.createElement("div");
    box.id = "appToast";
    box.style.cssText =
      "position:fixed;z-index:99999;left:16px;right:16px;bottom:22px;padding:13px 16px;border-radius:12px;background:#151515;color:#fff;border:1px solid #d6a600;box-shadow:0 5px 25px #000;text-align:center;font-weight:600";
    document.body.appendChild(box);
  }

  box.textContent = message;
  box.style.borderColor =
    type === "error" ? "#ff5555" :
    type === "success" ? "#20c997" : "#d6a600";
  box.style.display = "block";

  clearTimeout(notify.timer);
  notify.timer = setTimeout(() => {
    box.style.display = "none";
  }, 4500);
}

function setMessage(id, message, error = false) {
  const el = $(id);
  if (!el) return;
  el.textContent = message || "";
  el.style.color = error ? "#ff7777" : "#18c98b";
}

function validBangladeshMobile(value) {
  const clean = String(value || "").replace(/[ -]/g, "");
  return /^(01[3-9]\d{8}|\+8801[3-9]\d{8})$/.test(clean);
}

/* ======================= AUTH DISPLAY ======================= */

function showAuth() {
  if ($("authSection")) {
    $("authSection").hidden = false;
    $("authSection").style.display = "";
  }
  if ($("appSection")) {
    $("appSection").hidden = true;
    $("appSection").style.display = "none";
  }
}

function showApplication() {
  if ($("authSection")) {
    $("authSection").hidden = true;
    $("authSection").style.display = "none";
  }
  if ($("appSection")) {
    $("appSection").hidden = false;
    $("appSection").style.display = "";
  }
}

function showAuthTab(tab) {
  if ($("loginForm")) $("loginForm").hidden = tab !== "login";
  if ($("registerForm")) $("registerForm").hidden = tab !== "register";
  if ($("resetForm")) $("resetForm").hidden = tab !== "reset";

  if ($("loginTab")) $("loginTab").classList.toggle("active", tab === "login");
  if ($("registerTab")) $("registerTab").classList.toggle("active", tab === "register");

  setMessage("authMessage", "");
}

/* ======================= REGISTRATION ======================= */

async function registerPlayer(event) {
  event?.preventDefault();

  const name = $("registerName")?.value.trim();
  const mobile = $("registerMobile")?.value.trim();
  const email = $("registerEmail")?.value.trim();
  const password = $("registerPassword")?.value || "";
  const confirm = $("confirmPassword")?.value || "";

  if (!name || !mobile || !email || !password) {
    return setMessage("authMessage", "সব তথ্য পূরণ করুন।", true);
  }
  if (!validBangladeshMobile(mobile)) {
    return setMessage("authMessage", "সঠিক বাংলাদেশি মোবাইল নম্বর দিন।", true);
  }
  if (password.length < 6) {
    return setMessage("authMessage", "পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।", true);
  }
  if (password !== confirm) {
    return setMessage("authMessage", "দুইটি পাসওয়ার্ড মিলছে না।", true);
  }

  const button = $("registerForm")?.querySelector('button[type="submit"]');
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

    if (data.session && data.user) {
      currentUser = data.user;
      await loadApplication();
    } else {
      setMessage(
        "authMessage",
        "Registration সফল। Gmail-এ পাঠানো verification link দিয়ে Email Confirm করুন, তারপর Login করুন।"
      );
    }
  } catch (error) {
    setMessage("authMessage", error.message || "Registration failed", true);
  } finally {
    if (button) button.disabled = false;
  }
}

/* ======================= LOGIN ======================= */

async function loginPlayer(event) {
  if (event) {
    event.preventDefault();
    event.stopPropagation();
  }

  console.log("LOGIN BUTTON WORKING");

  const emailInput = $("loginEmail");
  const passwordInput = $("loginPassword");
  const button = $("loginForm")?.querySelector('button[type="submit"]');

  const email = emailInput?.value.trim() || "";
  const password = passwordInput?.value || "";

  if (!email || !password) {
    setMessage("authMessage", "Email ও Password দিন।", true);
    return;
  }

  if (button) button.disabled = true;

  setMessage("authMessage", "Login হচ্ছে...");

  try {
    const { data, error } = await supabaseClient.auth.signInWithPassword({
      email: email,
      password: password
    });

    if (error) {
      throw error;
    }

    if (!data || !data.user) {
      throw new Error("Login user পাওয়া যায়নি।");
    }

    currentUser = data.user;

    await loadApplication();

  } catch (error) {
    console.error("Login error:", error);

    setMessage(
      "authMessage",
      error.message || "Login করা যায়নি। আবার চেষ্টা করুন।",
      true
    );

  } finally {
    if (button) button.disabled = false;
  }
}

/* ======================= PASSWORD RESET ======================= */

async function sendPasswordReset(event) {
  event?.preventDefault();

  const email = $("resetEmail")?.value.trim();
  if (!email) return setMessage("authMessage", "আপনার Gmail দিন।", true);

  try {
    const { error } = await supabaseClient.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin + window.location.pathname
    });
    if (error) throw error;
    setMessage("authMessage", "Password reset link আপনার Gmail-এ পাঠানো হয়েছে।");
  } catch (error) {
    setMessage("authMessage", error.message, true);
  }
}

/* ======================= LOGOUT ======================= */

async function logoutPlayer() {
  try {
    const { error } = await supabaseClient.auth.signOut();
    if (error) throw error;

    currentUser = null;
    currentPlayer = null;
    isAdmin = false;
    isBlocked = false;
    showAuth();
    showAuthTab("login");
  } catch (error) {
    notify(error.message, "error");
  }
}

/* ======================= LOAD APPLICATION ======================= */

async function loadApplication() {
  if (!currentUser) {
showAuth();
    return;
  }

  isAdmin = currentUser.id === ADMIN_UID;

  try {
    const { data, error } = await supabaseClient
      .from("players")
      .select("*")
      .eq("user_id", currentUser.id)
      .maybeSingle();

    if (error) throw error;

    currentPlayer = data;

    if (!currentPlayer && !isAdmin) {
      showAuth();
      notify("Player profile পাওয়া যায়নি। Admin-এর সঙ্গে যোগাযোগ করুন।", "error");
      return;
    }

    isBlocked = !!currentPlayer && currentPlayer.is_active === false;

    showApplication();
    updateHeader();

    if ($("adminMenuBtn")) {
      $("adminMenuBtn").hidden = !isAdmin;
      $("adminMenuBtn").style.display = isAdmin ? "" : "none";
    }

    if (isBlocked) {
      notify("আপনার Account সাময়িকভাবে Restricted। Support-এ যোগাযোগ করতে পারবেন।", "error");
      await showPage("support");
    } else {
      await showPage("home");
    }
  } catch (error) {
    console.error("Application load error:", error);
    notify("Application load error: " + error.message, "error");
  }
}

/* ======================= HEADER ======================= */

function updateHeader() {
  const name = isAdmin
    ? "Administrator"
    : (currentPlayer?.display_name || "Player");
  const coins = currentPlayer?.coins || 0;

  if ($("homePlayerInfo")) {
    $("homePlayerInfo").innerHTML = `
      <div class="premium-panel player-welcome">
        <div>Welcome, <b>${esc(name)}</b></div>
        <h2>${money(coins)}</h2>
        <small>${isAdmin ? "ADMINISTRATOR" : "ROYAL PLAYER"}</small>
      </div>`;
  }
  if ($("headerPlayerName")) $("headerPlayerName").textContent = name;
  if ($("headerCoinBalance")) $("headerCoinBalance").textContent = money(coins);
}

/* ======================= PAGE NAVIGATION ======================= */

function pageElement(page) {
  const map = {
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

  return $(map[page]);
}

/* ======================= PAGE SHOW FUNCTION ======================= */

async function showPage(page) {
  if (!currentUser) {
    showAuth();
    return;
  }

  if (isBlocked && page !== "support") {
    page = "support";
  }

  if (page === "admin" && !isAdmin) {
    notify("Access denied", "error");
    page = "home";
  }

  const target = pageElement(page);

  if (!target) {
    console.error("Page not found:", page);
    return;
  }

  document.querySelectorAll(".app-page").forEach(section => {
    section.hidden = true;
  });

  target.hidden = false;
  currentPage = page;

  if (page === "home") await loadHome();
  if (page === "profile") await loadProfile();
  if (page === "wallet") await loadWallet();
  if (page === "security") await loadSecurity();
  if (page === "bonus") await loadBonus();
  if (page === "history") await loadHistory();
  if (page === "support") await loadSupport();
  if (page === "about") await loadAbout();
  if (page === "admin") await loadAdminPanel();
}

/* ======================= HOME ======================= */

async function loadHome() {
  if (!isAdmin && currentUser) {
    const { data, error } = await supabaseClient
      .from("players")
      .select("*")
      .eq("user_id", currentUser.id)
      .maybeSingle();

    if (!error && data) currentPlayer = data;
  }
  updateHeader();
}

/* ======================= PROFILE ======================= */

async function loadProfile() {
  if (!currentPlayer) return;

  const el = $("profileContent");
  if (!el) return;

  el.innerHTML = `
    <section class="premium-panel">
      <h2>♛ My Profile</h2>
      <div class="profile-avatar">♛</div>
      <p><b>${esc(currentPlayer.display_name)}</b></p>
      <p>Player ID: <small>${esc(currentUser.id)}</small>
        <button type="button" onclick="copyText('${esc(currentUser.id)}')">Copy</button>
      </p>
      <p>Email: ${esc(currentUser.email || "")}</p>
      <p>Mobile: ${esc(currentPlayer.mobile_number || "Not set")}</p>
      <h3>${money(currentPlayer.coins)}</h3>
      <form id="profileEditForm">
        <label>Player Name</label>
        <input id="editPlayerName" value="${esc(currentPlayer.display_name)}" required>
        <label>Mobile Number</label>
        <input id="editPlayerMobile" value="${esc(currentPlayer.mobile_number || "")}" required>
        <button class="royal-button" type="submit">Save Profile</button>
      </form>
    </section>`;

  $("profileEditForm")?.addEventListener("submit", saveProfile);
}

async function saveProfile(event) {
  event.preventDefault();

  const name = $("editPlayerName")?.value.trim();
  const mobile = $("editPlayerMobile")?.value.trim();

  if (!name || !mobile) return notify("নাম ও মোবাইল নম্বর দিন।", "error");
  if (!validBangladeshMobile(mobile)) return notify("সঠিক বাংলাদেশি মোবাইল নম্বর দিন।", "error");

  const { error } = await supabaseClient.rpc("update_player_profile", {
    p_display_name: name,
    p_mobile_number: mobile
  });

  if (error) return notify(error.message, "error");

  currentPlayer.display_name = name;
  currentPlayer.mobile_number = mobile;
  updateHeader();
  notify("Profile updated successfully", "success");
  await loadProfile();
}

/* ======================= WALLET SETTINGS ======================= */

async function getWalletSettings() {
  const { data, error } = await supabaseClient
    .from("virtual_credit_settings")
    .select("virtual_a_number,virtual_b_number")
    .eq("id", 1)
    .maybeSingle();

  if (!error && data) walletSettings = data;
  return walletSettings;
}

function setWalletPaymentMethod(method) {
  const input = $("depositMethod");
  if (input) input.value = method;

  document.querySelectorAll("#depositForm .wallet-method").forEach(card => {
    card.classList.toggle("selected", card.dataset.method === method);
  });
  updateWalletPaymentNumber(method);
}

function setWithdrawalMethod(method) {
  const input = $("withdrawMethod");
  if (input) input.value = method;

  document.querySelectorAll("#withdrawalForm .withdraw-method").forEach(card => {
    card.classList.toggle("selected", card.dataset.withdrawMethod === method);
  });
}

/* ======================= PLAYER WALLET ======================= */

async function loadWallet() {
  const el = $("walletContent");
  if (!el) return;

  await getWalletSettings();

  el.innerHTML = `
    <section class="premium-panel">
      <h2>♛ My Wallet</h2>
      <h3>${money(currentPlayer?.coins || 0)}</h3>
      <hr>

      <div class="deposit-section wallet-section">
        <h3>Deposit</h3>
        <form id="depositForm" class="wallet-form">
          <label>Payment Method</label>
          <div class="wallet-methods">
            <button type="button" class="wallet-method selected" data-method="virtual_a">
              <span class="bkash-icon">b</span><span class="wallet-method-name">bKash</span><span class="wallet-method-check">✓</span>
            </button>
            <button type="button" class="wallet-method" data-method="virtual_b">
              <span class="nagad-icon">N</span><span class="wallet-method-name">Nagad</span><span class="wallet-method-check">✓</span>
            </button>
          </div>
          <input type="hidden" id="depositMethod" value="virtual_a">
          <label>Payment Number</label>
          <div class="wallet-payment-number">
            <strong id="walletPaymentNumber">Loading...</strong>
            <button type="button" id="copyPaymentNumberBtn">Copy</button>
          </div>
          <label>Amount</label>
<input id="depositAmount" type="number" min="1" step="1" required>
          <label>Transaction Reference (Optional)</label>
          <input id="depositReference" type="text" placeholder="Transaction ID">
          <button class="wallet-submit deposit-submit" type="submit">Submit Deposit Request</button>
        </form>
      </div>

      <hr>

      <div class="withdrawal-section wallet-section">
        <h3>Withdrawal</h3>
        <form id="withdrawalForm" class="wallet-form">
          <label>Withdrawal Method</label>
          <div class="wallet-methods">
            <button type="button" class="wallet-method withdraw-method selected" data-withdraw-method="bkash">
              <span class="bkash-icon">b</span><span class="wallet-method-name">bKash</span><span class="wallet-method-check">✓</span>
            </button>
            <button type="button" class="wallet-method withdraw-method" data-withdraw-method="nagad">
              <span class="nagad-icon">N</span><span class="wallet-method-name">Nagad</span><span class="wallet-method-check">✓</span>
            </button>
          </div>
          <input type="hidden" id="withdrawMethod" value="bkash">
          <label>Your Mobile Number</label>
          <input id="withdrawMobile" type="tel" placeholder="01XXXXXXXXX" required>
          <label>Amount</label>
          <input id="withdrawAmount" type="number" min="1" step="1" required>
          <label>Transaction PIN</label>
          <input id="withdrawPin" type="password" inputmode="numeric" maxlength="6" required>
          <button class="wallet-submit withdrawal-submit" type="submit">Submit Withdrawal Request</button>
        </form>
      </div>

      <hr>
      <h3>Deposit History</h3>
      <div id="depositHistoryList">Loading...</div>
      <h3>Withdrawal History</h3>
      <div id="withdrawalHistoryList">Loading...</div>
    </section>`;

  document.querySelectorAll("#depositForm .wallet-method").forEach(card => {
    card.addEventListener("click", () => setWalletPaymentMethod(card.dataset.method));
  });

  document.querySelectorAll("#withdrawalForm .withdraw-method").forEach(card => {
    card.addEventListener("click", () => setWithdrawalMethod(card.dataset.withdrawMethod));
  });

  $("copyPaymentNumberBtn")?.addEventListener("click", () => {
    copyText($("walletPaymentNumber")?.textContent.trim() || "");
  });

  $("depositForm")?.addEventListener("submit", submitDeposit);
  $("withdrawalForm")?.addEventListener("submit", submitWithdrawal);

  setWalletPaymentMethod("virtual_a");
  setWithdrawalMethod("bkash");

  await Promise.all([
    loadPlayerDepositHistory(),
    loadPlayerWithdrawalHistory()
  ]);
}

function updateWalletPaymentNumber(method) {
  const selectedMethod = method || $("depositMethod")?.value || "virtual_a";
  const number = selectedMethod === "virtual_b"
    ? walletSettings.virtual_b_number
    : walletSettings.virtual_a_number;

  if ($("walletPaymentNumber")) {
    $("walletPaymentNumber").textContent = number || "Number not set";
  }
}

/* ======================= DEPOSIT SUBMIT ======================= */

async function submitDeposit(event) {
  event.preventDefault();

  const amount = Number($("depositAmount")?.value);
  const method = $("depositMethod")?.value;
  const reference = $("depositReference")?.value.trim();

  if (!Number.isInteger(amount) || amount <= 0) {
    return notify("সঠিক Amount দিন।", "error");
  }
  if (!["virtual_a", "virtual_b"].includes(method)) {
    return notify("Payment Method নির্বাচন করুন।", "error");
  }

  const button = $("depositForm")?.querySelector('button[type="submit"]');
  if (button) button.disabled = true;

  try {
    const { error } = await supabaseClient.rpc("submit_deposit_request", {
      p_amount: amount,
      p_payment_method: method,
      p_reference_id: reference || null
    });
    if (error) throw error;

    notify("Deposit request Admin-এর কাছে পাঠানো হয়েছে।", "success");
    $("depositForm").reset();
    setWalletPaymentMethod("virtual_a");
    await loadPlayerDepositHistory();
  } catch (error) {
    notify(error.message, "error");
  } finally {
    if (button) button.disabled = false;
  }
}

/* ======================= WITHDRAWAL SUBMIT ======================= */

async function submitWithdrawal(event) {
  event.preventDefault();

  const mobile = $("withdrawMobile")?.value.trim() || "";
  const cleanMobile = mobile.replace(/[ -]/g, "");
  const amount = Number($("withdrawAmount")?.value);
  const pin = $("withdrawPin")?.value || "";
  const method = $("withdrawMethod")?.value;

  if (!validBangladeshMobile(cleanMobile)) {
    return notify("সঠিক বাংলাদেশি মোবাইল নম্বর দিন।", "error");
  }
  if (!Number.isInteger(amount) || amount <= 0) {
    return notify("সঠিক Amount দিন।", "error");
  }
  if (!/^\d{4}(\d{2})?$/.test(pin)) {
    return notify("৪ অথবা ৬ সংখ্যার PIN দিন।", "error");
  }
  if (!["bkash", "nagad"].includes(method)) {
    return notify("Withdrawal Method নির্বাচন করুন।", "error");
  }

  const button = $("withdrawalForm")?.querySelector('button[type="submit"]');
  if (button) button.disabled = true;

  try {
    const { error } = await supabaseClient.rpc("submit_withdrawal_request", {
      p_mobile_number: cleanMobile,
      p_amount: amount,
      p_pin: pin,
      p_payment_method: method
    });
    if (error) throw error;

    notify("Withdrawal request পাঠানো হয়েছে।", "success");
    $("withdrawalForm").reset();
    $("withdrawMobile").value = "";
    setWithdrawalMethod("bkash");
    await loadPlayerWithdrawalHistory();
  } catch (error) {
    notify(error.message, "error");
  } finally {
    if (button) button.disabled = false;
  }
}

/* ======================= PLAYER DEPOSIT HISTORY ======================= */

async function loadPlayerDepositHistory() {
  const box = $("depositHistoryList");
  if (!box || !currentUser) return;

  const { data, error } = await supabaseClient
    .from("deposit_requests")
    .select("id,amount,payment_method,reference_id,status,created_at")
    .eq("user_id", currentUser.id)
    .order("created_at", { ascending: false })
    .limit(30);

  if (error) {
    box.textContent = error.message;
    return;
  }

  box.innerHTML = data?.length
    ? data.map(row => `
      <div class="wallet-history-item">
        <div>
          <strong>${money(row.amount)}</strong>
          <p>${esc(row.payment_method)}</p>
          <small>${esc(row.reference_id || "No reference")}</small>
        </div>
        <div class="wallet-history-right">
          <span class="wallet-status">${esc(row.status)}</span>
          <small>${dateText(row.created_at)}</small>
        </div>
      </div>`).join("")
    : "<p>No deposit history</p>";
}

/* ======================= PLAYER WITHDRAWAL HISTORY ======================= */

async function loadPlayerWithdrawalHistory() {
  const box = $("withdrawalHistoryList");
  if (!box || !currentUser) return;

  const { data, error } = await supabaseClient
    .from("withdrawal_requests")
    .select("*")
    .eq("user_id", currentUser.id)
    .order("created_at", { ascending: false })
    .limit(30);

  if (error) {
    box.textContent = error.message;
    return;
  }

  box.innerHTML = data?.length
    ? data.map(row => `
      <div class="wallet-history-item">
        <div>
          <strong>${money(row.amount)}</strong>
          <p>${esc(row.payment_method || "")} • ${esc(row.mobile_number || "")}</p>
        </div>
        <div class="wallet-history-right">
          <span class="wallet-status">${esc(row.status)}</span>
          <small>${dateText(row.created_at)}</small>
        </div>
      </div>`).join("")
    : "<p>No withdrawal history</p>";
}

/* ======================= SECURITY CENTER ======================= */

async function loadSecurity() {
  const el = $("securityContent");
  if (!el) return;

  el.innerHTML = `
    <section class="premium-panel">
      <h2>Security Center</h2>
      <h3>Create / Change Transaction PIN</h3>
      <form id="pinForm">
        <label>New PIN (4 or 6 digits)</label>
        <input id="newPin" type="password" inputmode="numeric" maxlength="6" required>
        <label>Confirm PIN</label>
        <input id="confirmPin" type="password" inputmode="numeric" maxlength="6" required>
        <button class="royal-button" type="submit">Save PIN</button>
      </form>
      <hr>
      <h3>Forgot PIN?</h3>
      <form id="pinResetForm">
        <label>Registered Mobile Number</label>
        <input id="pinResetMobile" type="tel" value="${esc(currentPlayer?.mobile_number || "")}" required>
        <button class="royal-button" type="submit">Request PIN Reset</button>
      </form>
    </section>`;

  $("pinForm")?.addEventListener("submit", setPlayerPin);
  $("pinResetForm")?.addEventListener("submit", requestPinReset);
}

async function setPlayerPin(event) {
  event.preventDefault();

const pin = $("newPin")?.value || "";
  const confirmPin = $("confirmPin")?.value || "";

  if (!/^\d{4}(\d{2})?$/.test(pin)) {
    return notify("PIN অবশ্যই ৪ অথবা ৬ সংখ্যার হতে হবে।", "error");
  }
  if (pin !== confirmPin) return notify("PIN মিলছে না।", "error");

  const { error } = await supabaseClient.rpc("set_transaction_pin", {
    p_new_pin: pin
  });
  if (error) return notify(error.message, "error");

  notify("Transaction PIN saved", "success");
  $("pinForm").reset();
}

async function requestPinReset(event) {
  event.preventDefault();

  const mobile = $("pinResetMobile")?.value.trim();
  if (!validBangladeshMobile(mobile)) {
    return notify("সঠিক বাংলাদেশি মোবাইল নম্বর দিন।", "error");
  }

  const { error } = await supabaseClient.rpc("submit_pin_reset_request", {
    p_mobile_number: mobile
  });
  if (error) return notify(error.message, "error");

  notify("PIN reset request Admin-এর কাছে পাঠানো হয়েছে।", "success");
  $("pinResetForm").reset();
}

/* ======================= VIP & BONUS ======================= */

async function loadBonus() {
  const el = $("bonusContent");
  if (!el || !currentUser) return;

  const { data, error } = await supabaseClient
    .from("app_download_bonus")
    .select("*")
    .eq("user_id", currentUser.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    el.textContent = error.message;
    return;
  }

  const status = data?.status || "";

  el.innerHTML = `
    <section class="premium-panel">
      <h2>VIP & Bonus</h2>

      <div class="bonus-card">
        <h3>App Download Bonus</h3>
        <h2>৳ ১৯৯</h2>
        <p>
          App Download-এর Screenshot জমা দিন।
          Admin যাচাই করে অনুমোদন করলে ১৯৯ Coins যোগ হবে।
        </p>

        ${
          data
            ? `
              <p>
                Application Status:
                <b>${esc(status)}</b>
              </p>
              ${
                status === "rejected"
                  ? `
                    <p>আপনার আবেদনটি অনুমোদিত হয়নি। Admin-এর সাথে Support-এ যোগাযোগ করুন।</p>
                  `
                  : ""
              }
            `
            : `
              <form id="downloadBonusForm">
                <label>Screenshot Image</label>

                <input
                  id="bonusScreenshot"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  required
                >

                <button
                  class="royal-button"
                  type="submit"
                >
                  Submit Screenshot
                </button>
              </form>
            `
        }
      </div>
    </section>
  `;

  $("downloadBonusForm")?.addEventListener(
    "submit",
    submitDownloadBonus
  );
}


async function submitDownloadBonus(event) {
  event.preventDefault();

  if (!currentUser) {
    return notify("Please login first", "error");
  }

  const file = $("bonusScreenshot")?.files?.[0];

  if (!file) {
    return notify("Screenshot নির্বাচন করুন।", "error");
  }

  const allowedTypes = [
    "image/jpeg",
    "image/png",
    "image/webp"
  ];

  if (!allowedTypes.includes(file.type)) {
    return notify("শুধু JPG, PNG অথবা WEBP ছবি দেওয়া যাবে।", "error");
  }

  if (file.size > 5 * 1024 * 1024) {
    return notify("ছবির সাইজ ৫ MB-এর কম হতে হবে।", "error");
  }

  const button = $("downloadBonusForm")?.querySelector(
    'button[type="submit"]'
  );

  if (button) {
    button.disabled = true;
    button.textContent = "Uploading...";
  }

  try {
    const ext = file.type === "image/jpeg"
      ? "jpg"
      : file.type === "image/png"
        ? "png"
        : "webp";

    const path = `${currentUser.id}/${Date.now()}.${ext}`;

    const { data: upload, error: uploadError } =
      await supabaseClient.storage
        .from("app-download-screenshots")
        .upload(path, file, {
          upsert: false,
          contentType: file.type
        });

    if (uploadError) {
      throw new Error(
        "Screenshot upload failed: " + uploadError.message
      );
    }

    const { error } = await supabaseClient.rpc(
      "submit_app_download_bonus",
      {
        p_proof_image_url: upload.path
      }
    );

    if (error) {
      throw new Error(error.message);
    }

    notify(
      "Screenshot submitted for Admin review",
      "success"
    );

    await loadBonus();

  } catch (error) {
    notify(error.message || "Bonus submission failed", "error");

    if (button) {
      button.disabled = false;
      button.textContent = "Submit Screenshot";
    }
  }
}

/* ======================= TRANSACTION HISTORY ======================= */

async function loadHistory() {
  const el = $("historyContent");
  if (!el || !currentUser) return;

  const { data, error } = await supabaseClient
    .from("coin_transactions")
    .select("*")
    .eq("user_id", currentUser.id)
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    el.textContent = error.message;
    return;
  }

  el.innerHTML = `
    <section class="premium-panel">
      <h2>Transaction History</h2>
      ${data?.length ? data.map(row => `
        <div class="wallet-history-item">
          <div>
            <b>${esc(row.transaction_type || row.type || "Transaction")}</b>
            <small>${esc(row.description || "")}</small>
            <small>${dateText(row.created_at)}</small>
          </div>
          <strong>${money(row.amount)}</strong>
        </div>`).join("") : "<p>No transactions yet</p>"}
    </section>`;
}

/* ======================= SUPPORT ======================= */

async function loadSupport() {
  const el = $("supportContent");
  if (!el || !currentUser) return;

  const { data, error } = await supabaseClient
    .from("support_messages")
    .select("*")
    .eq("user_id", currentUser.id)
    .order("created_at", { ascending: false })
    .limit(50);

  el.innerHTML = `
    <section class="premium-panel">
      <h2>Support / Contact Admin</h2>
      <form id="supportForm">
        <label>Message</label>
        <textarea id="supportMessage" rows="4" required></textarea>
        <button class="royal-button" type="submit">Send Message</button>
      </form>
      <hr>
      <h3>Messages</h3>
      ${error ? `<p>${esc(error.message)}</p>` :
        data?.length ? data.map(row => `
          <div class="wallet-history-item">
            <div>
              <p>${esc(row.message || row.player_message || "")}</p>
              ${row.admin_reply ? `<p><b>Admin:</b> ${esc(row.admin_reply)}</p>` : ""}
              <small>${esc(row.status || "sent")} • ${dateText(row.created_at)}</small>
            </div>
          </div>`).join("") : "<p>No messages</p>"}
    </section>`;

  $("supportForm")?.addEventListener("submit", submitSupportMessage);
}

async function submitSupportMessage(event) {
  event.preventDefault();

  const message = $("supportMessage")?.value.trim();
  if (!message) return;

  const { error } = await supabaseClient.rpc("submit_support_message", {
    p_message: message
  });
  if (error) return notify(error.message, "error");

  notify("Message sent to Admin", "success");
  await loadSupport();
}

/* ======================= ABOUT ======================= */

async function loadAbout() {
  const el = $("aboutContent");
  if (el) {
    el.innerHTML = `
      <section class="premium-panel">
        <h2>♛ BIKASH12 BAJI</h2>
        <p>Royal Player Experience</p>
        <p>Version 1.0</p>
      </section>`;
  }
}
/* ======================= AVIATOR ADMIN CONTROL ======================= */

async function loadAviatorAdminSettings() {
  const el = $("adminAviatorSettings");
  if (!el) return;

  el.innerHTML = "Loading Aviator settings...";

  const { data, error } = await supabase
    .from("game_settings")
    .select("*")
    .eq("game_key", "aviator")
    .maybeSingle();

  if (error) {
    el.textContent = "Settings load failed: " + error.message;
    return;
  }

  if (!data) {
    el.textContent = "Aviator settings not found.";
    return;
  }

  el.innerHTML = `
    <section class="premium-panel">
      <h3>✈️ ROYAL AVIATOR CONTROL</h3>

      <p>Game Status:
        <strong>${data.is_enabled ? "ON" : "OFF"}</strong>
      </p>

      <label>Published RTP (%)</label>
      <input id="aviatorAdminRtp" type="number"
        min="1" max="100" step="0.01"
        value="${Number(data.published_rtp)}">

      <label>Minimum Bet</label>
      <input id="aviatorAdminMinBet" type="number"
        min="1" value="${Number(data.min_bet)}">

      <label>Maximum Bet</label>
      <input id="aviatorAdminMaxBet" type="number"
        min="1" value="${Number(data.max_bet)}">

      <button id="aviatorAdminSave"
        class="royal-button" type="button">
        SAVE SETTINGS
      </button>

      <button id="aviatorAdminToggle"
        class="royal-button" type="button">
        ${data.is_enabled ? "TURN GAME OFF" : "TURN GAME ON"}
      </button>

      <p id="aviatorAdminMessage"></p>
    </section>
  `;

  $("aviatorAdminSave")?.addEventListener("click", async () => {
    const rtp = Number($("aviatorAdminRtp")?.value);
    const minBet = Number($("aviatorAdminMinBet")?.value);
    const maxBet = Number($("aviatorAdminMaxBet")?.value);
    const message = $("aviatorAdminMessage");

    if (
      !Number.isFinite(rtp) || rtp <= 0 || rtp > 100 ||
      !Number.isSafeInteger(minBet) || minBet < 1 ||
      !Number.isSafeInteger(maxBet) || maxBet < minBet
    ) {
      if (message) message.textContent = "Invalid settings.";
      return;
    }

    const { error } = await supabase
      .from("game_settings")
      .update({
        published_rtp: rtp,
        min_bet: minBet,
        max_bet: maxBet,
        updated_by: currentUser.id,
        updated_at: new Date().toISOString()
      })
      .eq("game_key", "aviator");

    if (message) {
      message.textContent = error
        ? "Save failed: " + error.message
        : "Settings saved successfully.";
    }
  });

  $("aviatorAdminToggle")?.addEventListener("click", async () => {
    const message = $("aviatorAdminMessage");

    const { error } = await supabase
      .from("game_settings")
      .update({
        is_enabled: !data.is_enabled,
        updated_by: currentUser.id,
        updated_at: new Date().toISOString()
      })
      .eq("game_key", "aviator");

    if (error) {
      if (message) message.textContent = "Update failed: " + error.message;
      return;
    }

    await loadAviatorAdminSettings();
  });
}
/* ======================= ADMIN PANEL ======================= */

async function loadAdminPanel() {
  const el = $("adminContent");
  if (!el) return;

  if (!isAdmin || currentUser?.id !== ADMIN_UID) {
    el.textContent = "Access denied";
    return;
  }

  await getWalletSettings();

  el.innerHTML = `
    <section class="premium-panel">
      <h2>♛ Admin Panel</h2>

      <h3>Payment Number Settings</h3>

      <label>bKash Number</label>
      <input id="adminBkashNumber" type="tel"
        value="${esc(walletSettings.virtual_a_number || "")}"
        placeholder="01XXXXXXXXX">

      <button class="royal-button" type="button"
        onclick="saveAdminPaymentNumber('virtual_a')">
        Set / Change bKash
      </button>

      <button class="danger-btn" type="button"
        onclick="deleteAdminPaymentNumber('virtual_a')">
        Delete bKash
      </button>

      <hr>

      <label>Nagad Number</label>
      <input id="adminNagadNumber" type="tel"
        value="${esc(walletSettings.virtual_b_number || "")}"
        placeholder="01XXXXXXXXX">

      <button class="royal-button" type="button"
        onclick="saveAdminPaymentNumber('virtual_b')">
        Set / Change Nagad
      </button>

      <button class="danger-btn" type="button"
        onclick="deleteAdminPaymentNumber('virtual_b')">
        Delete Nagad
      </button>

      <hr>

      <h3>Pending Deposit Requests</h3>
      <div id="adminPendingDeposits">Loading...</div>

      <hr>

      <h3>Player Search</h3>
      <form id="adminPlayerSearchForm">
        <input id="adminPlayerSearch"
          placeholder="Player email / name / ID">
        <button class="royal-button" type="submit">Search</button>
      </form>
      <div id="adminPlayerSearchResults"></div>

      <hr>

      <h3>Pending Withdrawal Requests</h3>
      <div id="adminPendingWithdrawals">Loading...</div>

      <hr>

      <h3>Pending PIN Reset Requests</h3>
      <div id="adminPendingPinResets">Loading...</div>

      <hr>

      <h3>App Download Bonus Requests</h3>
      <div id="adminPendingBonuses">Loading...</div>

      <hr>

      <h3>Support Inbox</h3>
      <div id="adminSupportInbox">Loading...</div>
    </section>`;

  $("adminPlayerSearchForm")?.addEventListener(
    "submit",
    searchAdminPlayers
  );

  await Promise.all([
    loadAdminPendingDeposits(),
    loadAdminPendingWithdrawals(),
    loadAdminPendingPinResets(),
    loadAdminPendingBonuses(),
    loadAdminSupportInbox()
  ]);
}

/* ======================= ADMIN APP DOWNLOAD BONUS ======================= */

async function loadAdminPendingBonuses() {
  const el = $("adminPendingBonuses");
  if (!el) return;

  el.textContent = "Loading...";

  try {
    const { data, error } = await supabaseClient
      .from("app_download_bonus")
      .select("id, user_id, status, bonus_coins, created_at, proof_image_url")
      .eq("status", "pending")
      .order("created_at", { ascending: false });

    if (error) throw error;

    if (!data || data.length === 0) {
      el.textContent = "No pending bonus requests.";
      return;
    }

    el.innerHTML = data.map(row => {
      const imageResult = supabaseClient.storage
        .from("app-download-screenshots")
        .getPublicUrl(row.proof_image_url);

      const imageUrl = imageResult?.data?.publicUrl || "";

      return `
        <div class="premium-panel" style="margin:12px 0;padding:12px">
          <p><b>Application ID:</b> ${esc(row.id)}</p>
          <p><b>Player ID:</b> ${esc(row.user_id)}</p>
          <p><b>Submitted:</b> ${esc(row.created_at || "")}</p>

          ${
            imageUrl
              ? `<a href="${esc(imageUrl)}" target="_blank" rel="noopener">
                   <img src="${esc(imageUrl)}"
                     alt="Bonus screenshot"
                     style="width:100%;max-width:280px;border-radius:10px">
                 </a>`
              : "<p>Screenshot unavailable</p>"
          }

          <p><b>Bonus:</b> ৳199</p>

          <button class="royal-button"
            type="button"
            onclick="reviewAppDownloadBonus(${Number(row.id)}, 'approve')">
            Approve ৳199
          </button>

          <button class="danger-btn"
            type="button"
            onclick="reviewAppDownloadBonus(${Number(row.id)}, 'reject')">
            Reject
          </button>
        </div>
      `;
    }).join("");

  } catch (error) {
    console.error("Bonus requests error:", error);
    el.textContent = error.message || "Could not load bonus requests.";
  }
}

/* ======================= REVIEW APP DOWNLOAD BONUS ======================= */

async function reviewAppDownloadBonus(applicationId, action) {
  if (!isAdmin || currentUser?.id !== ADMIN_UID) {
    return notify("Access denied", "error");
  }

  if (!["approve", "reject"].includes(action)) return;

  const message = action === "approve"
    ? "Approve this application and add ৳199 coins?"
    : "Reject this application?";

  if (!confirm(message)) return;

  try {
    const rpcName = action === "approve"
      ? "approve_app_download_bonus"
      : "reject_app_download_bonus";

    const { data, error } = await supabaseClient.rpc(
      rpcName,
      { p_application_id: Number(applicationId) }
    );

    if (error) throw error;

    notify(data || "Application reviewed successfully", "success");

    await loadAdminPendingBonuses();

  } catch (error) {
    console.error("Bonus review error:", error);
    notify(error.message || "Could not review application", "error");
  }
}

/* ======================= ADMIN PAYMENT NUMBERS ======================= */

async function saveAdminPaymentNumber(method) {
  if (!isAdmin || currentUser?.id !== ADMIN_UID) return notify("Access denied", "error");

  const isA = method === "virtual_a";
  const input = $(isA ? "adminBkashNumber" : "adminNagadNumber");
  const value = input?.value.trim() || "";
  const other = isA ? walletSettings.virtual_b_number : walletSettings.virtual_a_number;

  if (value && !validBangladeshMobile(value)) {
    return notify("সঠিক বাংলাদেশি মোবাইল নম্বর দিন।", "error");
  }

  const { error } = await supabaseClient.rpc("admin_update_virtual_credit_numbers", {
    p_virtual_a_number: isA ? value : other,
    p_virtual_b_number: isA ? other : value
  });
  if (error) return notify(error.message, "error");

  walletSettings[isA ? "virtual_a_number" : "virtual_b_number"] = value;
  notify((isA ? "bKash" : "Nagad") + " number updated", "success");
}

async function deleteAdminPaymentNumber(method) {
  if (!isAdmin || currentUser?.id !== ADMIN_UID) return notify("Access denied", "error");

  const isA = method === "virtual_a";
  const other = isA ? walletSettings.virtual_b_number : walletSettings.virtual_a_number;

  const { error } = await supabaseClient.rpc("admin_update_virtual_credit_numbers", {
    p_virtual_a_number: isA ? "" : other,
    p_virtual_b_number: isA ? other : ""
  });
  if (error) return notify(error.message, "error");

  walletSettings[isA ? "virtual_a_number" : "virtual_b_number"] = "";
  const input = $(isA ? "adminBkashNumber" : "adminNagadNumber");
  if (input) input.value = "";
  notify((isA ? "bKash" : "Nagad") + " number deleted", "success");
}

/* ======================= ADMIN DEPOSIT MANAGEMENT ======================= */

async function loadAdminPendingDeposits() {
  const box = $("adminPendingDeposits");
  if (!box || !isAdmin) return;

  const { data, error } = await supabaseClient
    .from("deposit_requests")
    .select("id,user_id,amount,payment_method,reference_id,status,created_at")
    .eq("status", "pending")
    .order("created_at", { ascending: false });

  if (error) {
    box.innerHTML = `<p>${esc(error.message)}</p>`;
    return;
  }
  if (!data?.length) {
    box.innerHTML = "<p>No pending deposit requests.</p>";
    return;
  }

  box.innerHTML = data.map(row => `
    <div class="admin-request-card" style="border:1px solid #555;border-radius:12px;padding:12px;margin:10px 0">
      <p><b>Request #${Number(row.id)}</b></p>
      <p>Player ID: <small>${esc(row.user_id)}</small></p>
      <p>Amount: <b>${money(row.amount)}</b></p>
      <p>Method: ${esc(row.payment_method)}</p>
      <p>Reference: ${esc(row.reference_id || "Not provided")}</p>
      <p>Status: <b>${esc(row.status)}</b></p>
      <small>${dateText(row.created_at)}</small><br>
      <button type="button" onclick="reviewDepositRequest(${Number(row.id)},'approve',this)">Approve</button>
      <button type="button" class="danger-btn" onclick="reviewDepositRequest(${Number(row.id)},'reject',this)">Reject</button>
    </div>`).join("");
}

async function reviewDepositRequest(requestId, action, button) {
  if (!isAdmin || currentUser?.id !== ADMIN_UID) return notify("Access denied", "error");

  const actionText = action === "approve" ? "Approve" : "Reject";
  if (!confirm(`${actionText} this deposit request?`)) return;

const card = button?.closest(".admin-request-card");
  if (card) card.querySelectorAll("button").forEach(b => b.disabled = true);

  const rpc = action === "approve" ? "approve_deposit_request" : "reject_deposit_request";
  const { error } = await supabaseClient.rpc(rpc, { p_request_id: Number(requestId) });

  if (error) {
    if (card) card.querySelectorAll("button").forEach(b => b.disabled = false);
    return notify(error.message, "error");
  }

  notify(action === "approve" ? "Deposit approved. Coins added." : "Deposit request rejected.", "success");
  await loadAdminPendingDeposits();
}

/* ======================= ADMIN WITHDRAWAL MANAGEMENT ======================= */

async function loadAdminPendingWithdrawals() {
  const box = $("adminPendingWithdrawals");
  if (!box || !isAdmin) return;

  const { data, error } = await supabaseClient
    .from("withdrawal_requests")
    .select("*")
    .eq("status", "pending")
    .order("created_at", { ascending: false });

  if (error) {
    box.textContent = error.message;
    return;
  }

  box.innerHTML = data?.length ? data.map(row => `
    <div class="admin-request-card" style="border:1px solid #555;padding:10px;margin:8px 0;border-radius:10px">
      <p><b>${money(row.amount)}</b> • ${esc(row.mobile_number || "")}</p>
      <p>Method: ${esc(row.payment_method || "Old request")}</p>
      <p>Player: ${esc(row.user_id)}</p>
      <small>${dateText(row.created_at)}</small>
      <p>
        <button type="button" onclick="reviewAdminRequest('withdrawal_requests',${Number(row.id)},'approve')">Mark Paid</button>
        <button type="button" class="danger-btn" onclick="reviewAdminRequest('withdrawal_requests',${Number(row.id)},'reject')">Reject</button>
      </p>
    </div>`).join("") : "<p>No pending withdrawal requests.</p>";
}

/* ======================= ADMIN PIN RESET MANAGEMENT ======================= */

async function loadAdminPendingPinResets() {
  const box = $("adminPendingPinResets");
  if (!box || !isAdmin) return;

  const { data, error } = await supabaseClient
    .from("pin_reset_requests")
    .select("*")
    .eq("status", "pending")
    .order("created_at", { ascending: false });

  if (error) {
    box.textContent = error.message;
    return;
  }

  box.innerHTML = data?.length ? data.map(row => `
    <div class="admin-request-card" style="border:1px solid #555;padding:10px;margin:8px 0;border-radius:10px">
      <p>Player: ${esc(row.user_id)}</p>
      <p>Mobile: ${esc(row.mobile_number || "")}</p>
      <small>${dateText(row.created_at)}</small>
      <p>
        <button type="button" onclick="reviewAdminRequest('pin_reset_requests',${Number(row.id)},'approve')">Approve Reset</button>
        <button type="button" class="danger-btn" onclick="reviewAdminRequest('pin_reset_requests',${Number(row.id)},'reject')">Reject</button>
      </p>
    </div>`).join("") : "<p>No pending PIN reset requests.</p>";
}

/* ======================= ADMIN REQUEST REVIEW ======================= */

async function reviewAdminRequest(table, id, action) {
  if (!isAdmin || currentUser?.id !== ADMIN_UID) return notify("Access denied", "error");

  const map = {
    withdrawal_requests: action === "approve" ? "approve_withdrawal_request" : "reject_withdrawal_request",
    pin_reset_requests: action === "approve" ? "approve_pin_reset_request" : "reject_pin_reset_request"
  };

  const rpc = map[table];
  if (!rpc || !confirm("Continue?")) return;

  const { error } = await supabaseClient.rpc(rpc, { p_request_id: Number(id) });
  if (error) return notify(error.message, "error");

  notify("Request updated", "success");

  if (table === "withdrawal_requests") await loadAdminPendingWithdrawals();
  if (table === "pin_reset_requests") await loadAdminPendingPinResets();
}

/* ======================= ADMIN SUPPORT INBOX ======================= */

async function loadAdminSupportInbox() {
  const box = $("adminSupportInbox");
  if (!box || !isAdmin) return;

  const { data, error } = await supabaseClient
    .from("support_messages")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    box.textContent = error.message;
    return;
  }

  box.innerHTML = data?.length ? data.map(row => `
    <div class="admin-request-card" style="border:1px solid #555;padding:10px;margin:8px 0;border-radius:10px">
      <p>Player: ${esc(row.user_id)}</p>
      <p>${esc(row.message || row.player_message || "")}</p>
      <p>Reply: ${esc(row.admin_reply || "No reply")}</p>
      <textarea id="reply-${Number(row.id)}" placeholder="Write Admin reply"></textarea>
      <button type="button" onclick="replyAdminSupport(${Number(row.id)})">Send Reply</button>
    </div>`).join("") : "<p>No support messages.</p>";
}

async function replyAdminSupport(id) {
  if (!isAdmin || currentUser?.id !== ADMIN_UID) return notify("Access denied", "error");

  const message = $(`reply-${id}`)?.value.trim();
  if (!message) return notify("Reply লিখুন।", "error");

  const { error } = await supabaseClient.rpc("admin_reply_support_message", {
    p_message_id: Number(id),
    p_reply: message
  });
  if (error) return notify(error.message, "error");

  notify("Reply sent", "success");
  await loadAdminSupportInbox();
}

/* ======================= ADMIN PLAYER SEARCH ======================= */

async function searchAdminPlayers(event) {
  event?.preventDefault();

  if (!isAdmin || currentUser?.id !== ADMIN_UID) {
    return notify("Access denied", "error");
  }

  const term = $("adminPlayerSearch")?.value.trim();
  const box = $("adminPlayerSearchResults");

  if (!term || !box) return;

  box.textContent = "Searching...";

  let query = supabaseClient
    .from("players")
    .select("user_id,display_name,coins,mobile_number,is_active,created_at")
    .limit(30);

  if (/^[0-9a-f-]{30,}$/i.test(term)) {
    query = query.eq("user_id", term);
  } else {
    const safeTerm = term.replace(/[,%()]/g, " ");
    query = query.or(
      `display_name.ilike.%${safeTerm}%,mobile_number.ilike.%${safeTerm}%`
    );
  }

  const { data, error } = await query;

  if (error) {
    box.textContent = error.message;
    return;
  }

  if (!data?.length) {
    box.innerHTML = "<p>No player found</p>";
    return;
  }

  box.innerHTML = data.map(p => {
    const active = p.is_active !== false;

    return `
      <div class="wallet-history-item">
        <div>
          <b>${esc(p.display_name || "Player")}</b>
          <p>${esc(p.user_id)}</p>
          <small>
            ${esc(p.mobile_number || "")} •
            ${active ? "Active" : "Blocked"}
          </small>
        </div>

        <div>
          <strong>${money(p.coins)}</strong>
          <br>

          <button
            class="${active ? "danger-btn" : "royal-button"}"
            type="button"
            onclick="toggleAdminPlayerStatus('${esc(p.user_id)}', ${active})">
            ${active ? "Block Player" : "Unblock Player"}
          </button>
        </div>
      </div>
    `;
  }).join("");
}

/* ======================= ADMIN PLAYER BLOCK / UNBLOCK ======================= */

async function toggleAdminPlayerStatus(playerId, currentlyActive) {
  if (!isAdmin || currentUser?.id !== ADMIN_UID) {
    return notify("Access denied", "error");
  }

  const action = currentlyActive ? "Block" : "Unblock";

  if (!confirm(`${action} this player?`)) return;

  try {
    const { error } = await supabaseClient
      .from("players")
      .update({ is_active: !currentlyActive })
      .eq("user_id", playerId);

    if (error) throw error;

    notify(
      currentlyActive
        ? "Player blocked successfully"
        : "Player unblocked successfully",
      "success"
    );

    await searchAdminPlayers();

  } catch (error) {
    console.error("Player status update error:", error);
    notify(error.message || "Could not update player status", "error");
  }
     }
/* ======================= COPY TEXT ======================= */

async function copyText(value) {
  value = String(value || "").trim();
  if (!value || value === "Number not set") return notify("Copy করার মতো তথ্য নেই।", "error");

  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(value);
    } else {
      const input = document.createElement("textarea");
      input.value = value;
      input.style.position = "fixed";
      input.style.opacity = "0";
      document.body.appendChild(input);
      input.select();
      const copied = document.execCommand("copy");
      input.remove();
      if (!copied) throw new Error("Copy failed");
    }
    notify("Copied successfully", "success");
  } catch (error) {
    notify("Copy করা যায়নি।", "error");
  }
}

/* ======================= EVENT BINDINGS ======================= */

function bindAppEvents() {
  const loginForm = $("loginForm");
  const registerForm = $("registerForm");
  const resetForm = $("resetForm");

  loginForm?.addEventListener("submit", loginPlayer);
  registerForm?.addEventListener("submit", registerPlayer);
  resetForm?.addEventListener("submit", sendPasswordReset);

  $("loginTab")?.addEventListener("click", () => showAuthTab("login"));
  $("registerTab")?.addEventListener("click", () => showAuthTab("register"));
  $("forgotPasswordBtn")?.addEventListener("click", () => showAuthTab("reset"));
  $("backToLogin")?.addEventListener("click", () => showAuthTab("login"));
  $("logoutBtn")?.addEventListener("click", logoutPlayer);

  $("menuBtn")?.addEventListener("click", () => {
    const menu = $("sideMenu");
    if (menu) {
      menu.hidden = !menu.hidden;
      menu.classList.toggle("open", !menu.hidden);
    }
  });

  $("adminMenuBtn")?.addEventListener("click", () => showPage("admin"));

  document.querySelectorAll("[data-page]").forEach(link => {
    link.addEventListener("click", event => {
      event.preventDefault();
      showPage(link.dataset.page);
    });
  });
}

/* ======================= INITIALIZE APP ======================= */

async function initializeApp() {
  bindAppEvents();
  showAuth();
  showAuthTab("login");

  try {
    const { data: { session }, error } = await supabaseClient.auth.getSession();
    if (error) throw error;

    if (session?.user) {
      currentUser = session.user;
      await loadApplication();
    } else {
      showAuth();
      showAuthTab("login");
    }

    if (!authListenerRegistered) {
      authListenerRegistered = true;
      supabaseClient.auth.onAuthStateChange((_event, sessionNow) => {
        // Defer application loading to avoid running Supabase queries inside auth callback.
        if (sessionNow?.user) {
          if (!currentUser || currentUser.id !== sessionNow.user.id) {
            currentUser = sessionNow.user;
            setTimeout(() => loadApplication(), 0);
          }
        } else {
          currentUser = null;
          currentPlayer = null;
          isAdmin = false;
          isBlocked = false;
          showAuth();
          showAuthTab("login");
        }
      });
    }
  } catch (error) {
    console.error("BIKASH12 initialization error:", error);
    notify("App চালু করতে সমস্যা হয়েছে: " + error.message, "error");
    showAuth();
  }
}

/* ======================= GLOBAL FUNCTIONS ======================= */

window.showPage = showPage;
window.copyText = copyText;
window.saveAdminPaymentNumber = saveAdminPaymentNumber;
window.deleteAdminPaymentNumber = deleteAdminPaymentNumber;
window.reviewDepositRequest = reviewDepositRequest;
window.reviewAdminRequest = reviewAdminRequest;
window.replyAdminSupport = replyAdminSupport;

/* ======================= START APP ======================= */

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initializeApp);
} else {
  initializeApp();
     }
