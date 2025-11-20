const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");
require("dotenv").config();

const app = express();
app.use(express.json());
app.use(cors());

// MySQL Connection
const db = mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "root",
    database: "personal_budget_management_system"
});

db.connect(err => {
    if (err) {
        console.error(" Database connection failed:", err);
    } else {
        console.log(" Connected to MySQL database!");
    }
});

// User Signup
app.post("/signup", (req, res) => {
    const { email, password, age, phone_no } = req.body;
    if (!email || !password || !age || !phone_no) {
        return res.status(400).json({ message: "All fields are required" });
    }

    db.query("SELECT * FROM user WHERE email = ?", [email], (err, result) => {
        if (err) return res.status(500).json({ message: "Database error" });

        if (result.length > 0) {
            return res.status(400).json({ message: "Email already exists" });
        }

        db.query(
            "INSERT INTO user (email, password, age, phone_no) VALUES (?, ?, ?, ?)",
            [email, password, age, phone_no],
            (insertErr, insertResult) => {
                if (insertErr) return res.status(500).json({ message: "Database error" });

                res.status(201).json({
                    message: "User registered successfully!",
                    user_id: insertResult.insertId
                });
            }
        );
    });
});

// User Login
app.post("/login", (req, res) => {
    const { email, password } = req.body;

    db.query("SELECT * FROM user WHERE email = ?", [email], (err, result) => {
        if (err) return res.status(500).json({ message: "Database error" });

        if (result.length === 0 || password !== result[0].password) {
            return res.status(400).json({ message: "Invalid email or password" });
        }

        res.json({
            message: "Login successful",
            user_id: result[0].user_id
        });
    });
});

// Process Income and Optional Savings
app.post("/add-income", (req, res) => {
    const { user_id, income_amount, save_percentage } = req.body;

    if (!user_id || !income_amount || save_percentage === undefined) {
        return res.status(400).json({ message: "Missing income or save percentage" });
    }

    db.query("CALL process_income(?, ?, ?)", [user_id, income_amount, save_percentage], (err) => {
        if (err) {
            console.error("❌ Error processing income:", err);
            return res.status(500).json({ message: "Failed to process income" });
        }

        res.json({ message: "Income processed successfully with savings!" });
    });
});

// Add Budget
// Add Budget (with optional Savings Goal creation)
app.post("/add-budget", (req, res) => {
    const { user_id, category, amount } = req.body;
    if (!user_id || !category || !amount) {
        return res.status(400).json({ message: "All fields are required" });
    }

    // Insert into budget table
    db.query(
        "INSERT INTO budget (user_id, category, amount) VALUES (?, ?, ?)",
        [user_id, category, amount],
        (err, result) => {
            if (err) return res.status(500).json({ message: "Database error" });

            // If category is Savings, create a goal too
            if (category === "Savings") {
                const goalName = `Savings Goal - ${new Date().toISOString().split("T")[0]}`;
                const targetAmount = amount;
                const savedAmount = 0;
                const deadline = null;

                db.query(
                    "INSERT INTO goals (user_id, goal_name, target_amount, saved_amount, deadline) VALUES (?, ?, ?, ?, ?)",
                    [user_id, goalName, targetAmount, savedAmount, deadline],
                    (goalErr) => {
                        if (goalErr) {
                            return res.status(500).json({
                                message: "Budget added, but goal creation failed",
                                error: goalErr.message
                            });
                        }

                        return res.json({
                            message: "Budget and savings goal added successfully"
                        });
                    }
                );
            } else {
                return res.json({ message: "Budget added successfully" });
            }
        }
    );
});

// Fetch Budgets
app.get("/budgets/:user_id", (req, res) => {
    const { user_id } = req.params;

    db.query("SELECT category, amount FROM budget WHERE user_id = ?", [user_id], (err, results) => {
        if (err) return res.status(500).json({ message: "Database error" });

        res.json(results);
    });
});

app.post("/add-expense", (req, res) => {
    const { user_id, category, amount, expense_date, description } = req.body;
  
    console.log("Incoming expense data:", { user_id, category, amount, expense_date, description });
  
    const insertExpense = `
      INSERT INTO expenses (user_id, category, amount, expense_date, description)
      VALUES (?, ?, ?, ?, ?)
    `;
  
    db.query(
      insertExpense,
      [user_id, category, amount, expense_date, description],
      (err, result) => {
        if (err) {
          console.error("Error inserting expense:", err);
          return res.status(500).json({ message: "Failed to insert expense", error: err });
        }
  
        console.log("Expense inserted successfully with ID:", result.insertId);
  
        // Let the SQL TRIGGER handle goal update automatically
        res.status(200).json({ message: "Expense added successfully" });
      }
    );
  });
  

// Fetch Expenses
app.get("/expenses/:user_id", (req, res) => {
    const { user_id } = req.params;

    db.query(
        "SELECT expense_id, category, amount, expense_date, description FROM expenses WHERE user_id = ? ORDER BY expense_date DESC",
        [user_id],
        (err, results) => {
            if (err) return res.status(500).json({ message: "Database error" });

            res.json(results);
        }
    );
});

// Fetch Goals
app.get("/goals/:user_id", (req, res) => {
    const { user_id } = req.params;

    db.query(
        "SELECT goal_id, goal_name, target_amount, saved_amount, deadline FROM goals WHERE user_id = ?",
        [user_id],
        (err, results) => {
            if (err) return res.status(500).json({ message: "Database error" });

            res.json(results);
        }
    );
});

app.get("/category-summary/:user_id", (req, res) => {
  const { user_id } = req.params;

  const query = `
    SELECT category, budget_amount, spent_amount 
    FROM category_summary_view 
    WHERE user_id = ?
  `;

  db.query(query, [user_id], (err, results) => {
    if (err) {
      console.error("Error fetching category summary:", err);
      return res.status(500).json({ message: "Database error" });
    }

    res.json(results);
  });
});

// Update Budget
app.put("/update-budget/:budget_id", (req, res) => {
  const { amount } = req.body;
  const { budget_id } = req.params;

  db.query("UPDATE budget SET amount = ? WHERE budget_id = ?", [amount, budget_id], (err) => {
    if (err) return res.status(500).json({ message: "Failed to update budget" });
    res.json({ message: "Budget updated successfully" });
  });
});

// Delete Budget
app.delete("/delete-budget/:budget_id", (req, res) => {
  const { budget_id } = req.params;

  db.query("DELETE FROM budget WHERE budget_id = ?", [budget_id], (err) => {
    if (err) return res.status(500).json({ message: "Failed to delete budget" });
    res.json({ message: "Budget deleted successfully" });
  });
});

// Update Expense
app.put("/update-expense/:expense_id", (req, res) => {
  const { amount, description } = req.body;
  const { expense_id } = req.params;

  db.query("UPDATE expenses SET amount = ?, description = ? WHERE expense_id = ?", [amount, description, expense_id], (err) => {
    if (err) return res.status(500).json({ message: "Failed to update expense" });
    res.json({ message: "Expense updated successfully" });
  });
});

// Delete Expense
app.delete("/delete-expense/:expense_id", (req, res) => {
  const { expense_id } = req.params;

  db.query("DELETE FROM expenses WHERE expense_id = ?", [expense_id], (err) => {
    if (err) return res.status(500).json({ message: "Failed to delete expense" });
    res.json({ message: "Expense deleted successfully" });
  });
});


// Start Server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(` Server running on port ${PORT}`);
});

app.use((req, res) => {
  res.status(404).json({ message: `Route ${req.originalUrl} not found` });
});

