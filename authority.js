// Restrict access to signed-in Authority accounts
CivicStore.requireAuth("authority");

document.addEventListener("DOMContentLoaded", () => {
    const statTotal = document.getElementById("statTotal");
    const statSubmitted = document.getElementById("statSubmitted");
    const statInProgress = document.getElementById("statInProgress");
    const statResolved = document.getElementById("statResolved");
    const categoryBars = document.getElementById("categoryBars");
    const categoryTotalLabel = document.getElementById("categoryTotalLabel");

    const tabComplaintsCount = document.getElementById("tabComplaintsCount");
    const tabPlacesCount = document.getElementById("tabPlacesCount");
    const tabButtons = document.querySelectorAll("[data-tab-btn]");
    const panelComplaints = document.getElementById("panelComplaints");
    const panelContributions = document.getElementById("panelContributions");

    const navOverview = document.getElementById("navOverview");
    const navComplaints = document.getElementById("navComplaints");
    const navContributions = document.getElementById("navContributions");

    const searchInput = document.getElementById("searchInput");
    const filterCategory = document.getElementById("filterCategory");
    const filterStatus = document.getElementById("filterStatus");
    const clearFiltersBtn = document.getElementById("clearFiltersBtn");
    const filteredCountLabel = document.getElementById("filteredCountLabel");
    const tableBody = document.getElementById("complaintsTableBody");
    const contributionsGrid = document.getElementById("contributionsGrid");

    // Modal elements
    const reviewModal = document.getElementById("reviewModal");
    const closeReviewModal = document.getElementById("closeReviewModal");
    const cancelReviewBtn = document.getElementById("cancelReviewBtn");
    const modalComplaintId = document.getElementById("modalComplaintId");
    const modalStatusBadge = document.getElementById("modalStatusBadge");
    const modalTitle = document.getElementById("modalTitle");
    const modalCategory = document.getElementById("modalCategory");
    const modalLocation = document.getElementById("modalLocation");
    const modalDate = document.getElementById("modalDate");
    const modalDept = document.getElementById("modalDept");
    const modalDescription = document.getElementById("modalDescription");
    const modalPhotoWrap = document.getElementById("modalPhotoWrap");
    const modalTimeline = document.getElementById("modalTimeline");
    const statusUpdateForm = document.getElementById("statusUpdateForm");
    const updateStatusSelect = document.getElementById("updateStatusSelect");
    const updateNoteInput = document.getElementById("updateNoteInput");
    const quickResolveBtn = document.getElementById("quickResolveBtn");
    const adminToast = document.getElementById("adminToast");

    let activeComplaintId = null;
    let toastTimer = null;

    function statusClass(status) {
        if (status === "Resolved") return "status resolved";
        if (status === "In Progress") return "status progress";
        return "status pending";
    }

    function showToast(message) {
        adminToast.textContent = message;
        adminToast.classList.add("show");
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => adminToast.classList.remove("show"), 2800);
    }

    function setActiveTab(tabName) {
        const isComplaints = tabName === "complaints";
        panelComplaints.classList.toggle("hidden", !isComplaints);
        panelContributions.classList.toggle("hidden", isComplaints);

        tabButtons.forEach(btn => {
            const active = btn.dataset.tabBtn === tabName;
            btn.classList.toggle("active", active);
            btn.setAttribute("aria-selected", String(active));
        });

        navOverview.classList.remove("active");
        navComplaints.classList.toggle("active", isComplaints);
        navContributions.classList.toggle("active", !isComplaints);
    }

    // Overview KPIs + Category Distribution
    function renderOverview(complaints, places) {
        const submitted = complaints.filter(c => c.status === "Submitted").length;
        const inProgress = complaints.filter(c => c.status === "In Progress").length;
        const resolved = complaints.filter(c => c.status === "Resolved").length;

        statTotal.textContent = complaints.length;
        statSubmitted.textContent = submitted;
        statInProgress.textContent = inProgress;
        statResolved.textContent = resolved;
        tabComplaintsCount.textContent = complaints.length;
        tabPlacesCount.textContent = places.length;
        categoryTotalLabel.textContent = `● ${complaints.length} REPORT${complaints.length === 1 ? "" : "S"}`;

        categoryBars.innerHTML = "";
        const counts = {};
        complaints.forEach(c => {
            counts[c.category] = (counts[c.category] || 0) + 1;
        });

        const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
        if (entries.length === 0) {
            const empty = document.createElement("p");
            empty.className = "empty-cell";
            empty.textContent = "No complaints registered yet.";
            categoryBars.appendChild(empty);
            return;
        }

        const total = complaints.length || 1;
        entries.forEach(([category, count], index) => {
            const pct = Math.round((count / total) * 100);

            const row = document.createElement("div");
            row.className = "bar-row";

            const labelLine = document.createElement("div");
            labelLine.className = "bar-label-line";

            const nameSpan = document.createElement("span");
            nameSpan.textContent = category;

            const valueSpan = document.createElement("span");
            valueSpan.textContent = `${count} (${pct}%)`;

            labelLine.append(nameSpan, valueSpan);

            const track = document.createElement("div");
            track.className = "bar-track";

            const fill = document.createElement("div");
            fill.className = index % 2 === 1 ? "bar-fill accent" : "bar-fill";
            fill.style.width = `${pct}%`;

            track.appendChild(fill);
            row.append(labelLine, track);
            categoryBars.appendChild(row);
        });
    }

    // Complaints Table with Search & Filters
    function renderTable() {
        const complaints = CivicStore.getComplaints();
        const query = searchInput.value.trim().toLowerCase();
        const selectedCat = filterCategory.value;
        const selectedStatus = filterStatus.value;

        const filtered = complaints.filter(item => {
            const matchesQuery =
                !query ||
                item.id.toLowerCase().includes(query) ||
                item.title.toLowerCase().includes(query);
            const matchesCat = selectedCat === "All" || item.category === selectedCat;
            const matchesStatus = selectedStatus === "All" || item.status === selectedStatus;
            return matchesQuery && matchesCat && matchesStatus;
        });

        filteredCountLabel.textContent = `Showing ${filtered.length} of ${complaints.length} complaint${complaints.length === 1 ? "" : "s"}`;
        tableBody.innerHTML = "";

        if (filtered.length === 0) {
            const tr = document.createElement("tr");
            const td = document.createElement("td");
            td.colSpan = 7;
            td.className = "empty-cell";
            td.textContent = "No complaints match your current search and filters.";
            tr.appendChild(td);
            tableBody.appendChild(tr);
            return;
        }

        filtered.forEach(item => {
            const tr = document.createElement("tr");

            // ID
            const tdId = document.createElement("td");
            const idBadge = document.createElement("span");
            idBadge.className = "id-pill";
            idBadge.textContent = item.id;
            tdId.appendChild(idBadge);

            // Title + dept
            const tdTitle = document.createElement("td");
            const titleSpan = document.createElement("span");
            titleSpan.className = "issue-cell-title";
            titleSpan.textContent = item.title;
            const deptSpan = document.createElement("span");
            deptSpan.className = "issue-cell-sub";
            deptSpan.textContent = item.department || "PCMC Civic Works Department";
            tdTitle.append(titleSpan, deptSpan);

            // Category
            const tdCat = document.createElement("td");
            const catBadge = document.createElement("span");
            catBadge.className = "category";
            catBadge.textContent = item.category;
            tdCat.appendChild(catBadge);

            // Location
            const tdLoc = document.createElement("td");
            tdLoc.textContent = item.location;

            // Date
            const tdDate = document.createElement("td");
            tdDate.textContent = item.date;

            // Status
            const tdStatus = document.createElement("td");
            const statusBadge = document.createElement("span");
            statusBadge.className = statusClass(item.status);
            statusBadge.textContent = item.status;
            tdStatus.appendChild(statusBadge);

            // Actions
            const tdActions = document.createElement("td");
            const actionsWrap = document.createElement("div");
            actionsWrap.className = "row-actions";

            const reviewBtn = document.createElement("button");
            reviewBtn.type = "button";
            reviewBtn.className = "tbl-btn";
            reviewBtn.textContent = "Review";
            reviewBtn.addEventListener("click", () => openReviewModal(item.id));
            actionsWrap.appendChild(reviewBtn);

            if (item.status !== "Resolved") {
                const resolveBtn = document.createElement("button");
                resolveBtn.type = "button";
                resolveBtn.className = "tbl-btn resolve";
                resolveBtn.textContent = "Resolve";
                resolveBtn.addEventListener("click", () => {
                    CivicStore.updateComplaintStatus(
                        item.id,
                        "Resolved",
                        "Issue marked as resolved from Authority Dashboard."
                    );
                    refreshAll();
                    showToast(`✓ ${item.id} marked as Resolved`);
                });
                actionsWrap.appendChild(resolveBtn);
            }

            tdActions.appendChild(actionsWrap);
            tr.append(tdId, tdTitle, tdCat, tdLoc, tdDate, tdStatus, tdActions);
            tableBody.appendChild(tr);
        });
    }

    // Citizen Contributions Grid
    function renderContributions(places) {
        contributionsGrid.innerHTML = "";

        if (places.length === 0) {
            const empty = document.createElement("p");
            empty.className = "empty-cell";
            empty.textContent = "No citizen contributions submitted yet.";
            contributionsGrid.appendChild(empty);
            return;
        }

        places.forEach(place => {
            const card = document.createElement("article");
            card.className = "report-card";

            const imageBox = document.createElement("div");
            imageBox.className = "report-image garbage-image";
            if (place.photo && place.photo.startsWith("data:image/")) {
                const img = document.createElement("img");
                img.src = place.photo;
                img.alt = place.name;
                img.className = "contrib-photo";
                imageBox.appendChild(img);
            } else {
                imageBox.textContent = "🌳";
            }

            const info = document.createElement("div");
            info.className = "report-info";

            const top = document.createElement("div");
            top.className = "report-top";

            const cat = document.createElement("span");
            cat.className = "category";
            cat.textContent = place.category;

            const idSpan = document.createElement("span");
            idSpan.className = "id-pill";
            idSpan.textContent = place.id;

            top.append(cat, idSpan);

            const h4 = document.createElement("h4");
            h4.textContent = place.name;

            const desc = document.createElement("p");
            desc.textContent = place.description;

            const meta = document.createElement("p");
            meta.className = "contrib-meta-row";
            meta.textContent = `📍 ${place.location} · 🕒 ${place.hours || "Open All Day"}`;

            const footer = document.createElement("small");
            footer.textContent = `Shared by ${place.addedBy || "Citizen"} on ${place.date}`;

            info.append(top, h4, desc, meta, footer);
            card.append(imageBox, info);
            contributionsGrid.appendChild(card);
        });
    }

    // Modal Open / Populate / Close
    function populateModal(item) {
        modalComplaintId.textContent = item.id;
        modalStatusBadge.className = statusClass(item.status);
        modalStatusBadge.textContent = item.status;
        modalTitle.textContent = item.title;
        modalCategory.textContent = item.category;
        modalLocation.textContent = item.location;
        modalDate.textContent = item.date;
        modalDept.textContent = item.department || "PCMC Civic Works Department";
        modalDescription.textContent = item.description;
        updateStatusSelect.value = item.status;
        updateNoteInput.value = "";
        quickResolveBtn.classList.toggle("hidden", item.status === "Resolved");

        modalPhotoWrap.innerHTML = "";
        if (item.photo && item.photo.startsWith("data:image/")) {
            const img = document.createElement("img");
            img.src = item.photo;
            img.alt = item.title;
            modalPhotoWrap.appendChild(img);
        } else {
            const placeholder = document.createElement("span");
            placeholder.textContent = "No photo attached to this report";
            modalPhotoWrap.appendChild(placeholder);
        }

        modalTimeline.innerHTML = "";
        const timeline = Array.isArray(item.timeline) ? item.timeline : [];
        timeline.forEach(entry => {
            const li = document.createElement("li");

            const top = document.createElement("div");
            top.className = "timeline-top";

            const strong = document.createElement("strong");
            strong.textContent = entry.status;

            const small = document.createElement("small");
            small.textContent = entry.date;

            top.append(strong, small);

            const note = document.createElement("p");
            note.textContent = entry.note;

            li.append(top, note);
            modalTimeline.appendChild(li);
        });
    }

    function openReviewModal(id) {
        const item = CivicStore.getComplaintById(id);
        if (!item) return;
        activeComplaintId = item.id;
        populateModal(item);
        reviewModal.classList.remove("hidden");
    }

    function closeModal() {
        reviewModal.classList.add("hidden");
        activeComplaintId = null;
    }

    function refreshAll() {
        const complaints = CivicStore.getComplaints();
        const places = CivicStore.getPlaces();
        renderOverview(complaints, places);
        renderTable();
        renderContributions(places);
    }

    // Event Listeners
    tabButtons.forEach(btn => {
        btn.addEventListener("click", () => setActiveTab(btn.dataset.tabBtn));
    });

    navOverview.addEventListener("click", () => {
        navOverview.classList.add("active");
        navComplaints.classList.remove("active");
        navContributions.classList.remove("active");
    });

    navComplaints.addEventListener("click", () => setActiveTab("complaints"));
    navContributions.addEventListener("click", () => setActiveTab("contributions"));

    searchInput.addEventListener("input", renderTable);
    filterCategory.addEventListener("change", renderTable);
    filterStatus.addEventListener("change", renderTable);

    clearFiltersBtn.addEventListener("click", () => {
        searchInput.value = "";
        filterCategory.value = "All";
        filterStatus.value = "All";
        renderTable();
    });

    closeReviewModal.addEventListener("click", closeModal);
    cancelReviewBtn.addEventListener("click", closeModal);
    reviewModal.addEventListener("click", (e) => {
        if (e.target === reviewModal) closeModal();
    });
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && !reviewModal.classList.contains("hidden")) {
            closeModal();
        }
    });

    // Save Status Update from Modal
    statusUpdateForm.addEventListener("submit", (e) => {
        e.preventDefault();
        if (!activeComplaintId) return;

        const newStatus = updateStatusSelect.value;
        const note = updateNoteInput.value.trim();
        const updated = CivicStore.updateComplaintStatus(activeComplaintId, newStatus, note);
        if (!updated) return;

        refreshAll();
        populateModal(updated);
        showToast(`Saved: ${updated.id} → ${updated.status}`);
    });

    // Quick Resolve inside Modal
    quickResolveBtn.addEventListener("click", () => {
        if (!activeComplaintId) return;
        const note = updateNoteInput.value.trim() || "Issue marked as resolved by Authority.";
        const updated = CivicStore.updateComplaintStatus(activeComplaintId, "Resolved", note);
        if (!updated) return;

        refreshAll();
        populateModal(updated);
        showToast(`✓ ${updated.id} marked as Resolved`);
    });

    refreshAll();
});