
import { createClient } from
  "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

// SUPABASE CONNECTION
const SUPABASE_URL = "https://rkwyosuswyivhgjewejl.supabase.co";
const SUPABASE_KEY = "sb_publishable_6epFNWb3uo9f-BzMbYqWsQ_gvdP_ctR";

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// LOGIN ELEMENTS
const loginForm = document.getElementById("login-form");
const loginScreen = document.getElementById("login-screen");
const dashboard = document.querySelector(".dashboard");
const loginMessage = document.getElementById("login-message");

// TASK ELEMENTS
const taskForm = document.getElementById("task-form");
const taskTitle = document.getElementById("task-title");
const taskList = document.getElementById("task-list");

let currentUser = null;
let currentHouseholdId = null;

// LOGIN SYSTEM
async function updateLoginState(session) {
  if (session) {
    currentUser = session.user;
    loginScreen.hidden = true;
    dashboard.hidden = false;
    await loadTasks();
  } else {
    currentUser = null;
    currentHouseholdId = null;
    loginScreen.hidden = false;
    dashboard.hidden = true;
    taskList.innerHTML = "";
  }
}

const { data: { session }, error } =
  await supabase.auth.getSession();

if (error) console.error("Session error:", error.message);

await updateLoginState(session);

supabase.auth.onAuthStateChange((_event, session) => {
  setTimeout(() => updateLoginState(session), 0);
});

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

// FIND THE CURRENT USER'S HOUSEHOLD
async function getHousehold() {
  const { data, error } = await supabase
    .from("household_members")
    .select("household_id")
    .eq("user_id", currentUser.id)
    .single();

  if (error) {
    console.error("Household error:", error.message);
    return null;
  }

  return data.household_id;
}

// LOAD FAMILY TASKS
async function loadTasks() {
  if (!currentUser) return;

  taskList.innerHTML = '<p class="empty-message">Loading tasks...</p>';

  currentHouseholdId = await getHousehold();

  if (!currentHouseholdId) {
    taskList.innerHTML =
      '<p class="empty-message">Could not find your household.</p>';
    return;
  }

  const { data, error } = await supabase
    .from("family_tasks")
    .select("id, title, completed")
    .eq("household_id", currentHouseholdId)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Task loading error:", error.message);
    taskList.textContent = "Could not load tasks.";
    return;
  }

  taskList.innerHTML = "";

  if (!data || data.length === 0) {
    taskList.innerHTML =
      '<p class="empty-message">Nothing on the list just yet.</p>';
    return;
  }

  data.forEach((task) => {
    const row = document.createElement("div");
    row.className = "task-row";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = task.completed;

    const title = document.createElement("span");
    title.className = "task-title";
    title.textContent = task.title;

    if (task.completed) {
      title.classList.add("task-completed");
    }

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "task-delete";
    deleteButton.textContent = "×";
    deleteButton.setAttribute("aria-label", "Delete task");

    checkbox.addEventListener("change", async () => {
      const { error } = await supabase
        .from("family_tasks")
        .update({ completed: checkbox.checked })
        .eq("id", task.id);

      if (error) {
        alert("Could not update task: " + error.message);
        await loadTasks();
      } else {
        title.classList.toggle("task-completed", checkbox.checked);
      }
    });

    deleteButton.addEventListener("click", async () => {
      const { error } = await supabase
        .from("family_tasks")
        .delete()
        .eq("id", task.id);

      if (error) {
        alert("Could not delete task: " + error.message);
      } else {
        await loadTasks();
      }
    });

    row.append(checkbox, title, deleteButton);
    taskList.appendChild(row);
  });
}

// ADD A NEW TASK
taskForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const title = taskTitle.value.trim();

  if (!title || !currentUser || !currentHouseholdId) return;

  const addButton = taskForm.querySelector("button");
  addButton.disabled = true;

  const { error } = await supabase
    .from("family_tasks")
    .insert({
      household_id: currentHouseholdId,
      title: title,
      created_by: currentUser.id
    });

  addButton.disabled = false;

  if (error) {
    alert("Could not add task: " + error.message);
    return;
  }

  taskTitle.value = "";
  await loadTasks();
});
