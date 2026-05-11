/**
 * AwareGpt 1.0 - About Page Logic
 * Handles sidebar transitions and staggered entrance animations.
 */

document.addEventListener('DOMContentLoaded', () => {
    // --- Element Selectors ---
    const sidebar = document.getElementById('sidebar');
    const menuBtn = document.getElementById('menuBtn');
    const overlay = document.getElementById('sidebarOverlay');
    const infoCards = document.querySelectorAll('.info-card');
    const navItems = document.querySelectorAll('.nav-item');

    // --- 1. Sidebar Toggle Logic ---
    const toggleMenu = () => {
        const isActive = sidebar.classList.toggle('active');
        
        // Show/Hide overlay with a slight fade
        if (isActive) {
            overlay.style.display = 'block';
            document.body.style.overflow = 'hidden'; // Prevent scrolling when menu is open
        } else {
            overlay.style.display = 'none';
            document.body.style.overflow = '';
        }
    };

    // Event Listeners for Menu
    menuBtn.addEventListener('click', toggleMenu);
    overlay.addEventListener('click', toggleMenu);

    // --- 2. Staggered Card Entrance Animation ---
    // This adds the 'show' class to each card with a delay for a "wave" effect
    const animateCards = () => {
        infoCards.forEach((card, index) => {
            setTimeout(() => {
                card.classList.add('show');
            }, 150 * (index + 1)); // 150ms stagger
        });
    };

    // Run animation on load
    animateCards();

    // --- 3. Navigation Feedback ---
    // Adds a slight scale effect when clicking nav items before redirecting
    navItems.forEach(item => {
        item.addEventListener('click', function(e) {
            // Optional: Add a transition delay if you want to see an animation
            this.style.transform = 'scale(0.95)';
        });
    });

    // --- 4. Logout Logic ---
    const logoutBtn = document.querySelector('.logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            const confirmLogout = confirm("Are you sure you want to end your session?");
            if (confirmLogout) {
                // Smooth fade out before redirect
                document.body.style.opacity = '0';
                document.body.style.transition = 'opacity 0.5s ease';
                setTimeout(() => {
                    window.location.href = 'index.html'; // Adjust to your login page
                }, 500);
            }
        });
    }

    // --- 5. Escape Key Support ---
    // Closes the sidebar if the 'Escape' key is pressed
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && sidebar.classList.contains('active')) {
            toggleMenu();
        }
    });
});