const lunchForm = document.getElementById("lunchForm");
const formErrors = document.getElementById("formErrors");
const formSuccess = document.getElementById("formSuccess");

function showErrors(errors) {
  formErrors.innerHTML = errors.map((error) => `<p>${error}</p>`).join("");
  formSuccess.textContent = "";
}

function showSuccess(message) {
  formSuccess.textContent = message;
  formErrors.textContent = "";
}

function validateForm(formData) {
  const errors = [];
  const name = formData.get("name").trim();
  const description = formData.get("description").trim();
  const calories = Number(formData.get("calories"));
  const protein = Number(formData.get("protein"));
  const carbs = Number(formData.get("carbs"));
  const fat = Number(formData.get("fat"));
  const lunchDate = formData.get("lunchDate").trim();

  if (!name || name.length < 3 || name.length > 100) {
    errors.push("Patiekalo pavadinimas turi būti nuo 3 iki 100 simbolių.");
  }

  if (description.length > 500) {
    errors.push("Aprašymas negali viršyti 500 simbolių.");
  }

  if (!Number.isInteger(calories) || calories <= 0) {
    errors.push("Kalorijos turi būti teigiamas sveikas skaičius.");
  }

  if (Number.isNaN(protein) || protein < 0) {
    errors.push("Baltymai turi būti nulinis arba didesnis skaičius.");
  }

  if (Number.isNaN(carbs) || carbs < 0) {
    errors.push("Angliavandeniai turi būti nulinis arba didesnis skaičius.");
  }

  if (Number.isNaN(fat) || fat < 0) {
    errors.push("Riebalai turi būti nulinis arba didesnis skaičius.");
  }

  if (lunchDate && !/^\d{4}-\d{2}-\d{2}$/.test(lunchDate)) {
    errors.push("Data turi būti YYYY-MM-DD formatu.");
  }

  return {
    isValid: errors.length === 0,
    errors,
    payload: {
      name,
      description,
      calories,
      protein,
      carbs,
      fat,
      lunch_date: lunchDate || new Date().toISOString().slice(0, 10),
    },
  };
}

lunchForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const formData = new FormData(lunchForm);
  const validation = validateForm(formData);

  if (!validation.isValid) {
    showErrors(validation.errors);
    return;
  }

  formSuccess.textContent = "Pateikiama...";
  formErrors.textContent = "";

  try {
    const response = await fetch("/api/lunches", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(validation.payload),
    });

    const contentType = response.headers.get("content-type") || "";
    let result;

    if (contentType.includes("application/json")) {
      result = await response.json();
    } else {
      const text = await response.text();
      result = text ? { error: text } : {};
    }

    if (!response.ok) {
      const errorMessage = result.errors?.length
        ? result.errors
        : [
            result.error ||
              `Serverio klaida: ${response.status} ${response.statusText}`,
          ];
      showErrors(Array.isArray(errorMessage) ? errorMessage : [errorMessage]);
      console.error(
        "API error response:",
        response.status,
        response.statusText,
        result,
      );
      return;
    }

    showSuccess("Patiekalo duomenys sėkmingai išsaugoti duomenų bazėje.");
    lunchForm.reset();
  } catch (error) {
    showErrors([error.message || "Tinklo klaida."]);
  }
});
