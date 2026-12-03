/* =========================================================
   BIKASH12 BAJI
   ROYAL NEON PREMIUM EDITION
   COMPLETE NEW APP.JS
   PART 1 OF 5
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

/* Aviator UI state — Practice Coins only */

let aviatorSettings = null;

let aviatorBetState = {
  1: {
    amount: 10,
    status: "ready",
    multiplier: 1,
    cashout: null
  },
  2: {
    amount: 10,
    status: "ready",
    multiplier: 1,
    cashout: null
  }
};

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
    setMessage("authMessage", "সব তথ্য পূরণ করুন।", true);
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
    setMessage("authMessage", "আপনার Gmail দিন।", true);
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
   COMPLETE APP.JS
   PART 2 OF 5
   PLAYER PROFILE + APP LOADING + PAGE NAVIGATION
========================================================= */

/* =========================================================
   9. LOAD PLAYER PROFILE
========================================================= */

async function loadPlayerProfile() {
  if (!currentUser) {
    throw new Error("Login session পাওয়া যায়নি।");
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

  currentPlayer = data;

  return currentPlayer;
}

/* =========================================================
   10. CHECK ADMIN STATUS
========================================================= */

async function checkAdminStatus() {
  isAdmin = Boolean(
    currentUser &&
    currentUser.id === ADMIN_UID
  );

  const adminMenu = $("adminMenu");
  const adminButton = $("adminButton");

  if (adminMenu) {
    adminMenu.hidden = !isAdmin;
  }

  if (adminButton) {
    adminButton.hidden = !isAdmin;
  }

  return isAdmin;
}

/* =========================================================
   11. CHECK PLAYER BLOCK STATUS
========================================================= */

async function checkBlockedStatus() {
  if (!currentUser) {
    isBlocked = false;
    return false;
  }

  if (isAdmin) {
    isBlocked = false;
    return false;
  }

  const { data, error } = await supabaseClient
    .from("players")
    .select("is_active")
    .eq("user_id", currentUser.id)
    .maybeSingle();

  if (error) {
    console.error("Blocked status error:", error);
    throw error;
  }

  isBlocked = data?.is_active === false;

  return isBlocked;
}

/* =========================================================
   12. UPDATE HEADER
========================================================= */

function updateHeader() {
  const name =
    currentPlayer?.full_name ||
    currentPlayer?.display_name ||
    currentUser?.email?.split("@")[0] ||
    "Player";

  const balance = Number(
    currentPlayer?.coins ??
    currentPlayer?.balance ??
    0
  );

  const nameElements = [
    $("headerPlayerName"),
    $("homePlayerName"),
    $("profileName"),
    $("welcomeName")
  ];

  nameElements.forEach((element) => {
    if (element) element.textContent = name;
  });

  const balanceElements = [
    $("headerBalance"),
    $("homeBalance"),
    $("profileBalance"),
    $("walletBalance")
  ];

  balanceElements.forEach((element) => {
    if (element) {
      element.textContent = money(balance);
    }
  });

  const emailElements = [
    $("profileEmail"),
    $("playerEmail")
  ];

  emailElements.forEach((element) => {
    if (element) {
      element.textContent = currentUser?.email || "";
    }
  });

  const mobile = currentPlayer?.mobile_number || "";

  const mobileElements = [
    $("profileMobile"),
    $("playerMobile")
  ];

  mobileElements.forEach((element) => {
    if (element) element.textContent = mobile;
  });

  const idElement = $("profilePlayerId");

  if (idElement) {
    idElement.textContent = currentUser?.id || "";
  }
}

/* =========================================================
   13. LOAD APPLICATION
========================================================= */

async function loadApplication() {
  if (!currentUser) {
    showAuth();
    return;
  }

  if (applicationLoading) return;

  applicationLoading = true;

  try {
    await loadPlayerProfile();

    if (!currentPlayer) {
      throw new Error(
        "Player profile পাওয়া যায়নি। Admin-এর সঙ্গে যোগাযোগ করুন।"
      );
    }

    await checkAdminStatus();
    await checkBlockedStatus();

    updateHeader();

    showApplication();

    if (isBlocked) {
      notify(
        "আপনার Account Block করা হয়েছে। Support-এর সঙ্গে যোগাযোগ করুন।",
        true
      );

      showPage("support");
      await loadSupport();
      return;
    }

    await loadHome();

    if (isAdmin) {
      const adminMenu = $("adminMenu");
      if (adminMenu) adminMenu.hidden = false;
    }

    currentPage = "home";

    showPage("home");

    appInitialized = true;

  } catch (error) {
    console.error("Application loading error:", error);

    showAuth();

    setMessage(
      "authMessage",
      "App Load হয়নি: " + getErrorMessage(error),
      true
    );

  } finally {
    applicationLoading = false;
  }
}

/* =========================================================
   14. LOGOUT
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

    appInitialized = false;
    applicationLoading = false;

    currentPage = "home";

    showAuth();

    notify("Logout সফল হয়েছে।");

  } catch (error) {
    console.error("Logout error:", error);
    notify(getErrorMessage(error), true);
  }
}

/* =========================================================
   15. PAGE ELEMENT HELPER
========================================================= */

function pageElement(page) {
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

  return $(pageMap[page] || page);
}

/* =========================================================
   16. PAGE NAVIGATION
========================================================= */

function showPage(page) {
  if (!currentUser) {
    showAuth();
    return;
  }

  if (isBlocked && !isAdmin && page !== "support") {
    page = "support";
  }

  if (page === "admin" && !isAdmin) {
    notify("শুধু Admin এই পেজ ব্যবহার করতে পারবেন।", true);
    return;
  }

  const pages = [
    "home",
    "profile",
    "wallet",
    "security",
    "bonus",
    "history",
    "support",
    "about",
    "admin",
    "aviator"
  ];

  pages.forEach((pageName) => {
    const element = pageElement(pageName);

    if (element) {
      element.hidden = pageName !== page;
    }
  });

  currentPage = page;

  document.querySelectorAll("[data-page]").forEach((button) => {
    const target = button.dataset.page;

    button.classList.toggle(
      "active",
      target === page
    );
  });

  const menu = $("sideMenu");

  if (menu) {
    menu.classList.remove("open");
  }

  const overlay = $("menuOverlay");

  if (overlay) {
    overlay.hidden = true;
  }

  if (page === "home") {
    loadHome();
  }

  if (page === "profile") {
    loadProfile();
  }

  if (page === "wallet") {
    loadWallet();
  }

  if (page === "security") {
    loadSecurity();
  }

  if (page === "bonus") {
    loadBonus();
  }

  if (page === "history") {
    loadTransactionHistory();
  }

  if (page === "support") {
    loadSupport();
  }

  if (page === "about") {
    loadAbout();
  }

  if (page === "admin") {
    loadAdminPanel();
  }

  if (page === "aviator") {
    loadAviatorPage();
  }
}

/* =========================================================
   17. HOME PAGE
========================================================= */

async function loadHome() {
  if (!currentUser || !currentPlayer) return;

  updateHeader();

  const name =
    currentPlayer.full_name ||
    currentPlayer.display_name ||
    "Player";

  const welcome = $("homeWelcome");

  if (welcome) {
    welcome.textContent = "স্বাগতম, " + name;
  }

  const balance = $("homeBalance");

  if (balance) {
    balance.textContent = money(
      currentPlayer.coins ??
      currentPlayer.balance ??
      0
    );
  }
}

/* =========================================================
   18. PROFILE PAGE
========================================================= */

async function loadProfile() {
  if (!currentUser) return;

  try {
    await loadPlayerProfile();

    updateHeader();

    const nameInput = $("profileNameInput");
    const mobileInput = $("profileMobileInput");

    if (nameInput) {
      nameInput.value =
        currentPlayer?.full_name ||
        currentPlayer?.display_name ||
        "";
    }

    if (mobileInput) {
      mobileInput.value =
        currentPlayer?.mobile_number || "";
    }

    const email = $("profileEmail");

    if (email) {
      email.textContent = currentUser.email || "";
    }

    const playerId = $("profilePlayerId");

    if (playerId) {
      playerId.textContent = currentUser.id;
    }

  } catch (error) {
    console.error("Profile loading error:", error);
    notify(getErrorMessage(error), true);
  }
}

/* =========================================================
   19. SAVE PROFILE
========================================================= */

async function saveProfile(event) {
  if (event) {
    event.preventDefault();
    event.stopPropagation();
  }

  if (!currentUser) return;

  const name =
    $("profileNameInput")?.value.trim() || "";

  const mobile =
    $("profileMobileInput")?.value.trim() || "";

  if (!name) {
    notify("আপনার নাম লিখুন।", true);
    return;
  }

  if (mobile && !validBangladeshMobile(mobile)) {
    notify("সঠিক মোবাইল নম্বর দিন।", true);
    return;
  }

  const button = $("saveProfileButton");

  if (button) button.disabled = true;

  try {
    const { data, error } = await supabaseClient
      .from("players")
      .update({
        display_name: name,
        full_name: name,
        mobile_number: mobile
      })
      .eq("user_id", currentUser.id)
      .select()
      .single();

    if (error) throw error;

    currentPlayer = data;

    updateHeader();

    notify("Profile সফলভাবে Update হয়েছে।");

  } catch (error) {
    console.error("Save profile error:", error);
    notify(getErrorMessage(error), true);

  } finally {
    if (button) button.disabled = false;
  }
}

/* =========================================================
   PART 2 END
   NEXT: PART 3 — WALLET + DEPOSIT + WITHDRAWAL
========================================================= */
/* =========================================================
   BIKASH12 BAJI
   ROYAL NEON PREMIUM EDITION
   COMPLETE NEW APP.JS
   PART 1 OF 5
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

/* Aviator UI state — Practice Coins only */

let aviatorSettings = null;

let aviatorBetState = {
  1: {
    amount: 10,
    status: "ready",
    multiplier: 1,
    cashout: null
  },
  2: {
    amount: 10,
    status: "ready",
    multiplier: 1,
    cashout: null
  }
};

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
    setMessage("authMessage", "সব তথ্য পূরণ করুন।", true);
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
    setMessage("authMessage", "আপনার Gmail দিন।", true);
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
   COMPLETE APP.JS
   PART 2 OF 5
   PLAYER PROFILE + APP LOADING + PAGE NAVIGATION
========================================================= */

/* =========================================================
   9. LOAD PLAYER PROFILE
========================================================= */

async function loadPlayerProfile() {
  if (!currentUser) {
    throw new Error("Login session পাওয়া যায়নি।");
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

  currentPlayer = data;

  return currentPlayer;
}

/* =========================================================
   10. CHECK ADMIN STATUS
========================================================= */

async function checkAdminStatus() {
  isAdmin = Boolean(
    currentUser &&
    currentUser.id === ADMIN_UID
  );

  const adminMenu = $("adminMenu");
  const adminButton = $("adminButton");

  if (adminMenu) {
    adminMenu.hidden = !isAdmin;
  }

  if (adminButton) {
    adminButton.hidden = !isAdmin;
  }

  return isAdmin;
}

/* =========================================================
   11. CHECK PLAYER BLOCK STATUS
========================================================= */

async function checkBlockedStatus() {
  if (!currentUser) {
    isBlocked = false;
    return false;
  }

  if (isAdmin) {
    isBlocked = false;
    return false;
  }

  const { data, error } = await supabaseClient
    .from("players")
    .select("is_active")
    .eq("user_id", currentUser.id)
    .maybeSingle();

  if (error) {
    console.error("Blocked status error:", error);
    throw error;
  }

  isBlocked = data?.is_active === false;

  return isBlocked;
}

/* =========================================================
   12. UPDATE HEADER
========================================================= */

function updateHeader() {
  const name =
    currentPlayer?.full_name ||
    currentPlayer?.display_name ||
    currentUser?.email?.split("@")[0] ||
    "Player";

  const balance = Number(
    currentPlayer?.coins ??
    currentPlayer?.balance ??
    0
  );

  const nameElements = [
    $("headerPlayerName"),
    $("homePlayerName"),
    $("profileName"),
    $("welcomeName")
  ];

  nameElements.forEach((element) => {
    if (element) element.textContent = name;
  });

  const balanceElements = [
    $("headerBalance"),
    $("homeBalance"),
    $("profileBalance"),
    $("walletBalance")
  ];

  balanceElements.forEach((element) => {
    if (element) {
      element.textContent = money(balance);
    }
  });

  const emailElements = [
    $("profileEmail"),
    $("playerEmail")
  ];

  emailElements.forEach((element) => {
    if (element) {
      element.textContent = currentUser?.email || "";
    }
  });

  const mobile = currentPlayer?.mobile_number || "";

  const mobileElements = [
    $("profileMobile"),
    $("playerMobile")
  ];

  mobileElements.forEach((element) => {
    if (element) element.textContent = mobile;
  });

  const idElement = $("profilePlayerId");

  if (idElement) {
    idElement.textContent = currentUser?.id || "";
  }
}

/* =========================================================
   13. LOAD APPLICATION
========================================================= */

async function loadApplication() {
  if (!currentUser) {
    showAuth();
    return;
  }

  if (applicationLoading) return;

  applicationLoading = true;

  try {
    await loadPlayerProfile();

    if (!currentPlayer) {
      throw new Error(
        "Player profile পাওয়া যায়নি। Admin-এর সঙ্গে যোগাযোগ করুন।"
      );
    }

    await checkAdminStatus();
    await checkBlockedStatus();

    updateHeader();

    showApplication();

    if (isBlocked) {
      notify(
        "আপনার Account Block করা হয়েছে। Support-এর সঙ্গে যোগাযোগ করুন।",
        true
      );

      showPage("support");
      await loadSupport();
      return;
    }

    await loadHome();

    if (isAdmin) {
      const adminMenu = $("adminMenu");
      if (adminMenu) adminMenu.hidden = false;
    }

    currentPage = "home";

    showPage("home");

    appInitialized = true;

  } catch (error) {
    console.error("Application loading error:", error);

    showAuth();

    setMessage(
      "authMessage",
      "App Load হয়নি: " + getErrorMessage(error),
      true
    );

  } finally {
    applicationLoading = false;
  }
}

/* =========================================================
   14. LOGOUT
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

    appInitialized = false;
    applicationLoading = false;

    currentPage = "home";

    showAuth();

    notify("Logout সফল হয়েছে।");

  } catch (error) {
    console.error("Logout error:", error);
    notify(getErrorMessage(error), true);
  }
}

/* =========================================================
   15. PAGE ELEMENT HELPER
========================================================= */

function pageElement(page) {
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

  return $(pageMap[page] || page);
}

/* =========================================================
   16. PAGE NAVIGATION
========================================================= */

function showPage(page) {
  if (!currentUser) {
    showAuth();
    return;
  }

  if (isBlocked && !isAdmin && page !== "support") {
    page = "support";
  }

  if (page === "admin" && !isAdmin) {
    notify("শুধু Admin এই পেজ ব্যবহার করতে পারবেন।", true);
    return;
  }

  const pages = [
    "home",
    "profile",
    "wallet",
    "security",
    "bonus",
    "history",
    "support",
    "about",
    "admin",
    "aviator"
  ];

  pages.forEach((pageName) => {
    const element = pageElement(pageName);

    if (element) {
      element.hidden = pageName !== page;
    }
  });

  currentPage = page;

  document.querySelectorAll("[data-page]").forEach((button) => {
    const target = button.dataset.page;

    button.classList.toggle(
      "active",
      target === page
    );
  });

  const menu = $("sideMenu");

  if (menu) {
    menu.classList.remove("open");
  }

  const overlay = $("menuOverlay");

  if (overlay) {
    overlay.hidden = true;
  }

  if (page === "home") {
    loadHome();
  }

  if (page === "profile") {
    loadProfile();
  }

  if (page === "wallet") {
    loadWallet();
  }

  if (page === "security") {
    loadSecurity();
  }

  if (page === "bonus") {
    loadBonus();
  }

  if (page === "history") {
    loadTransactionHistory();
  }

  if (page === "support") {
    loadSupport();
  }

  if (page === "about") {
    loadAbout();
  }

  if (page === "admin") {
    loadAdminPanel();
  }

  if (page === "aviator") {
    loadAviatorPage();
  }
}

/* =========================================================
   17. HOME PAGE
========================================================= */

async function loadHome() {
  if (!currentUser || !currentPlayer) return;

  updateHeader();

  const name =
    currentPlayer.full_name ||
    currentPlayer.display_name ||
    "Player";

  const welcome = $("homeWelcome");

  if (welcome) {
    welcome.textContent = "স্বাগতম, " + name;
  }

  const balance = $("homeBalance");

  if (balance) {
    balance.textContent = money(
      currentPlayer.coins ??
      currentPlayer.balance ??
      0
    );
  }
}

/* =========================================================
   18. PROFILE PAGE
========================================================= */

async function loadProfile() {
  if (!currentUser) return;

  try {
    await loadPlayerProfile();

    updateHeader();

    const nameInput = $("profileNameInput");
    const mobileInput = $("profileMobileInput");

    if (nameInput) {
      nameInput.value =
        currentPlayer?.full_name ||
        currentPlayer?.display_name ||
        "";
    }

    if (mobileInput) {
      mobileInput.value =
        currentPlayer?.mobile_number || "";
    }

    const email = $("profileEmail");

    if (email) {
      email.textContent = currentUser.email || "";
    }

    const playerId = $("profilePlayerId");

    if (playerId) {
      playerId.textContent = currentUser.id;
    }

  } catch (error) {
    console.error("Profile loading error:", error);
    notify(getErrorMessage(error), true);
  }
}

/* =========================================================
   19. SAVE PROFILE
========================================================= */

async function saveProfile(event) {
  if (event) {
    event.preventDefault();
    event.stopPropagation();
  }

  if (!currentUser) return;

  const name =
    $("profileNameInput")?.value.trim() || "";

  const mobile =
    $("profileMobileInput")?.value.trim() || "";

  if (!name) {
    notify("আপনার নাম লিখুন।", true);
    return;
  }

  if (mobile && !validBangladeshMobile(mobile)) {
    notify("সঠিক মোবাইল নম্বর দিন।", true);
    return;
  }

  const button = $("saveProfileButton");

  if (button) button.disabled = true;

  try {
    const { data, error } = await supabaseClient
      .from("players")
      .update({
        display_name: name,
        full_name: name,
        mobile_number: mobile
      })
      .eq("user_id", currentUser.id)
      .select()
      .single();

    if (error) throw error;

    currentPlayer = data;

    updateHeader();

    notify("Profile সফলভাবে Update হয়েছে।");

  } catch (error) {
    console.error("Save profile error:", error);
    notify(getErrorMessage(error), true);

  } finally {
    if (button) button.disabled = false;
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
   WALLET + DEPOSIT + WITHDRAWAL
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
