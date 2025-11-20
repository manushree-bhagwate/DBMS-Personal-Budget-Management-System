// Get user_id
const user_id = localStorage.getItem("user_id");
if (!user_id) {
  alert("User not logged in. Please login first.");
  window.location.href = "login.html";
}

// Add Budget
document.getElementById("addBudgetForm").addEventListener("submit", async function (event) {
  event.preventDefault();

  const category = document.getElementById("category").value;
  const amount = document.getElementById("amount").value;

  try {
    const response = await fetch("http://localhost:5000/add-budget", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id, category, amount }),
    });

    const data = await response.json();
    alert(data.message);
    fetchBudgets();
  } catch (error) {
    console.error(" Error adding budget:", error);
    alert("Failed to connect to server.");
  }
});

//  Fetch Budgets
async function fetchBudgets() {
  try {
    const response = await fetch(`http://localhost:5000/budgets/${user_id}`);
    const budgets = await response.json();
    const budgetsList = document.getElementById("budgetsList");
    budgetsList.innerHTML = "";

    budgets.forEach(budget => {
      const row = document.createElement("tr");
      row.innerHTML = `
        <td>${budget.category}</td>
        <td>${budget.amount}</td>
        <td>
          <button onclick="editBudget(${budget.budget_id}, ${budget.amount})">✏️</button>
          <button onclick="deleteBudget(${budget.budget_id})">🗑️</button>
        </td>
      `;
      budgetsList.appendChild(row);
    });
  } catch (error) {
    console.error(" Error fetching budgets:", error);
  }
}

// Add Expense
document.getElementById("addExpenseForm").addEventListener("submit", async function (event) {
  event.preventDefault();

  const category = document.getElementById("expenseCategory").value;
  const amount = document.getElementById("expenseAmount").value;
  const expense_date = document.getElementById("expenseDate").value;
  const description = document.getElementById("expenseDescription").value;

  try {
    const response = await fetch("http://localhost:5000/add-expense", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id, category, amount, expense_date, description }),
    });

    const data = await response.json();
    alert(data.message);
    fetchExpenses();
    fetchGoals();
  } catch (error) {
    console.error(" Error adding expense:", error);
    alert("Failed to connect to server.");
  }
});

// Fetch Expenses
async function fetchExpenses() {
  try {
    const response = await fetch(`http://localhost:5000/expenses/${user_id}`);
    const expenses = await response.json();
    const expensesList = document.getElementById("expensesList");
    expensesList.innerHTML = "";

    expenses.forEach(expense => {
      const row = document.createElement("tr");
      row.innerHTML = `
        <td>${expense.category}</td>
        <td>${expense.amount}</td>
        <td>${expense.expense_date}</td>
        <td>${expense.description || ""}</td>
        <td>
          <button onclick="editExpense(${expense.expense_id}, ${expense.amount}, \`${expense.description || ""}\`)">✏️</button>
          <button onclick="deleteExpense(${expense.expense_id})">🗑️</button>
        </td>
      `;
      expensesList.appendChild(row);
    });
  } catch (error) {
    console.error(" Error fetching expenses:", error);
  }
}

// Fetch Goals
async function fetchGoals() {
  try {
    const response = await fetch(`http://localhost:5000/goals/${user_id}`);
    const goals = await response.json();
    const goalsList = document.getElementById("goalsList");
    goalsList.innerHTML = "";

    goals.forEach(goal => {
      const row = document.createElement("tr");
      row.innerHTML = `
        <td>${goal.goal_name}</td>
        <td>₹${goal.target_amount}</td>
        <td>₹${goal.saved_amount}</td>
        <td>${goal.deadline || "N/A"}</td>
      `;
      goalsList.appendChild(row);
    });
  } catch (error) {
    console.error(" Error fetching goals:", error);
  }
}

// Income Form
document.getElementById("incomeForm").addEventListener("submit", async function (event) {
  event.preventDefault();

  const incomeAmount = parseFloat(document.getElementById("incomeAmount").value);

  if (!user_id || isNaN(incomeAmount) || incomeAmount <= 0) {
    alert("Please enter a valid income amount.");
    return;
  }

  const savePrompt = confirm("Do you want to save part of this income?");
  let savePercentage = 0;

  if (savePrompt) {
    const input = prompt("Enter percentage of income to save (e.g., 30 for 30%)");
    const parsedInput = parseFloat(input);

    if (!isNaN(parsedInput) && parsedInput >= 0 && parsedInput <= 100) {
      savePercentage = parsedInput;
    } else {
      alert("Invalid percentage. Saving skipped.");
    }
  }

  try {
    const response = await fetch("http://localhost:5000/add-income", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id, income_amount: incomeAmount, save_percentage: savePercentage }),
    });

    const data = await response.json();
    alert(data.message);

    fetchBudgets();
    fetchGoals();
    fetchExpenses();
  } catch (error) {
    console.error(" Error submitting income:", error);
    alert("Failed to process income.");
  }
});

// Fetch Category Summary
async function fetchCategorySummary() {
  try {
    const response = await fetch(`http://localhost:5000/category-summary/${user_id}`);
    const summary = await response.json();
    const table = document.getElementById("categorySummaryList");
    table.innerHTML = "";

    summary.forEach(row => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${row.category}</td>
        <td>₹${row.budget_amount}</td>
        <td>₹${row.spent_amount}</td>
      `;
      table.appendChild(tr);
    });
  } catch (error) {
    console.error(" Error fetching category summary:", error);
  }
}

// Budget Edit/Delete
function editBudget(budget_id, currentAmount) {
  const newAmount = prompt("Enter new budget amount:", currentAmount);
  if (newAmount !== null && !isNaN(newAmount)) {
    fetch(`http://localhost:5000/update-budget/${budget_id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amount: newAmount }),
    })
      .then(res => res.json())
      .then(data => {
        alert(data.message);
        fetchBudgets();
      });
  }
}

function deleteBudget(budget_id) {
  if (confirm("Are you sure you want to delete this budget?")) {
    fetch(`http://localhost:5000/delete-budget/${budget_id}`, {
      method: "DELETE",
    })
      .then(res => res.json())
      .then(data => {
        alert(data.message);
        fetchBudgets();
      });
  }
}

// Expense Edit/Delete
function editExpense(expense_id, currentAmount, currentDesc) {
  const newAmount = prompt("Enter new expense amount:", currentAmount);
  const newDesc = prompt("Update description:", currentDesc || "");

  if (newAmount !== null && !isNaN(newAmount)) {
    fetch(`http://localhost:5000/update-expense/${expense_id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amount: newAmount, description: newDesc }),
    })
      .then(res => res.json())
      .then(data => {
        alert(data.message);
        fetchExpenses();
        fetchGoals();
      });
  }
}

function deleteExpense(expense_id) {
  if (confirm("Are you sure you want to delete this expense?")) {
    fetch(`http://localhost:5000/delete-expense/${expense_id}`, {
      method: "DELETE",
    })
      .then(res => res.json())
      .then(data => {
        alert(data.message);
        fetchExpenses();
        fetchGoals();
      });
  }
}

// Load everything on page load
window.onload = () => {
  fetchBudgets();
  fetchExpenses();
  fetchGoals();
  fetchCategorySummary();
};
