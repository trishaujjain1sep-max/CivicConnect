document.addEventListener("DOMContentLoaded", () => {
    const twinMap = document.getElementById("twinMap");
    const mapStage = document.getElementById("mapStage");
    const pinsLayer = document.getElementById("pinsLayer");
    if (!twinMap || !mapStage || !pinsLayer) return;

    const authorityBackBtn = document.getElementById("authorityBackBtn");
    const resetAllBtn = document.getElementById("resetAllBtn");
    const filterType = document.getElementById("filterType");
    const filterCategory = document.getElementById("filterCategory");
    const filterStatus = document.getElementById("filterStatus");
    const visibleCountLabel = document.getElementById("visibleCountLabel");

    const summaryActive = document.getElementById("summaryActive");
    const summaryResolved = document.getElementById("summaryResolved");
    const summaryPlaces = document.getElementById("summaryPlaces");

    const zoomInBtn = document.getElementById("zoomInBtn");
    const zoomOutBtn = document.getElementById("zoomOutBtn");
    const zoomResetBtn = document.getElementById("zoomResetBtn");
    const zoomLevelLabel = document.getElementById("zoomLevelLabel");
    const emptyMapNote = document.getElementById("emptyMapNote");

    const mapPopup = document.getElementById("mapPopup");
    const popupCloseBtn = document.getElementById("popupCloseBtn");
    const popupBadgeRow = document.getElementById("popupBadgeRow");
    const popupPhotoWrap = document.getElementById("popupPhotoWrap");
    const popupTitle = document.getElementById("popupTitle");
    const popupDesc = document.getElementById("popupDesc");
    const popupMeta = document.getElementById("popupMeta");
    const popupDetailsLink = document.getElementById("popupDetailsLink");
    const popupSaveBtn = document.getElementById("popupSaveBtn");
    const legendButtons = document.querySelectorAll(".legend-item");

    // Show quick return button for Authority officers
    const currentUser = CivicStore.getCurrentUser();
    if (currentUser && currentUser.role === "authority") {
        authorityBackBtn.classList.remove("hidden");
    }

    // Visual mapping per category
    const complaintVisuals = {
        "Potholes": { icon: "🕳️", pinClass: "pin-road", legendGroup: "roads" },
        "Damaged roads": { icon: "🚧", pinClass: "pin-road", legendGroup: "roads" },
        "Garbage accumulation": { icon: "🗑️", pinClass: "pin-waste", legendGroup: "waste" },
        "Water leakage": { icon: "💧", pinClass: "pin-water", legendGroup: "water" },
        "Drainage problems": { icon: "🌊", pinClass: "pin-water", legendGroup: "water" },
        "Broken streetlights": { icon: "💡", pinClass: "pin-light", legendGroup: "light" },
        "Public infrastructure damage": { icon: "🏗️", pinClass: "pin-infra", legendGroup: "infra" },
        "Other civic issues": { icon: "📝", pinClass: "pin-infra", legendGroup: "infra" }
    };

    const placeIcons = {
        "Parks and gardens": "🌳",
        "Local shops": "🛍️",
        "Restaurants and cafés": "☕",
        "Community centres": "🏛️",
        "Public facilities": "🏢",
        "Interesting neighbourhood locations": "📍",
        "Community events and activities": "🎉"
    };

    let activeLegendGroup = null;
    let selectedMarkerId = null;
    let currentItems = [];

    // Pan & zoom state
    let zoom = 1;
    let panX = 0;
    let panY = 0;
    let isDragging = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let originPanX = 0;
    let originPanY = 0;

    function applyTransform() {
        const maxPanX = Math.max(0, (twinMap.clientWidth * (zoom - 1)) / 2);
        const maxPanY = Math.max(0, (twinMap.clientHeight * (zoom - 1)) / 2);
        panX = Math.min(maxPanX, Math.max(-maxPanX, panX));
        panY = Math.min(maxPanY, Math.max(-maxPanY, panY));

        mapStage.style.transform = `translate(${panX}px, ${panY}px) scale(${zoom})`;
        zoomLevelLabel.textContent = `${Math.round(zoom * 100)}%`;
        twinMap.classList.toggle("can-pan", zoom > 1);
    }

    function setZoom(nextZoom) {
        zoom = Math.min(2.2, Math.max(1, Number(nextZoom.toFixed(2))));
        if (zoom === 1) {
            panX = 0;
            panY = 0;
        }
        applyTransform();
    }

    function statusClass(status) {
        if (status === "Resolved") return "status resolved";
        if (status === "In Progress") return "status progress";
        return "status pending";
    }

    function statusDotClass(status) {
        if (status === "Resolved") return "pin-status-dot resolved";
        if (status === "In Progress") return "pin-status-dot progress";
        return "pin-status-dot submitted";
    }

    function safeCoords(item, index) {
        if (item.mapCoords && item.mapCoords.top && item.mapCoords.left) {
            return item.mapCoords;
        }
        const slots = [
            { top: "30%", left: "32%" },
            { top: "55%", left: "54%" },
            { top: "40%", left: "72%" },
            { top: "68%", left: "38%" },
            { top: "26%", left: "58%" }
        ];
        return slots[index % slots.length];
    }

    function buildCombinedItems() {
        const complaints = CivicStore.getComplaints().map((c, idx) => {
            const visual = complaintVisuals[c.category] || {
                icon: "📝",
                pinClass: "pin-infra",
                legendGroup: "infra"
            };
            return {
                kind: "complaint",
                id: c.id,
                title: c.title,
                category: c.category,
                description: c.description,
                location: c.location,
                status: c.status,
                date: c.date,
                department: c.department,
                photo: c.photo || "",
                icon: visual.icon,
                pinClass: visual.pinClass,
                legendGroup: visual.legendGroup,
                coords: safeCoords(c, idx)
            };
        });

        const places = CivicStore.getPlaces().map((p, idx) => ({
            kind: "place",
            id: p.id,
            title: p.name,
            category: p.category,
            description: p.description,
            location: p.location,
            hours: p.hours || "Open All Day",
            addedBy: p.addedBy || "Citizen",
            date: p.date,
            photo: p.photo || "",
            icon: placeIcons[p.category] || "🌳",
            pinClass: "pin-place",
            legendGroup: "place",
            coords: safeCoords(p, idx + complaints.length)
        }));

        return { complaints, places, all: [...complaints, ...places] };
    }

    function renderSummary(complaints, places) {
        const activeCount = complaints.filter(c => c.status !== "Resolved").length;
        const resolvedCount = complaints.filter(c => c.status === "Resolved").length;
        summaryActive.textContent = activeCount;
        summaryResolved.textContent = resolvedCount;
        summaryPlaces.textContent = places.length;
    }

    function matchesFilters(item) {
        const selectedType = filterType.value;
        const selectedCat = filterCategory.value;
        const selectedStatus = filterStatus.value;

        if (activeLegendGroup && item.legendGroup !== activeLegendGroup) return false;
        if (selectedType !== "all" && item.kind !== selectedType) return false;
        if (selectedCat !== "All" && item.category !== selectedCat) return false;

        if (selectedStatus !== "All") {
            if (item.kind !== "complaint") return false;
            if (item.status !== selectedStatus) return false;
        }
        return true;
    }

    function updateSaveButton(itemId) {
        const saved = CivicStore.isSaved(itemId);
        popupSaveBtn.classList.toggle("saved", saved);
        popupSaveBtn.textContent = saved ? "❤️ Saved" : "🤍 Save";
    }

    function openPopup(item) {
        selectedMarkerId = item.id;

        // Highlight active pin
        pinsLayer.querySelectorAll(".map-pin").forEach(btn => {
            btn.classList.toggle("selected", btn.dataset.markerId === item.id);
        });

        // Badges row
        popupBadgeRow.innerHTML = "";
        const idBadge = document.createElement("span");
        idBadge.className = "popup-id-pill";
        idBadge.textContent = item.id;
        popupBadgeRow.appendChild(idBadge);

        const catBadge = document.createElement("span");
        catBadge.className = "category";
        catBadge.textContent = item.category;
        popupBadgeRow.appendChild(catBadge);

        if (item.kind === "complaint") {
            const statusBadge = document.createElement("span");
            statusBadge.className = statusClass(item.status);
            statusBadge.textContent = item.status;
            popupBadgeRow.appendChild(statusBadge);
        } else {
            const placeBadge = document.createElement("span");
            placeBadge.className = "status resolved";
            placeBadge.textContent = "Community Place";
            popupBadgeRow.appendChild(placeBadge);
        }

        // Photo
        popupPhotoWrap.innerHTML = "";
        if (item.photo && item.photo.startsWith("data:image/")) {
            const img = document.createElement("img");
            img.src = item.photo;
            img.alt = item.title;
            popupPhotoWrap.appendChild(img);
            popupPhotoWrap.classList.remove("hidden");
        } else {
            popupPhotoWrap.classList.add("hidden");
        }

        popupTitle.textContent = item.title;
        popupDesc.textContent = item.description;

        if (item.kind === "complaint") {
            popupMeta.textContent = `📍 ${item.location} · ${item.date}`;
            popupDetailsLink.href = `issue.html?id=${encodeURIComponent(item.id)}`;
            popupDetailsLink.classList.remove("hidden");
        } else {
            popupMeta.textContent = `📍 ${item.location} · 🕒 ${item.hours}`;
            popupDetailsLink.classList.add("hidden");
        }

        updateSaveButton(item.id);
        mapPopup.classList.remove("hidden");
    }

    function closePopup() {
        selectedMarkerId = null;
        mapPopup.classList.add("hidden");
        pinsLayer.querySelectorAll(".map-pin").forEach(btn => btn.classList.remove("selected"));
    }

    function renderMap() {
        const { complaints, places, all } = buildCombinedItems();
        currentItems = all;
        renderSummary(complaints, places);

        filterStatus.disabled = filterType.value === "place";
        if (filterStatus.disabled) filterStatus.value = "All";

        const visibleItems = all.filter(matchesFilters);
        visibleCountLabel.textContent = `${visibleItems.length} marker${visibleItems.length === 1 ? "" : "s"} shown`;
        emptyMapNote.classList.toggle("hidden", visibleItems.length > 0);

        pinsLayer.innerHTML = "";

        visibleItems.forEach(item => {
            const pin = document.createElement("button");
            pin.type = "button";
            pin.className = `map-pin ${item.pinClass}`;
            if (item.kind === "complaint" && item.status === "Resolved") {
                pin.classList.add("is-resolved");
            }
            if (selectedMarkerId === item.id) {
                pin.classList.add("selected");
            }

            pin.style.top = item.coords.top;
            pin.style.left = item.coords.left;
            pin.dataset.markerId = item.id;
            pin.title = `${item.title} (${item.category})`;
            pin.setAttribute("aria-label", `${item.title}, ${item.category}, ${item.location}`);
            pin.textContent = item.icon;

            if (item.kind === "complaint") {
                const dot = document.createElement("span");
                dot.className = statusDotClass(item.status);
                pin.appendChild(dot);
            }

            pin.addEventListener("click", (e) => {
                e.stopPropagation();
                openPopup(item);
            });

            pinsLayer.appendChild(pin);
        });

        // Keep popup synced or close if filtered out
        if (selectedMarkerId) {
            const stillVisible = visibleItems.find(item => item.id === selectedMarkerId);
            if (stillVisible) {
                openPopup(stillVisible);
            } else {
                closePopup();
            }
        }
    }

    function resetAll() {
        activeLegendGroup = null;
        filterType.value = "all";
        filterCategory.value = "All";
        filterStatus.value = "All";
        legendButtons.forEach(btn => btn.classList.remove("active"));
        closePopup();
        setZoom(1);
        renderMap();
    }

    // Filter events
    filterType.addEventListener("change", () => {
        activeLegendGroup = null;
        legendButtons.forEach(btn => btn.classList.remove("active"));
        renderMap();
    });

    filterCategory.addEventListener("change", () => {
        activeLegendGroup = null;
        legendButtons.forEach(btn => btn.classList.remove("active"));
        renderMap();
    });

    filterStatus.addEventListener("change", renderMap);
    resetAllBtn.addEventListener("click", resetAll);

    // Legend toggle filter
    legendButtons.forEach(btn => {
        btn.addEventListener("click", () => {
            const group = btn.dataset.legendType;
            if (activeLegendGroup === group) {
                activeLegendGroup = null;
                btn.classList.remove("active");
            } else {
                activeLegendGroup = group;
                filterType.value = "all";
                filterCategory.value = "All";
                legendButtons.forEach(b => b.classList.remove("active"));
                btn.classList.add("active");
            }
            renderMap();
        });
    });

    // Popup events
    popupCloseBtn.addEventListener("click", closePopup);
    popupSaveBtn.addEventListener("click", () => {
        if (!selectedMarkerId) return;
        CivicStore.toggleSaved(selectedMarkerId);
        updateSaveButton(selectedMarkerId);
    });

    // Zoom controls
    zoomInBtn.addEventListener("click", () => setZoom(zoom + 0.25));
    zoomOutBtn.addEventListener("click", () => setZoom(zoom - 0.25));
    zoomResetBtn.addEventListener("click", () => setZoom(1));

    // Drag-to-pan support when zoomed in
    twinMap.addEventListener("pointerdown", (e) => {
        if (zoom <= 1) return;
        if (
            e.target.closest(".map-pin") ||
            e.target.closest(".map-floating-card") ||
            e.target.closest(".map-zoom-controls") ||
            e.target.closest(".map-popup")
        ) {
            return;
        }
        isDragging = true;
        dragStartX = e.clientX;
        dragStartY = e.clientY;
        originPanX = panX;
        originPanY = panY;
        twinMap.classList.add("is-dragging");
        twinMap.setPointerCapture(e.pointerId);
    });

    twinMap.addEventListener("pointermove", (e) => {
        if (!isDragging) return;
        panX = originPanX + (e.clientX - dragStartX);
        panY = originPanY + (e.clientY - dragStartY);
        applyTransform();
    });

    function endDrag(e) {
        if (!isDragging) return;
        isDragging = false;
        twinMap.classList.remove("is-dragging");
        if (e && twinMap.hasPointerCapture(e.pointerId)) {
            twinMap.releasePointerCapture(e.pointerId);
        }
    }

    twinMap.addEventListener("pointerup", endDrag);
    twinMap.addEventListener("pointercancel", endDrag);

    // Sync live if another tab updates complaints or places
    window.addEventListener("storage", renderMap);

    applyTransform();
    renderMap();
});