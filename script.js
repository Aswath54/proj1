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
        "%c🤖 FRC Team 9470 | Ctrl-Alt-Defeat 🤖",
        "color: #ff3344; font-family: sans-serif; font-size: 20px; font-weight: bold; text-shadow: 1px 1px 2px rgba(0,0,0,0.5);"
    );
    console.log("Systems operational. Ready for action in 2026 REBUILT season!");
});
