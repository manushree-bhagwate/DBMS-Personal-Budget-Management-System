document.addEventListener("DOMContentLoaded", () => {
    console.log("Budget Manager Website Loaded");
    
    document.querySelector("form")?.addEventListener("submit", function(event) {
        event.preventDefault();
        alert("Login successful (Demo)");
    });
});
