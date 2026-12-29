
const SUPABASE_URL = "https://htqsuhzgnpjbsdueigsd.supabase.co";
const SUPABASE_KEY = "sb_publishable_zgi3prmmLuLaJ4NUI1PUpA_R9auw7cA";

const ADMIN_UID = "1e5209c5-bdf6-4a9b-8450-9b219019c843";
const BUCKET_NAME = "portfolio-designs";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

const loginForm = document.getElementById("admin-login-form");
const loginButton = document.getElementById("admin-login-button");
const emailInput = document.getElementById("admin-email");
const passwordInput = document.getElementById("admin-password");

const dashboard = document.getElementById("admin-dashboard");
const loginSection = document.getElementById("admin-login-section");
const statusLogin = document.getElementById("admin-status");
const statusDashboard = document.getElementById("admin-status-dashboard");

const uploadForm = document.getElementById("design-upload-form");
const titleInput = document.getElementById("design-title");
const categoryInput = document.getElementById("design-category");
const imageInput = document.getElementById("design-image");
const uploadButton = document.getElementById("design-upload-button");
const logoutButton = document.getElementById("admin-logout");

const gallery = document.getElementById("admin-designs-list");

function showDashboard() {
  if (loginSection) loginSection.style.display = "none";
  if (dashboard) dashboard.style.display = "block";
}

function showLogin() {
  if (loginSection) loginSection.style.display = "block";
  if (dashboard) dashboard.style.display = "none";
}

function safeText(value) {
  return String(value || "");
}

// Admin login
if (loginForm) {
  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    loginButton.disabled = true;
    loginButton.textContent = "Logging in...";
    statusLogin.textContent = "";

    const { data, error } = await supabaseClient.auth.signInWithPassword({
      email: emailInput.value.trim(),
      password: passwordInput.value
    });

    if (error || !data.user || data.user.id !== ADMIN_UID) {
      await supabaseClient.auth.signOut();
      statusLogin.textContent = "Login failed. Check your admin details.";
      loginButton.disabled = false;
      loginButton.textContent = "Login";
      return;
    }

    showDashboard();
    await loadDesigns();

    loginButton.disabled = false;
    loginButton.textContent = "Login";
  });
}

// Load uploaded designs
async function loadDesigns() {
  if (!gallery) return;

  gallery.replaceChildren();
  gallery.textContent = "Loading designs...";

  const { data, error } = await supabaseClient.storage
    .from(BUCKET_NAME)
    .list("", {
      limit: 100,
      sortBy: { column: "created_at", order: "desc" }
    });

  if (error) {
    gallery.textContent = "Unable to load designs.";
    console.error(error);
    return;
  }

  gallery.replaceChildren();

  const files = (data || []).filter(file =>
    file.name && file.name !== ".emptyFolderPlaceholder"
  );

  if (files.length === 0) {
    gallery.textContent = "No designs uploaded yet.";
    return;
  }

  files.forEach((file) => {
    const path = file.name;

    const { data: publicData } = supabaseClient.storage
      .from(BUCKET_NAME)
      .getPublicUrl(path);

    const card = document.createElement("div");
    card.className = "admin-design-card";

    const image = document.createElement("img");
    image.src = publicData.publicUrl;
    image.alt = safeText(file.metadata?.title || file.name);
    image.loading = "lazy";

    const title = document.createElement("p");
    title.textContent = safeText(
      file.metadata?.title || file.name
    );

    const category = document.createElement("p");
    category.textContent = safeText(
      file.metadata?.category || "Portfolio Design"
    );

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.textContent = "Delete Design";

    deleteButton.addEventListener("click", async () => {
      if (!confirm("Are you sure you want to delete this design?")) {
        return;
      }

      deleteButton.disabled = true;
      deleteButton.textContent = "Deleting...";

      const { error: deleteError } = await supabaseClient.storage
        .from(BUCKET_NAME)
        .remove([path]);

      if (deleteError) {
        alert("Could not delete this design.");
        console.error(deleteError);
        deleteButton.disabled = false;
        deleteButton.textContent = "Delete Design";
        return;
      }

      await loadDesigns();
    });

    card.append(image, title, category, deleteButton);
    gallery.appendChild(card);
  });
}

// Upload design
if (uploadForm) {
  uploadForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const title = titleInput.value.trim();
    const category = categoryInput.value;
    const file = imageInput.files[0];

    if (!title || !category || !file) {
      statusDashboard.textContent = "Please complete all fields.";
      return;
    }

    if (!file.type.startsWith("image/")) {
      statusDashboard.textContent = "Please select an image file.";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      statusDashboard.textContent = "Image must be smaller than 5 MB.";
      return;
    }

    uploadButton.disabled = true;
    uploadButton.textContent = "Uploading...";
    statusDashboard.textContent = "";

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
    const filePath = `${Date.now()}-${safeName}`;

    const { error } = await supabaseClient.storage
      .from(BUCKET_NAME)
      .upload(filePath, file, {
        upsert: false,
        contentType: file.type,
        metadata: {
          title: title,
          category: category
        }
      });

    if (error) {
      console.error(error);
      statusDashboard.textContent = "Upload failed. Please try again.";
    } else {
      statusDashboard.textContent = "Design uploaded successfully!";
      uploadForm.reset();
      await loadDesigns();
    }

    uploadButton.disabled = false;
    uploadButton.textContent = "Upload Design";
  });
}

// Logout
if (logoutButton) {
  logoutButton.addEventListener("click", async () => {
    await supabaseClient.auth.signOut();
    showLogin();
  });
}

// Check existing login session
async function checkAdminSession() {
  const { data } = await supabaseClient.auth.getSession();
  const user = data.session?.user;

  if (user && user.id === ADMIN_UID) {
    showDashboard();
    await loadDesigns();
  } else {
    if (user) await supabaseClient.auth.signOut();
    showLogin();
  }
}

checkAdminSession();
