document.addEventListener("DOMContentLoaded", () => {
    // 1. Dynamic time-based greeting (Home page)
    const greetingEl = document.querySelector(".topbar h2");
    if (greetingEl && greetingEl.textContent.includes("Good")) {
        const hour = new Date().getHours();
        if (hour < 12) greetingEl.textContent = "Good morning! ☀️";
        else if (hour < 17) greetingEl.textContent = "Good afternoon! 🌤️";
        else greetingEl.textContent = "Good evening! 👋";
    }

    // 2. Home page button navigation
    document.getElementById("reportBtn")?.addEventListener("click", () => {
        window.location.href = "problem.html";
    });
    document.getElementById("mapBtn")?.addEventListener("click", () => {
        window.location.href = "map.html";
    });
    document.getElementById("addPlaceBtn")?.addEventListener("click", () => {
        window.location.href = "community.html";
    });

    // Make report cards clickable -> open issue.html
    document.querySelectorAll(".report-card").forEach(card => {
        card.style.cursor = "pointer";
        card.addEventListener("click", () => {
            window.location.href = "issue.html";
        });
    });

    // 3. Load any newly submitted reports onto index.html
    const reportsGrid = document.querySelector(".reports-grid");
    const totalReportsEl = document.getElementById("totalReports");

    if (reportsGrid) {
        const savedReports = JSON.parse(localStorage.getItem("civicReports") || "[]");
        const iconMap = {
            "Pothole": { icon: "🛣️", cls: "road-image" },
            "Road Damage": { icon: "🚧", cls: "road-image" },
            "Garbage Overflow": { icon: "🗑️", cls: "garbage-image" },
            "Water Leakage": { icon: "💧", cls: "water-image" },
            "Broken Streetlight": { icon: "💡", cls: "road-image" }
        };

        savedReports.forEach(report => {
            const style = iconMap[report.category] || { icon: "📝", cls: "road-image" };
            const article = document.createElement("article");
            article.className = "report-card";
            article.style.cursor = "pointer";
            article.innerHTML = `
                <div class="report-image ${style.cls}">
                    ${report.photo ? `<img src="${report.photo}" alt="Issue photo" style="width:100%;height:100%;object-fit:cover;">` : style.icon}
                </div>
                <div class="report-info">
                    <div class="report-top">
                        <span class="category">${report.category}</span>
                        <span class="status pending">Submitted</span>
                    </div>
                    <h4>${report.description.slice(0, 48)}${report.description.length > 48 ? "..." : ""}</h4>
                    <p>📍 ${report.location}</p>
                    <small>Reported just now</small>
                </div>
            `;
            article.addEventListener("click", () => window.location.href = "issue.html");
            reportsGrid.prepend(article);
        });

        if (savedReports.length > 0 && totalReportsEl) {
            totalReportsEl.textContent = 128 + savedReports.length;
        }
    }

    // 4. Report Issue Page (problem.html) logic
    const issueForm = document.getElementById("issueReportForm");
    if (issueForm) {
        const photoInput = document.getElementById("issuePhoto");
        const photoPreview = document.getElementById("photoPreviewBox");
        const locationInput = document.getElementById("issueLocation");
        const mapPreview = document.getElementById("mapPreviewBox");
        let uploadedPhotoData = "";

        // Live photo preview
        photoInput.addEventListener("change", (e) => {
            const file = e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = (ev) => {
                uploadedPhotoData = ev.target.result;
                photoPreview.innerHTML = `<img src="${uploadedPhotoData}" alt="Preview">`;
            };
            reader.readAsDataURL(file);
        });

        // Live location label in map preview
        locationInput.addEventListener("input", () => {
            const val = locationInput.value.trim();
            mapPreview.innerHTML = val
                ? `<span>📍 <strong>${val}</strong><br><small>Pinned on Digital Twin</small></span>`
                : `<span>Map Preview</span>`;
        });

        // Submit form -> save & redirect to Home
        issueForm.addEventListener("submit", (e) => {
            e.preventDefault();
            const newReport = {
                category: document.getElementById("issueCategory").value,
                location: locationInput.value.trim(),
                description: document.getElementById("issueDescription").value.trim(),
                photo: uploadedPhotoData
            };

            const saved = JSON.parse(localStorage.getItem("civicReports") || "[]");
            saved.push(newReport);
            localStorage.setItem("civicReports", JSON.stringify(saved));

            alert("✅ Report submitted successfully!");
            window.location.href = "index.html";
        });
    }
});