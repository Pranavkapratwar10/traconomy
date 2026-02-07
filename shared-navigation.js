// Shared Navigation Functions for All Pages

// Sidebar Toggle Function
function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    const mainContent = document.querySelector('.main-content');
    const sidebarToggle = document.getElementById('sidebarToggle');
    const showSidebarBtn = document.getElementById('showSidebarBtn');
    const sidebarOverlay = document.getElementById('sidebarOverlay');
    
    const isCollapsed = sidebar.classList.contains('collapsed');
    
    sidebar.classList.toggle('collapsed');
    mainContent.classList.toggle('expanded');
    
    if (sidebarToggle) {
        sidebarToggle.classList.toggle('active');
    }
    
    // Show/hide the >> button
    if (showSidebarBtn) {
        if (isCollapsed) {
            showSidebarBtn.classList.remove('visible');
        } else {
            setTimeout(() => {
                showSidebarBtn.classList.add('visible');
            }, 100);
        }
    }
    
    // Only show overlay on mobile
    if (window.innerWidth <= 768) {
        sidebar.classList.toggle('show');
        if (sidebarOverlay) {
            sidebarOverlay.style.display = sidebar.classList.contains('show') ? 'block' : 'none';
            sidebarOverlay.style.opacity = sidebar.classList.contains('show') ? '1' : '0';
            sidebarOverlay.style.visibility = sidebar.classList.contains('show') ? 'visible' : 'hidden';
        }
    }
}

// Profile Toggle
function toggleProfile() {
    const dropdown = document.getElementById('profileDropdown');
    const overlay = document.getElementById('overlay');
    const profileMini = document.querySelector('.profile-mini');
    
    dropdown.classList.toggle('show');
    overlay.classList.toggle('show');
    profileMini.classList.toggle('active');
}

function closeProfile() {
    const dropdown = document.getElementById('profileDropdown');
    const overlay = document.getElementById('overlay');
    const profileMini = document.querySelector('.profile-mini');
    
    dropdown.classList.remove('show');
    overlay.classList.remove('show');
    profileMini.classList.remove('active');
}

// Navigation Functions
function navigateToDashboard() {
    window.location.href = `/welcome?userId=${currentUserId}`;
}

function startTracking() {
    window.location.href = `/analytics?userId=${currentUserId}`;
}

function viewReports() {
    window.location.href = `reports.html?userId=${currentUserId}`;
}

function navigateToReminders() {
    window.location.href = `reminders.html?userId=${currentUserId}`;
}

function setGoals() {
    window.location.href = `goals.html?userId=${currentUserId}`;
}

function openTools() {
    window.location.href = `tools.html?userId=${currentUserId}`;
}

// Logout Function
function logout() {
    if (confirm('Are you sure you want to logout?')) {
        localStorage.removeItem('userId');
        sessionStorage.clear();
        window.location.href = '/';
    }
}

// Initialize sidebar state on page load
window.addEventListener('DOMContentLoaded', function() {
    const sidebar = document.getElementById('sidebar');
    const showSidebarBtn = document.getElementById('showSidebarBtn');
    
    if (sidebar && sidebar.classList.contains('collapsed') && showSidebarBtn) {
        showSidebarBtn.classList.add('visible');
    }
    
    // Close sidebar when clicking overlay on mobile
    const sidebarOverlay = document.getElementById('sidebarOverlay');
    if (sidebarOverlay) {
        sidebarOverlay.addEventListener('click', function() {
            if (window.innerWidth <= 768) {
                toggleSidebar();
            }
        });
    }
    
    // Set active menu item based on current page
    setActiveMenuItem();
});

// Set active menu item based on current page
function setActiveMenuItem() {
    const currentPage = window.location.pathname;
    const menuItems = document.querySelectorAll('.menu-item');
    
    menuItems.forEach(item => {
        item.classList.remove('active');
        
        const itemText = item.querySelector('.menu-text')?.textContent.toLowerCase();
        
        if (currentPage.includes('welcome') && itemText === 'dashboard') {
            item.classList.add('active');
        } else if (currentPage.includes('analytics') && itemText === 'analytics') {
            item.classList.add('active');
        } else if (currentPage.includes('reports') && itemText === 'view reports') {
            item.classList.add('active');
        } else if (currentPage.includes('reminders') && itemText === 'reminders') {
            item.classList.add('active');
        } else if (currentPage.includes('goals') && itemText === 'set goals') {
            item.classList.add('active');
        } else if (currentPage.includes('tools') && itemText === 'financial tools') {
            item.classList.add('active');
        }
    });
}

// Apply theme from user settings
function applyThemeFromSettings(theme) {
    if (theme === 'dark') {
        document.body.classList.add('dark-theme');
        document.documentElement.setAttribute('data-theme', 'dark');
    } else {
        document.body.classList.remove('dark-theme');
        document.documentElement.setAttribute('data-theme', 'light');
    }
}
