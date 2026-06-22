const registerForm = document.getElementById("registerForm");
const formErrors = document.getElementById("formErrors");
const formSuccess = document.getElementById("formSuccess");

function showErrors(errors) {
  formErrors.innerHTML = Array.isArray(errors)
    ? errors.map((error) => `<p>${error}</p>`).join("")
    : `<p>${errors}</p>`;
  formSuccess.textContent = "";
}

function showSuccess(message) {
  formSuccess.textContent = message;
  formErrors.textContent = "";
}

function validateRegistration(values) {
  const errors = [];

  if (
    !values.username ||
    values.username.length < 3 ||
    values.username.length > 30
  ) {
    errors.push("Vartotojo vardas turi būti nuo 3 iki 30 simbolių.");
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!values.email || !emailRegex.test(values.email)) {
    errors.push("Įveskite galiojantį el. pašto adresą.");
  }

  if (!values.password || values.password.length < 8) {
    errors.push("Slaptažodis turi būti bent 8 simbolių ilgio.");
  }

  if (values.password !== values.confirmPassword) {
    errors.push("Slaptažodžiai turi sutapti.");
  }

  return errors;
}

registerForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const values = {
    username: registerForm.elements.username.value.trim(),
    email: registerForm.elements.email.value.trim(),
    password: registerForm.elements.password.value,
    confirmPassword: registerForm.elements.confirmPassword.value,
  };

  const errors = validateRegistration(values);
  if (errors.length > 0) {
    showErrors(errors);
    return;
  }

  formSuccess.textContent = "Registruojama...";
  formErrors.textContent = "";

  try {
    const response = await fetch("/api/register", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(values),
    });

    const contentType = response.headers.get("content-type") || "";
    const result = contentType.includes("application/json")
      ? await response.json()
      : { error: await response.text() };

    if (!response.ok) {
      const message = result.errors?.length
        ? result.errors
        : result.error || `Serverio klaida: ${response.status}`;
      showErrors(Array.isArray(message) ? message : [message]);
      return;
    }

    showSuccess("Registracija sėkminga. Galite prisijungti.");
    registerForm.reset();
  } catch (error) {
    showErrors(error.message || "Tinklo klaida.");
  }
});
