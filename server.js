const express = require("express");
const path = require("path");
const sqlite3 = require("sqlite3").verbose();
const bcrypt = require("bcryptjs");

const app = express();
const PORT = process.env.PORT || 3000;
const dbFile = path.join(__dirname, "lunches.db");
const db = new sqlite3.Database(dbFile, (err) => {
  if (err) {
    console.error("Failed to open database:", err);
    process.exit(1);
  }
});

db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS lunches (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      calories INTEGER NOT NULL,
      protein REAL NOT NULL,
      carbs REAL NOT NULL,
      fat REAL NOT NULL,
      lunch_date TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);
});

app.use(express.json());

app.use((req, res, next) => {
  if (req.path.startsWith("/api/")) {
    res.set({
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS",
    });
  }

  if (req.method === "OPTIONS" && req.path.startsWith("/api/")) {
    return res.sendStatus(204);
  }

  next();
});

app.use(express.static(__dirname));

app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res
      .status(400)
      .json({ error: "Neteisingas JSON užklausos turinys." });
  }
  next(err);
});

function validateLunch(data) {
  const errors = [];
  const values = {
    name: (data.name || "").toString().trim(),
    description: (data.description || "").toString().trim(),
    calories: Number(data.calories),
    protein: Number(data.protein),
    carbs: Number(data.carbs),
    fat: Number(data.fat),
    lunch_date: (data.lunch_date || "").toString().trim(),
  };

  if (!values.name || values.name.length < 3 || values.name.length > 100) {
    errors.push("Patiekalo pavadinimas turi būti 3–100 simbolių.");
  }

  if (values.description.length > 500) {
    errors.push("Aprašymas negali viršyti 500 simbolių.");
  }

  if (!Number.isInteger(values.calories) || values.calories <= 0) {
    errors.push("Kalorijų kiekis turi būti teigiamas sveikas skaičius.");
  }

  if (Number.isNaN(values.protein) || values.protein < 0) {
    errors.push("Baltymai turi būti nulinis arba didesnis skaičius.");
  }

  if (Number.isNaN(values.carbs) || values.carbs < 0) {
    errors.push("Angliavandeniai turi būti nulinis arba didesnis skaičius.");
  }

  if (Number.isNaN(values.fat) || values.fat < 0) {
    errors.push("Riebalai turi būti nulinis arba didesnis skaičius.");
  }

  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
  if (!values.lunch_date) {
    values.lunch_date = new Date().toISOString().slice(0, 10);
  } else if (!dateRegex.test(values.lunch_date)) {
    errors.push("Data turi būti formato YYYY-MM-DD.");
  }

  return { errors, values };
}

function validateUser(data) {
  const errors = [];
  const values = {
    username: (data.username || "").toString().trim(),
    email: (data.email || "").toString().trim(),
    password: (data.password || "").toString(),
    confirmPassword: (data.confirmPassword || "").toString(),
  };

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

  if (values.password.length < 8) {
    errors.push("Slaptažodis turi būti bent 8 simbolių ilgio.");
  }

  if (values.password !== values.confirmPassword) {
    errors.push("Slaptažodžiai turi sutapti.");
  }

  return { errors, values };
}

app.post("/api/register", async (req, res) => {
  const { errors, values } = validateUser(req.body);

  if (errors.length) {
    return res.status(400).json({ errors });
  }

  try {
    const passwordHash = await bcrypt.hash(values.password, 10);
    const insert = `
      INSERT INTO users (username, email, password_hash)
      VALUES (?, ?, ?)
    `;

    db.run(
      insert,
      [values.username, values.email, passwordHash],
      function (err) {
        if (err) {
          console.error("Register error:", err);
          if (err.message.includes("UNIQUE")) {
            return res
              .status(409)
              .json({ error: "Vartotojo vardas arba el. paštas jau užimtas." });
          }
          return res
            .status(500)
            .json({ error: "Registracija nepavyko. Bandykite dar kartą." });
        }

        res.status(201).json({
          id: this.lastID,
          username: values.username,
          email: values.email,
        });
      },
    );
  } catch (hashError) {
    console.error("Hash error:", hashError);
    res.status(500).json({ error: "Serverio klaida registruojant vartotoją." });
  }
});

app.post("/api/login", (req, res) => {
  const identifier = (req.body.identifier || "").toString().trim();
  const password = (req.body.password || "").toString();

  if (!identifier || !password) {
    return res
      .status(400)
      .json({
        error: "Reikalingas vartotojas (ar el. paštas) ir slaptažodis.",
      });
  }

  const query = `SELECT * FROM users WHERE username = ? OR email = ? LIMIT 1`;
  db.get(query, [identifier, identifier], (err, user) => {
    if (err) {
      console.error("Login query error:", err);
      return res.status(500).json({ error: "Serverio klaida prisijungiant." });
    }

    if (!user) {
      return res
        .status(401)
        .json({ error: "Neteisingi prisijungimo duomenys." });
    }

    bcrypt.compare(password, user.password_hash, (cmpErr, same) => {
      if (cmpErr) {
        console.error("Bcrypt error:", cmpErr);
        return res
          .status(500)
          .json({ error: "Serverio klaida prisijungiant." });
      }

      if (!same) {
        return res
          .status(401)
          .json({ error: "Neteisingi prisijungimo duomenys." });
      }

      // Authentication successful — return safe user info
      return res.json({
        id: user.id,
        username: user.username,
        email: user.email,
      });
    });
  });
});

app.post("/api/lunches", (req, res) => {
  const { errors, values } = validateLunch(req.body);

  if (errors.length) {
    return res.status(400).json({ errors });
  }

  const insert = `
    INSERT INTO lunches (name, description, calories, protein, carbs, fat, lunch_date)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `;

  db.run(
    insert,
    [
      values.name,
      values.description,
      values.calories,
      values.protein,
      values.carbs,
      values.fat,
      values.lunch_date,
    ],
    function (err) {
      if (err) {
        console.error("Insert error:", err);
        return res
          .status(500)
          .json({ error: "Pateikimas nepavyko. Bandykite dar kartą." });
      }

      res.status(201).json({ id: this.lastID, ...values });
    },
  );
});

app.get("/api/lunches", (req, res) => {
  db.all("SELECT * FROM lunches ORDER BY created_at DESC", (err, rows) => {
    if (err) {
      console.error("Query error:", err);
      return res
        .status(500)
        .json({ error: "Nepavyko gauti pateiktų patiekalų." });
    }
    res.json(rows);
  });
});

app.put("/api/lunches/:id", (req, res) => {
  const lunchId = Number(req.params.id);
  if (!Number.isInteger(lunchId) || lunchId <= 0) {
    return res.status(400).json({ error: "Neteisingas patiekalo ID." });
  }

  const { errors, values } = validateLunch(req.body);
  if (errors.length) {
    return res.status(400).json({ errors });
  }

  const update = `
    UPDATE lunches
    SET name = ?, description = ?, calories = ?, protein = ?, carbs = ?, fat = ?, lunch_date = ?
    WHERE id = ?
  `;

  db.run(
    update,
    [
      values.name,
      values.description,
      values.calories,
      values.protein,
      values.carbs,
      values.fat,
      values.lunch_date,
      lunchId,
    ],
    function (err) {
      if (err) {
        console.error("Update error:", err);
        return res
          .status(500)
          .json({ error: "Patiekalo atnaujinimas nepavyko." });
      }

      if (this.changes === 0) {
        return res.status(404).json({ error: "Patiekalo nerasta." });
      }

      res.json({ id: lunchId, ...values });
    },
  );
});

app.delete("/api/lunches/:id", (req, res) => {
  const lunchId = Number(req.params.id);
  if (!Number.isInteger(lunchId) || lunchId <= 0) {
    return res.status(400).json({ error: "Neteisingas patiekalo ID." });
  }

  db.run("DELETE FROM lunches WHERE id = ?", [lunchId], function (err) {
    if (err) {
      console.error("Delete error:", err);
      return res.status(500).json({ error: "Patiekalo trynimas nepavyko." });
    }

    if (this.changes === 0) {
      return res.status(404).json({ error: "Patiekalo nerasta." });
    }

    res.status(204).send();
  });
});

app.listen(PORT, () => {
  console.log(`Server started on http://localhost:${PORT}`);
});
