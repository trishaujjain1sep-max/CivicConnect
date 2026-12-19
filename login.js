document.addEventListener("DOMContentLoaded", () => {
    let currentRole = "citizen"; // "citizen" | "authority"
    let authMode = "login";      // "login" | "register"

    const roleTabs = document.querySelectorAll(".role-tab");
    const registerFields = document.getElementById("registerFields");
    const authTitle = document.getElementById("authTitle");
    const authSubtitle = document.getElementById("authSubtitle");
    const emailLabel = document.getElementById("emailLabel");
    const authEmail = document.getElementById("authEmail");
    const authPassword = document.getElementById("authPassword");
    const authSubmitBtn = document.getElementById("authSubmitBtn");
    const authSwitchRow = document.getElementById("authSwitchRow");
    const authError = document.getElementById("authError");

    function updateUI() {
        authError.textContent = "";
        if (currentRole === "authority") {
            authMode = "login";
            registerFields.style.display = "none";
            authSwitchRow.style.display = "none";
            authTitle.textContent = "Authority Portal";
            authSubtitle.textContent = "Sign in with official PCMC credentials to manage civic reports.";
            emailLabel.textContent = "Official Email / Department ID";
            authEmail.placeholder = "admin@pcmc.gov.in";
            authSubmitBtn.textContent = "Enter Authority Dashboard →";
        } else {
            authSwitchRow.style.display = "block";
            emailLabel.textContent = "Email Address";
            authEmail.placeholder = "trisha@example.com";

            if (authMode === "register") {
                registerFields.style.display = "block";
                authTitle.textContent = "Create Citizen Account";
                authSubtitle.textContent = "Join your neighbours in improving Pimpri-Chinchwad.";
                authSubmitBtn.textContent = "Create Account & Continue →";
                authSwitchRow.innerHTML = `Already have an account? <a href="#" id="toggleModeLink">Sign in</a>`;
            } else {
                registerFields.style.display = "none";
                authTitle.textContent = "Welcome back";
                authSubtitle.textContent = "Sign in to report issues and track your neighbourhood updates.";
                authSubmitBtn.textContent = "Sign In as Citizen →";
                authSwitchRow.innerHTML = `New to CivicConnect? <a href="#" id="toggleModeLink">Create a citizen account</a>`;
            }

            document.getElementById("toggleModeLink")?.addEventListener("click", (e) => {
                e.preventDefault();
                authMode = authMode === "login" ? "register" : "login";
                updateUI();
            });
        }
    }

    roleTabs.forEach(tab => {
        tab.addEventListener("click", () => {
            roleTabs.forEach(t => t.classList.remove("active"));
            tab.classList.add("active");
            currentRole = tab.dataset.role;
            updateUI();
        });
    });

    document.getElementById("togglePass").addEventListener("click", () => {
        authPassword.type = authPassword.type === "password" ? "text" : "password";
    });

    document.getElementById("authForm").addEventListener("submit", (e) => {
        e.preventDefault();
        const email = authEmail.value.trim();
        const password = authPassword.value.trim();

        if (!email || !password) {
            authError.textContent = "Please fill in all required fields.";
            return;
        }

        if (currentRole === "authority") {
            CivicStore.loginUser({
                name: "PCMC Civic Officer",
                email,
                role: "authority",
                neighbourhood: "Pimpri-Chinchwad Municipal Zone"
            });
            window.location.href = "authority.html";
            return;
        }

        if (authMode === "register") {
            const name = document.getElementById("fullName").value.trim();
            const neighbourhood = document.getElementById("neighbourhood").value;
            if (!name) {
                authError.textContent = "Please enter your full name.";
                return;
            }
            CivicStore.registerUser({ name, email, password, neighbourhood });
            window.location.href = "index.html";
        } else {
            const user = CivicStore.authenticateCitizen(email, password);
            if (!user) {
                authError.textContent = "Account not found. Try Demo Citizen or create an account below.";
                return;
            }
            window.location.href = "index.html";
        }
    });

    document.getElementById("demoCitizenBtn").addEventListener("click", () => {
        CivicStore.loginUser({
            name: "Trisha",
            email: "trisha@civicconnect.in",
            role: "citizen",
            neighbourhood: "Sant Tukaram Nagar, Pimpri"
        });
        window.location.href = "index.html";
    });

    document.getElementById("demoAdminBtn").addEventListener("click", () => {
        CivicStore.loginUser({
            name: "PCMC Civic Officer",
            email: "admin@pcmc.gov.in",
            role: "authority",
            neighbourhood: "Pimpri-Chinchwad Municipal Zone"
        });
        window.location.href = "authority.html";
    });

    updateUI();
});