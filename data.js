/* =========================================================
   CIVICCONNECT — SHARED DATA STORE (data.js)
   Single source of truth for Citizens & Authority Dashboard
========================================================= */

const CivicStore = (() => {
    const KEYS = {
        COMPLAINTS: "cc_complaints_v1",
        PLACES: "cc_places_v1",
        SAVED: "cc_saved_v1",
        USERS: "cc_users_v1",
        SESSION: "cc_session_v1"
    };

    // Initial development seed data (Sant Tukaram Nagar / Pimpri Colony, PCMC)
    const SEED_COMPLAINTS = [
        {
            id: "CC-2045",
            title: "Damaged road near main junction",
            category: "Damaged roads",
            description: "Large pothole and broken asphalt causing traffic congestion and posing a risk to two-wheelers.",
            location: "Sant Tukaram Nagar, Pimpri",
            date: "11 Dec 2026",
            status: "In Progress",
            department: "PCMC Road Maintenance Department",
            photo: "",
            mapCoords: { top: "32%", left: "28%" },
            timeline: [
                { status: "Submitted", date: "11 Dec 2026 · 09:30 AM", note: "Complaint registered by citizen." },
                { status: "In Progress", date: "12 Dec 2026 · 11:15 AM", note: "Assigned to PCMC Road Maintenance Department; site inspection completed." }
            ]
        },
        {
            id: "CC-2046",
            title: "Garbage accumulation near park",
            category: "Garbage accumulation",
            description: "Overflowing garbage bins beside the east gate attracting stray animals.",
            location: "Pimpri Colony",
            date: "10 Dec 2026",
            status: "Resolved",
            department: "PCMC Solid Waste Management",
            photo: "",
            mapCoords: { top: "64%", left: "68%" },
            timeline: [
                { status: "Submitted", date: "10 Dec 2026 · 08:15 AM", note: "Complaint registered by citizen." },
                { status: "In Progress", date: "10 Dec 2026 · 02:00 PM", note: "Sanitation crew dispatched." },
                { status: "Resolved", date: "11 Dec 2026 · 10:30 AM", note: "Area cleared and sanitized." }
            ]
        },
        {
            id: "CC-2047",
            title: "Water leakage on residential road",
            category: "Water leakage",
            description: "Continuous clean water leakage from underground supply pipe near Lane 4.",
            location: "Pimpri Market Road",
            date: "12 Dec 2026",
            status: "Submitted",
            department: "PCMC Water Supply Department",
            photo: "",
            mapCoords: { top: "52%", left: "50%" },
            timeline: [
                { status: "Submitted", date: "12 Dec 2026 · 04:45 PM", note: "Complaint registered and awaiting inspection." }
            ]
        }
    ];

    const SEED_PLACES = [
        {
            id: "PL-101",
            name: "Green Garden Park",
            category: "Parks and gardens",
            description: "Clean walking track, shaded seating, and children's play area maintained by local residents.",
            location: "Pimpri Colony, Pimpri-Chinchwad",
            hours: "6:00 AM - 9:00 PM",
            photo: "",
            addedBy: "Trisha",
            date: "09 Dec 2026",
            mapCoords: { top: "36%", left: "76%" }
        },
        {
            id: "PL-102",
            name: "Sant Tukaram Community Reading Room",
            category: "Community centres",
            description: "Quiet public study space with free Wi-Fi and competitive exam reference books.",
            location: "Sant Tukaram Nagar",
            hours: "8:00 AM - 8:00 PM",
            photo: "",
            addedBy: "Trisha",
            date: "07 Dec 2026",
            mapCoords: { top: "70%", left: "34%" }
        }
    ];

    const DEFAULT_USERS = [
        {
            name: "Trisha",
            email: "trisha@civicconnect.in",
            password: "1234",
            role: "citizen",
            neighbourhood: "Sant Tukaram Nagar, Pimpri"
        }
    ];

    function init() {
        if (!localStorage.getItem(KEYS.COMPLAINTS)) {
            localStorage.setItem(KEYS.COMPLAINTS, JSON.stringify(SEED_COMPLAINTS));
        }
        if (!localStorage.getItem(KEYS.PLACES)) {
            localStorage.setItem(KEYS.PLACES, JSON.stringify(SEED_PLACES));
        }
        if (!localStorage.getItem(KEYS.SAVED)) {
            localStorage.setItem(KEYS.SAVED, JSON.stringify(["CC-2045", "PL-101"]));
        }
        if (!localStorage.getItem(KEYS.USERS)) {
            localStorage.setItem(KEYS.USERS, JSON.stringify(DEFAULT_USERS));
        }
    }

    function formatToday() {
        return new Date().toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    }

    function formatNow() {
        const time = new Date().toLocaleTimeString("en-US", {
            hour: "2-digit",
            minute: "2-digit"
        });
        return `${formatToday()} · ${time}`;
    }

    // Complaints API
    function getComplaints() {
        init();
        return JSON.parse(localStorage.getItem(KEYS.COMPLAINTS));
    }

    function getComplaintById(id) {
        return getComplaints().find(c => c.id === id) || getComplaints()[0];
    }

    function addComplaint({ title, category, description, location, photo }) {
        const list = getComplaints();
        const nextNum = 2045 + list.length;
        const id = `CC-${nextNum}`;
        const deptMap = {
            "Potholes": "PCMC Road Maintenance Department",
            "Damaged roads": "PCMC Road Maintenance Department",
            "Garbage accumulation": "PCMC Solid Waste Management",
            "Water leakage": "PCMC Water Supply Department",
            "Drainage problems": "PCMC Drainage & Sewerage Dept",
            "Broken streetlights": "PCMC Electrical Department",
            "Public infrastructure damage": "PCMC Civic Works Department",
            "Other civic issues": "PCMC General Civic Cell"
        };

        const newItem = {
            id,
            title,
            category,
            description,
            location,
            date: formatToday(),
            status: "Submitted",
            department: deptMap[category] || "PCMC Civic Works Department",
            photo: photo || "",
            mapCoords: {
                top: `${Math.floor(25 + Math.random() * 50)}%`,
                left: `${Math.floor(22 + Math.random() * 55)}%`
            },
            timeline: [
                { status: "Submitted", date: formatNow(), note: "Complaint registered by citizen." }
            ]
        };

        list.unshift(newItem);
        localStorage.setItem(KEYS.COMPLAINTS, JSON.stringify(list));
        return newItem;
    }

    function updateComplaintStatus(id, newStatus, authorityNote) {
        const list = getComplaints();
        const target = list.find(c => c.id === id);
        if (!target) return null;

        target.status = newStatus;
        target.timeline.push({
            status: newStatus,
            date: formatNow(),
            note: authorityNote || `Status updated to ${newStatus} by Authority.`
        });

        localStorage.setItem(KEYS.COMPLAINTS, JSON.stringify(list));
        return target;
    }

    // Places ("Add Something Good") API
    function getPlaces() {
        init();
        return JSON.parse(localStorage.getItem(KEYS.PLACES));
    }

    function addPlace({ name, category, description, location, hours, photo }) {
        const list = getPlaces();
        const newPlace = {
            id: `PL-${101 + list.length}`,
            name,
            category,
            description,
            location,
            hours: hours || "Open All Day",
            photo: photo || "",
            addedBy: "Trisha",
            date: formatToday(),
            mapCoords: {
                top: `${Math.floor(25 + Math.random() * 50)}%`,
                left: `${Math.floor(22 + Math.random() * 55)}%`
            }
        };

        list.unshift(newPlace);
        localStorage.setItem(KEYS.PLACES, JSON.stringify(list));
        return newPlace;
    }

    // Saved / Bookmarks API
    function getSavedIds() {
        init();
        return JSON.parse(localStorage.getItem(KEYS.SAVED));
    }

    function isSaved(itemId) {
        return getSavedIds().includes(itemId);
    }

    function toggleSaved(itemId) {
        let saved = getSavedIds();
        if (saved.includes(itemId)) {
            saved = saved.filter(id => id !== itemId);
        } else {
            saved.push(itemId);
        }
        localStorage.setItem(KEYS.SAVED, JSON.stringify(saved));
        return saved.includes(itemId);
    }

    // Authentication & Session API
    function getUsers() {
        init();
        return JSON.parse(localStorage.getItem(KEYS.USERS));
    }

    function loginUser(userObj) {
        localStorage.setItem(KEYS.SESSION, JSON.stringify(userObj));
        return userObj;
    }

    function registerUser({ name, email, password, neighbourhood }) {
        const users = getUsers();
        const newUser = { name, email, password, role: "citizen", neighbourhood };
        const existingIndex = users.findIndex(u => u.email.toLowerCase() === email.toLowerCase());
        if (existingIndex >= 0) {
            users[existingIndex] = newUser;
        } else {
            users.push(newUser);
        }
        localStorage.setItem(KEYS.USERS, JSON.stringify(users));
        return loginUser(newUser);
    }

    function authenticateCitizen(email, password) {
        const users = getUsers();
        const found = users.find(
            u => u.email.toLowerCase() === email.toLowerCase() && u.password === password
        );
        return found ? loginUser(found) : null;
    }

    function getCurrentUser() {
        return JSON.parse(localStorage.getItem(KEYS.SESSION) || "null");
    }

    function requireAuth(expectedRole) {
        const user = getCurrentUser();
        if (!user) {
            window.location.replace("login.html");
            return null;
        }
        if (expectedRole && user.role !== expectedRole) {
            window.location.replace(user.role === "authority" ? "authority.html" : "index.html");
            return null;
        }
        return user;
    }

    function logoutUser() {
        localStorage.removeItem(KEYS.SESSION);
        window.location.replace("login.html");
    }

    return {
        getComplaints,
        getComplaintById,
        addComplaint,
        updateComplaintStatus,
        getPlaces,
        addPlace,
        getSavedIds,
        isSaved,
        toggleSaved,
        loginUser,
        registerUser,
        authenticateCitizen,
        getCurrentUser,
        requireAuth,
        logoutUser
    };
})();