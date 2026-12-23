document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("issueReportForm");
    if (!form) return;

    const titleInput = document.getElementById("issueTitle");
    const categorySelect = document.getElementById("issueCategory");
    const locationInput = document.getElementById("issueLocation");
    const descriptionInput = document.getElementById("issueDescription");
    const photoInput = document.getElementById("issuePhoto");
    const fileBox = document.getElementById("issueFileBox");
    const photoHint = document.getElementById("issuePhotoHint");
    const photoPreview = document.getElementById("photoPreviewBox");
    const mapPreview = document.getElementById("mapPreviewBox");
    const errorEl = document.getElementById("reportError");

    const successBanner = document.getElementById("submissionSuccess");
    const complaintIdOut = document.getElementById("complaintIdOut");
    const complaintDeptOut = document.getElementById("complaintDeptOut");
    const complaintDateOut = document.getElementById("complaintDateOut");
    const viewIssueLink = document.getElementById("viewIssueLink");

    const defaultHint = "JPG or PNG — preview appears in Photo Preview on the right";
    let uploadedPhotoData = "";

    const categoryIcons = {
        "Potholes": "🕳️",
        "Garbage accumulation": "🗑️",
        "Water leakage": "💧",
        "Damaged roads": "🚧",
        "Drainage problems": "🌊",
        "Broken streetlights": "💡",
        "Public infrastructure damage": "🏗️",
        "Other civic issues": "📝"
    };

    // Update live map preview card using safe DOM nodes
    function updateMapPreview() {
        const loc = locationInput.value.trim();
        const cat = categorySelect.value;
        mapPreview.innerHTML = "";

        if (!loc) {
            const placeholder = document.createElement("span");
            placeholder.className = "preview-placeholder";
            placeholder.textContent = "Map Preview — enter a location to pin it";
            mapPreview.appendChild(placeholder);
            return;
        }

        const card = document.createElement("div");
        card.className = "map-preview-content";

        const pin = document.createElement("span");
        pin.className = "map-preview-pin";
        pin.textContent = categoryIcons[cat] || "📍";

        const label = document.createElement("strong");
        label.textContent = loc;

        const sub = document.createElement("small");
        sub.className = "map-preview-sub";
        sub.textContent = `${cat} · Will be pinned on Digital Twin`;

        card.append(pin, label, sub);
        mapPreview.appendChild(card);
    }

    function resetPhotoUI() {
        uploadedPhotoData = "";
        photoPreview.innerHTML = "";
        const placeholder = document.createElement("span");
        placeholder.className = "preview-placeholder";
        placeholder.textContent = "Image will appear here";
        photoPreview.appendChild(placeholder);
        photoPreview.classList.remove("has-preview");
        fileBox.classList.remove("has-file");
        photoHint.textContent = defaultHint;
    }

    locationInput.addEventListener("input", updateMapPreview);
    categorySelect.addEventListener("change", updateMapPreview);

    // Highlighted Choose File live preview
    photoInput.addEventListener("change", (e) => {
        const file = e.target.files[0];
        errorEl.textContent = "";

        if (!file) {
            resetPhotoUI();
            return;
        }

        if (!file.type.startsWith("image/")) {
            photoInput.value = "";
            resetPhotoUI();
            errorEl.textContent = "Please select a valid image file (JPG, PNG, or WebP).";
            return;
        }

        const reader = new FileReader();
        reader.onload = (ev) => {
            uploadedPhotoData = ev.target.result;
            photoPreview.innerHTML = "";
            const img = document.createElement("img");
            img.src = uploadedPhotoData;
            img.alt = "Uploaded issue preview";
            photoPreview.appendChild(img);
            photoPreview.classList.add("has-preview");

            photoHint.textContent = `Selected: ${file.name}`;
            fileBox.classList.add("has-file");
        };
        reader.readAsDataURL(file);
    });

    // Validate & Save via CivicStore
    form.addEventListener("submit", (e) => {
        e.preventDefault();
        errorEl.textContent = "";

        const title = titleInput.value.trim();
        const category = categorySelect.value;
        const location = locationInput.value.trim();
        const description = descriptionInput.value.trim();

        if (!title || !location || !description) {
            errorEl.textContent = "Please fill in the issue title, location, and description.";
            return;
        }

        let created;
        try {
            created = CivicStore.addComplaint({
                title,
                category,
                description,
                location,
                photo: uploadedPhotoData
            });
        } catch (err) {
            // Browser localStorage limit hit on very large images
            created = CivicStore.addComplaint({
                title,
                category,
                description,
                location,
                photo: ""
            });
            errorEl.textContent = "Report saved, but the image was too large for local storage. Try a smaller photo next time.";
        }

        complaintIdOut.textContent = created.id;
        complaintDeptOut.textContent = created.department;
        complaintDateOut.textContent = created.date;
        viewIssueLink.href = `issue.html?id=${encodeURIComponent(created.id)}`;
        successBanner.classList.remove("hidden");
        successBanner.scrollIntoView({ behavior: "smooth", block: "start" });

        form.reset();
        resetPhotoUI();
        updateMapPreview();
    });
});