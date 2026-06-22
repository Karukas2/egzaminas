const nutritionForm = document.getElementById("nutritionForm");
const foodInput = document.getElementById("foodInput");
const apiKeyInput = document.getElementById("apiKey");
const nutritionResult = document.getElementById("nutritionResult");

// Show logged-in user and handle logout
(function () {
  try {
    const user = JSON.parse(localStorage.getItem("user") || "null");
    if (!user) return;
    const greetingEl = document.getElementById("userGreeting");
    const logoutBtn = document.getElementById("logoutBtn");
    if (greetingEl)
      greetingEl.textContent = `Sveiki, ${user.username || user.email}`;
    if (logoutBtn) {
      logoutBtn.style.display = "inline-block";
      logoutBtn.addEventListener("click", () => {
        localStorage.removeItem("user");
        location.hash = "";
      });
    }
  } catch (e) {
    console.warn("User read error", e);
  }
})();

function renderResult(content) {
  if (!content) {
    nutritionResult.innerHTML = '<div class="error">Nėra gautų duomenų.</div>';
    return;
  }

  if (typeof content === "string") {
    nutritionResult.innerHTML = `<div class="error">${content}</div>`;
    return;
  }

  if (content.error) {
    nutritionResult.innerHTML = `<div class="error">${content.error}</div>`;
    return;
  }

  const rows = Object.entries(content)
    .map(
      ([key, value]) =>
        `<li><strong>${key}:</strong> ${typeof value === "object" ? JSON.stringify(value) : value}</li>`,
    )
    .join("");

  nutritionResult.innerHTML = `
    <div class="result-card">
      <h4>Rezultatai</h4>
      <ul>${rows}</ul>
    </div>
  `;
}

function showErrors(errors) {
  if (Array.isArray(errors)) {
    nutritionResult.innerHTML = `<div class="error">${errors.join("<br>")}</div>`;
  } else {
    nutritionResult.innerHTML = `<div class="error">${errors}</div>`;
  }
}

nutritionForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const foodQuery = foodInput.value.trim();
  const apiKey = apiKeyInput.value.trim();

  if (!foodQuery) {
    showErrors("Įveskite maisto aprašymą.");
    return;
  }

  if (!apiKey) {
    showErrors("Įveskite API raktą.");
    return;
  }

  nutritionResult.innerHTML = '<div class="result-card">Kraunama...</div>';

  try {
    const response = await fetch(
      "https://api.apileague.com/estimate-nutrients",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({ query: foodQuery }),
      },
    );

    const contentType = response.headers.get("content-type") || "";
    const data = contentType.includes("application/json")
      ? await response.json()
      : { error: await response.text() };

    if (!response.ok) {
      throw new Error(
        data.error || data.message || `Serverio klaida: ${response.status}`,
      );
    }

    renderResult(data);
  } catch (error) {
    showErrors(error.message || "Klaida vykdant užklausą.");
  }
});
