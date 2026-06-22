const lunchesTableBody = document.querySelector("#lunchesTable tbody");
const listMessage = document.getElementById("listMessage");
const editSection = document.getElementById("editSection");
const editForm = document.getElementById("editForm");
const editErrors = document.getElementById("editErrors");
const editSuccess = document.getElementById("editSuccess");
const cancelEdit = document.getElementById("cancelEdit");

let currentEditId = null;

async function fetchLunches() {
  try {
    const response = await fetch("/api/lunches");
    const lunches = await response.json();

    if (!Array.isArray(lunches)) {
      throw new Error("Neteisingas duomenų formatas.");
    }

    renderLunches(lunches);
  } catch (error) {
    listMessage.innerHTML = `<div class="error">Klaida kraunant patiekalus: ${error.message}</div>`;
  }
}

function renderLunches(lunches) {
  lunchesTableBody.innerHTML = "";
  listMessage.textContent = "";

  if (lunches.length === 0) {
    listMessage.innerHTML =
      '<div class="result-card">Nerasta patiekalų. Pridėkite naują įrašą.</div>';
    return;
  }

  lunches.forEach((lunch) => {
    const row = document.createElement("tr");
    row.innerHTML = `
      <td>${escapeHtml(lunch.name)}</td>
      <td>${escapeHtml(lunch.lunch_date)}</td>
      <td>${escapeHtml(String(lunch.calories))}</td>
      <td>${escapeHtml(String(lunch.protein))}</td>
      <td>${escapeHtml(String(lunch.carbs))}</td>
      <td>${escapeHtml(String(lunch.fat))}</td>
      <td class="actions">
        <button class="btn small" data-action="edit" data-id="${lunch.id}">Redaguoti</button>
        <button class="btn ghost small" data-action="delete" data-id="${lunch.id}">Trinti</button>
      </td>
    `;
    lunchesTableBody.appendChild(row);
  });
}

function escapeHtml(value) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

lunchesTableBody.addEventListener("click", async (event) => {
  const button = event.target.closest("button");
  if (!button) return;

  const action = button.dataset.action;
  const id = button.dataset.id;

  if (action === "edit") {
    openEditForm(Number(id));
  }

  if (action === "delete") {
    await deleteLunch(Number(id));
  }
});

async function openEditForm(id) {
  try {
    const response = await fetch(`/api/lunches`);
    const lunches = await response.json();
    const lunch = lunches.find((item) => item.id === id);

    if (!lunch) {
      throw new Error("Patiekalo nerasta.");
    }

    currentEditId = id;
    editForm.elements.name.value = lunch.name;
    editForm.elements.description.value = lunch.description;
    editForm.elements.calories.value = lunch.calories;
    editForm.elements.protein.value = lunch.protein;
    editForm.elements.carbs.value = lunch.carbs;
    editForm.elements.fat.value = lunch.fat;
    editForm.elements.lunch_date.value = lunch.lunch_date;

    editErrors.textContent = "";
    editSuccess.textContent = "";
    editSection.classList.remove("hidden");
    editSection.scrollIntoView({ behavior: "smooth" });
  } catch (error) {
    listMessage.innerHTML = `<div class="error">${error.message}</div>`;
  }
}

async function deleteLunch(id) {
  const confirmed = confirm("Ar tikrai norite pašalinti šį patiekalą?");
  if (!confirmed) return;

  try {
    const response = await fetch(`/api/lunches/${id}`, {
      method: "DELETE",
    });
    const result = await parseResponse(response);

    if (!response.ok) {
      throw new Error(
        result.error || result.errors?.join(", ") || "Trinimas nepavyko.",
      );
    }

    await fetchLunches();
    listMessage.innerHTML =
      '<div class="success">Patiekalo įrašas sėkmingai ištrintas.</div>';
  } catch (error) {
    listMessage.innerHTML = `<div class="error">${error.message}</div>`;
  }
}

function parseResponse(response) {
  const contentType = response.headers.get("content-type") || "";
  return contentType.includes("application/json")
    ? response.json()
    : response.text().then((text) => ({ error: text }));
}

editForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (currentEditId === null) {
    editErrors.textContent = "Pasirinkite patiekalą redagavimui.";
    return;
  }

  const payload = {
    name: editForm.elements.name.value.trim(),
    description: editForm.elements.description.value.trim(),
    calories: Number(editForm.elements.calories.value),
    protein: Number(editForm.elements.protein.value),
    carbs: Number(editForm.elements.carbs.value),
    fat: Number(editForm.elements.fat.value),
    lunch_date: editForm.elements.lunch_date.value,
  };

  try {
    const response = await fetch(`/api/lunches/${currentEditId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const result = await parseResponse(response);

    if (!response.ok) {
      throw new Error(
        result.error || result.errors?.join(", ") || "Atnaujinimas nepavyko.",
      );
    }

    editSuccess.textContent = "Patiekalo duomenys sėkmingai atnaujinti.";
    editErrors.textContent = "";
    await fetchLunches();
  } catch (error) {
    editErrors.textContent = error.message;
    editSuccess.textContent = "";
  }
});

cancelEdit.addEventListener("click", () => {
  currentEditId = null;
  editSection.classList.add("hidden");
  editErrors.textContent = "";
  editSuccess.textContent = "";
});

fetchLunches();
