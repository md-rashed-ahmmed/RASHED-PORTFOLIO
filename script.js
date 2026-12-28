const menuButton = document.querySelector(".menu-toggle");
const navLinks = document.querySelector(".nav-links");

menuButton.addEventListener("click", () => {
  const isOpen = navLinks.classList.toggle("open");
  menuButton.setAttribute("aria-expanded", String(isOpen));
  menuButton.setAttribute("aria-label", isOpen ? "Close navigation" : "Open navigation");
});

document.querySelectorAll(".nav-link").forEach((link) => {
  link.addEventListener("click", () => {
    navLinks.classList.remove("open");
    menuButton.setAttribute("aria-expanded", "false");
  });
});

document.getElementById("year").textContent = new Date().getFullYear();

const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add("visible");
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });

document.querySelectorAll(".reveal").forEach((element) => observer.observe(element));

// =====================================
// SUPABASE REVIEW SYSTEM
// =====================================

const SUPABASE_URL = "https://htqsuhzgnpjbsdueigsd.supabase.co";

// এখানে নিজের Supabase Publishable Key বসাবে
const SUPABASE_KEY = "sb_publishable_zgi3prmmLuLaJ4NUI1PUpA_R9auw7cA";
const reviewForm = document.getElementById("review-form");
const reviewsList = document.getElementById("reviews-list");
const reviewStatus = document.getElementById("review-status");
const reviewSubmit = document.getElementById("review-submit");

if (reviewForm && reviewsList && reviewStatus && reviewSubmit) {

  if (
    !window.supabase ||
    SUPABASE_KEY === "PASTE_YOUR_PUBLISHABLE_KEY_HERE"
  ) {
    reviewStatus.textContent = "Review system setup is incomplete.";
  } else {

    const supabaseClient = window.supabase.createClient(
      SUPABASE_URL,
      SUPABASE_KEY
    );

    // Display reviews
    async function loadReviews() {
      reviewsList.textContent = "Loading reviews...";

      const { data, error } = await supabaseClient
        .from("reviews")
        .select("name, rating, review, created_at")
        .order("created_at", { ascending: false });

      if (error) {
        reviewsList.textContent = "Unable to load reviews. Please try again later.";
        console.error("Review loading error:", error);
        return;
      }

      reviewsList.replaceChildren();

      if (!data || data.length === 0) {
        reviewsList.textContent = "No reviews yet. Be the first to leave a review!";
        return;
      }

      data.forEach((item) => {
        const card = document.createElement("article");
        card.className = "review-card";

        const name = document.createElement("h4");
        name.textContent = item.name;

        const stars = document.createElement("div");
        stars.className = "review-stars";
        stars.textContent = "★".repeat(item.rating) + "☆".repeat(5 - item.rating);

        const message = document.createElement("p");
        message.textContent = item.review;

        const date = document.createElement("span");
        date.className = "review-date";
        date.textContent = new Date(item.created_at).toLocaleDateString("en-BD");

        card.append(name, stars, message, date);
        reviewsList.appendChild(card);
      });
    }

    // Submit a new review
    reviewForm.addEventListener("submit", async (event) => {
      event.preventDefault();

      reviewSubmit.disabled = true;
      reviewSubmit.textContent = "Submitting...";
      reviewStatus.textContent = "";

      const name = document.getElementById("review-name").value.trim();
      const rating = Number(document.getElementById("review-rating").value);
      const review = document.getElementById("review-message").value.trim();

      if (
        name.length < 2 ||
        name.length > 50 ||
        !Number.isInteger(rating) ||
        rating < 1 ||
        rating > 5 ||
        review.length < 5 ||
        review.length > 1000
      ) {
        reviewStatus.textContent = "Please check your name, rating and review.";
        reviewSubmit.disabled = false;
        reviewSubmit.textContent = "Submit Review ↗";
        return;
      }

      const { error } = await supabaseClient
        .from("reviews")
        .insert([{ name, rating, review }]);

      if (error) {
        console.error("Review submission error:", error);
        reviewStatus.textContent = "Sorry, your review could not be submitted. Please try again.";
      } else {
        reviewForm.reset();
        reviewStatus.textContent = "Thank you! Your review has been published.";
        await loadReviews();
      }

      reviewSubmit.disabled = false;
      reviewSubmit.textContent = "Submit Review ↗";
    });

    // Load reviews when the page opens
    loadReviews();
  }
}

