/* JavaScript for FRC Team 9470 Website */

document.addEventListener("DOMContentLoaded", () => {
    // 1. Mobile Navigation Toggle
    const mobileToggle = document.querySelector(".mobile-nav-toggle");
    const navLinksContainer = document.querySelector(".nav-links");
    const navLinks = document.querySelectorAll(".nav-link");

    if (mobileToggle && navLinksContainer) {
        mobileToggle.addEventListener("click", () => {
            const isExpanded = mobileToggle.getAttribute("aria-expanded") === "true";
            mobileToggle.setAttribute("aria-expanded", !isExpanded);
            navLinksContainer.classList.toggle("active");
        });
    }

    // Close mobile nav when clicking a link
    navLinks.forEach(link => {
        link.addEventListener("click", () => {
            if (navLinksContainer.classList.contains("active")) {
                navLinksContainer.classList.remove("active");
                mobileToggle.setAttribute("aria-expanded", "false");
            }
        });
    });

    // 2. Active Link on Scroll (Scrollspy)
    const sections = document.querySelectorAll("section[id]");
    
    function scrollActive() {
        const scrollY = window.pageYOffset;

        sections.forEach(current => {
            const sectionHeight = current.offsetHeight;
            const sectionTop = current.offsetTop - 100; // Offset for sticky navbar
            const sectionId = current.getAttribute("id");
            const navLink = document.querySelector(`.nav-links a[href*=${sectionId}]`);

            if (navLink) {
                if (scrollY > sectionTop && scrollY <= sectionTop + sectionHeight) {
                    navLink.classList.add("active");
                } else {
                    navLink.classList.remove("active");
                }
            }
        });
    }

    window.addEventListener("scroll", scrollActive);

    // 3. Smooth Scroll for Navigation Links
    document.querySelectorAll('.nav-links a[href^="#"], .hero-cta-group a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();

            const targetId = this.getAttribute('href');
            if (targetId === '#') return;
            
            const targetElement = document.querySelector(targetId);

            if (targetElement) {
                const headerOffset = 80;
                const elementPosition = targetElement.getBoundingClientRect().top;
                const offsetPosition = elementPosition + window.pageYOffset - headerOffset;

                window.scrollTo({
                    top: offsetPosition,
                    behavior: 'smooth'
                });
            }
        });
    });

    // 4. Console greeting for visitors
    console.log(
        "%c🍞 FRC Team 5940 | BREAD Robotics 🍞",
        "color: #ffb000; font-family: sans-serif; font-size: 20px; font-weight: bold; text-shadow: 1px 1px 2px rgba(0,0,0,0.5);"
    );
    console.log("Systems operational. Great teams aren't born, they're Bread!");

    // 5. Google Auth State Initialization
    const savedUser = localStorage.getItem('user');
    if (savedUser) {
        try {
            updateAuthUI(JSON.parse(savedUser));
        } catch (e) {
            localStorage.removeItem('user');
            updateAuthUI(null);
        }
    } else {
        updateAuthUI(null);
    }

    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            localStorage.removeItem('user');
            updateAuthUI(null);
            window.location.reload();
        });
    }

    // 6. Custom Auth Portal Interactive Logic
    const tabLogin = document.getElementById('tab-login');
    const tabSignup = document.getElementById('tab-signup');
    const loginForm = document.getElementById('login-form');
    const signupForm = document.getElementById('signup-form');
    const loginError = document.getElementById('login-error');
    const signupError = document.getElementById('signup-error');

    if (tabLogin && tabSignup && loginForm && signupForm) {
        // Tab switching
        tabLogin.addEventListener('click', () => {
            tabLogin.classList.add('active');
            tabSignup.classList.remove('active');
            loginForm.style.display = 'flex';
            signupForm.style.display = 'none';
            if (loginError) loginError.style.display = 'none';
        });

        tabSignup.addEventListener('click', () => {
            tabSignup.classList.add('active');
            tabLogin.classList.remove('active');
            signupForm.style.display = 'flex';
            loginForm.style.display = 'none';
            if (signupError) signupError.style.display = 'none';
        });

        // Sign Up Form Submission
        signupForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const name = document.getElementById('signup-name').value.trim();
            const email = document.getElementById('signup-email').value.trim().toLowerCase();
            const password = document.getElementById('signup-password').value;

            if (!name || !email || !password) {
                showError(signupError, 'All fields are required.');
                return;
            }

            // Verify email format with standard email regex
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(email)) {
                showError(signupError, 'Please enter a valid email address.');
                return;
            }

            try {
                const response = await fetch('/api/signup', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ name, email, password })
                });
                const data = await response.json();

                if (!response.ok || !data.success) {
                    showError(signupError, data.error || 'Registration failed.');
                    return;
                }

                // Log user in automatically after sign up
                localStorage.setItem('user', JSON.stringify(data.user));
                updateAuthUI(data.user);
                signupForm.reset();
            } catch (err) {
                console.error("Signup error:", err);
                showError(signupError, 'Could not connect to the server. Please try again later.');
            }
        });

        // Sign In Form Submission
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('login-email').value.trim().toLowerCase();
            const password = document.getElementById('login-password').value;

            if (!email || !password) {
                showError(loginError, 'All fields are required.');
                return;
            }

            try {
                const response = await fetch('/api/login', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email, password })
                });
                const data = await response.json();

                if (!response.ok || !data.success) {
                    showError(loginError, data.error || 'Login failed.');
                    return;
                }

                // Log user in
                localStorage.setItem('user', JSON.stringify(data.user));
                updateAuthUI(data.user);
                loginForm.reset();
            } catch (err) {
                console.error("Login error:", err);
                showError(loginError, 'Could not connect to the server. Please try again later.');
            }
        });
    }

    function showError(element, message) {
        if (element) {
            element.textContent = message;
            element.style.display = 'block';
        }
    }
});

// --- Google Identity Services Callbacks ---
window.handleCredentialResponse = async function(response) {
    try {
        const payload = decodeJwt(response.credential);
        const email = payload.email.trim().toLowerCase();

        try {
            const apiResponse = await fetch('/api/google-login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email })
            });
            const data = await apiResponse.json();

            if (!apiResponse.ok || !data.success) {
                const loginError = document.getElementById('login-error');
                if (loginError) {
                    loginError.textContent = data.error || 'Google login verification failed.';
                    loginError.style.display = 'block';
                }
                return;
            }

            // Successfully authenticated, use the profile returned or from Google
            const user = {
                name: data.user.name,
                picture: payload.picture || data.user.picture, // prefer google's real profile picture if available
                email: data.user.email
            };
            localStorage.setItem('user', JSON.stringify(user));
            updateAuthUI(user);
        } catch (err) {
            console.error("Google API check error:", err);
            const loginError = document.getElementById('login-error');
            if (loginError) {
                loginError.textContent = 'Could not connect to server for verification.';
                loginError.style.display = 'block';
            }
        }
    } catch (e) {
        console.error("Error decoding Google credential:", e);
    }
};

function decodeJwt(token) {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(window.atob(base64).split('').map(function(c) {
        return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
    }).join(''));

    return JSON.parse(jsonPayload);
}

function updateAuthUI(user) {
    const authPortal = document.getElementById('auth-portal');
    const mainContent = document.getElementById('main-content');
    const userProfile = document.getElementById('user-profile');
    const userAvatar = document.getElementById('user-avatar');
    const userName = document.getElementById('user-name');

    if (user) {
        if (authPortal) authPortal.style.display = 'none';
        if (mainContent) mainContent.style.display = 'block';
        if (userProfile) userProfile.style.display = 'flex';
        if (userAvatar) userAvatar.src = user.picture;
        if (userName) userName.textContent = user.name;
    } else {
        if (authPortal) authPortal.style.display = 'flex';
        if (mainContent) mainContent.style.display = 'none';
        if (userProfile) userProfile.style.display = 'none';
    }
}
