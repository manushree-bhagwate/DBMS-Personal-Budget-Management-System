document.getElementById("signupForm").addEventListener("submit", async function (event) {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;
    const age = document.getElementById("age").value;
    const phone_no = document.getElementById("phone_no").value;

    try {
        const response = await fetch("http://localhost:5000/signup", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password, age, phone_no })
        });

        const data = await response.json();
        alert(data.message);

        if (response.ok) {
            localStorage.setItem("user_id", data.user_id);
            window.location.href = "dashboard.html";
        }
    } catch (error) {
        console.error("Error:", error);
        alert("Failed to connect to server.");
    }
});
