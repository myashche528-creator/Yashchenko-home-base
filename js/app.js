
import { createClient } from
  "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

// ==========================================
// SUPABASE CONNECTION
// ==========================================

const SUPABASE_URL = "https://rkwyosuswyivhgjewejl.supabase.co";

const SUPABASE_KEY = "sb_publishable_6epFNWb3uo9f-BzMbYqWsQ_gvdP_ctR";

const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

// ==========================================
// LOGIN SYSTEM
// ==========================================

const loginForm = document.getElementById("login-form");
const loginScreen = document.getElementById("login-screen");
const dashboard = document.querySelector(".dashboard");
const loginMessage = document.getElementById("login-message");

async function updateLoginState(session) {
  if (session) {
    loginScreen.hidden = true;
    dashboard.hidden = false;
  } else {
    loginScreen.hidden = false;
    dashboard.hidden = true;
  }
}

// Check whether someone is already logged in
const {
  data: { session },
  error
} = await supabase.auth.getSession();

if (error) {
  console.error("Session error:", error.message);
}

await updateLoginState(session);

// Watch for login and logout changes
supabase.auth.onAuthStateChange((_event, session) => {
  updateLoginState(session);
});

// Handle login form
loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const email = document.getElementById("login-email").value;
  const password = document.getElementById("login-password").value;

  loginMessage.textContent = "Signing in...";

  const { error } = await supabase.auth.signInWithPassword({
    email,
    password
  });

  if (error) {
    loginMessage.textContent = error.message;
  } else {
    loginMessage.textContent = "";
  }
});
