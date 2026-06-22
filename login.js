const loginForm = document.getElementById("loginForm");
const loginErrors = document.getElementById("loginErrors");
const loginSuccess = document.getElementById("loginSuccess");

function showLoginErrors(msg) {
  loginErrors.innerHTML = Array.isArray(msg)
    ? msg.map((m) => `<p>${m}</p>`).join("")
    : `<p>${msg}</p>`;
  loginSuccess.textContent = "";
}

function showLoginSuccess(msg) {
  loginSuccess.textContent = msg;
  loginErrors.textContent = "";
}

loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const identifier = loginForm.elements.identifier.value.trim();
  const password = loginForm.elements.password.value;

  if (!identifier || !password) {
    showLoginErrors("Įveskite vartotojo vardą (ar el. paštą) ir slaptažodį.");
    return;
  }

  loginErrors.textContent = "";
  loginSuccess.textContent = "Tikrinama...";

  try {
    const res = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ identifier, password }),
    });

    const ct = res.headers.get("content-type") || "";
    const data = ct.includes("application/json")
      ? await res.json()
      : { error: await res.text() };

    if (!res.ok) {
      showLoginErrors(
        data.error || data.errors || `Serverio klaida: ${res.status}`,
      );
      return;
    }

    showLoginSuccess(
      "Prisijungta sėkmingai. Sveiki, " +
        (data.username || data.email || "naudotojau") +
        ".",
    );
    // store user locally and redirect to homepage
    try {
      localStorage.setItem("user", JSON.stringify(data));
    } catch (e) {
      console.warn("Cannot store user in localStorage", e);
    }
    window.location.href = "index.html";
  } catch (err) {
    showLoginErrors(err.message || "Tinklo klaida.");
  }
});
