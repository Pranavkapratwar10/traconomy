/* ============================================
   TRACKONOMY - GLOBAL NAVIGATION SYSTEM
   Unified navigation logic for all pages
   ============================================ */

// Global state
let sidebarCollapsed = false;
let currentUserId = null;

// Initialize on page load
document.addEventListener('DOMContentLoaded', function() {
    initializeNavigation();
    initializeProfile();
    initializeTheme();
    initializeMobileMenu();
});

/* === NAVIGATION INITIALIZATION === */
function initializeNavigation() {
    // Get user ID from URL
    const urlParams = new URLSearchParams(window.location.search);
    currentUserId = urlParams.get('userId');
    
    // Store in sessionStorage for navigation
    if (currentUserId) {
        sessionStorage.setItem('userId', currentUserId);
    } else {
        currentUserId = sessionStorage.getItem('userId');
    }
    
    // Set active menu item based on current page
    setActiveMenuItem();
    
    // Auto-collapse sidebar on mobile
    if (window.innerWidth <= 768) {
        collapseSidebar();
    }
}

/* === SIDEBAR TOGGLE === */
function toggleSidebar() {
    const sidebar = document.getElementById('appSidebar');
    const overlay = document.getElementById('appSidebarOverlay');
    
    if (!sidebar) return;
    
    sidebarCollapsed = !sidebarCollapsed;
    
    if (sidebarCollapsed) {
        sidebar.classList.add('collapsed');
        // Only show overlay on mobile
        if (window.innerWidth <= 768) {
            overlay.classList.remove('active');
        }
    } else {
        sidebar.classList.remove('collapsed');
        // Only show overlay on mobile
        if (window.innerWidth <= 768) {
            overlay.classList.add('active');
        }
    }
    
    // Save state
    localStorage.setItem('sidebarCollapsed', sidebarCollapsed);
}

function collapseSidebar() {
    const sidebar = document.getElementById('appSidebar');
    const overlay = document.getElementById('appSidebarOverlay');
    
    if (!sidebar) return;
    
    sidebarCollapsed = true;
    sidebar.classList.add('collapsed');
    // Only manage overlay on mobile
    if (window.innerWidth <= 768 && overlay) {
        overlay.classList.remove('active');
    }
}

function expandSidebar() {
    const sidebar = document.getElementById('appSidebar');
    const overlay = document.getElementById('appSidebarOverlay');
    
    if (!sidebar) return;
    
    sidebarCollapsed = false;
    sidebar.classList.remove('collapsed');
    // Only manage overlay on mobile
    if (window.innerWidth <= 768 && overlay) {
        overlay.classList.add('active');
    }
}

/* === NAVIGATION FUNCTIONS === */
function navigateTo(page) {
    const userId = currentUserId || sessionStorage.getItem('userId');
    
    const routes = {
        'dashboard': `/welcome?userId=${userId}`,
        'welcome': `/welcome?userId=${userId}`,
        'analytics': `/analytics?userId=${userId}`,
        'reports': `/reports?userId=${userId}`,
        'reminders': `/reminders?userId=${userId}`,
        'goals': `/goals?userId=${userId}`,
        'tools': `/tools?userId=${userId}`,
        'admin': '/admin.html'
    };
    
    if (routes[page]) {
        window.location.href = routes[page];
    }
}

// Specific navigation functions for backward compatibility
function navigateToDashboard() {
    navigateTo('dashboard');
}

function startTracking() {
    navigateTo('analytics');
}

function viewReports() {
    navigateTo('reports');
}

function navigateToReminders() {
    navigateTo('reminders');
}

function setGoals() {
    navigateTo('goals');
}

function openTools() {
    navigateTo('tools');
}

function goBack() {
    navigateTo('dashboard');
}

function goBackToDashboard() {
    navigateTo('dashboard');
}

/* === ACTIVE MENU ITEM === */
function setActiveMenuItem() {
    const currentPage = window.location.pathname.split('/').pop().split('.')[0];
    const menuItems = document.querySelectorAll('.app-menu-item');
    
    const pageMap = {
        'welcome': 0,
        'analytics': 1,
        'reports': 2,
        'reminders': 3,
        'goals': 4,
        'tools': 5,
        'admin': 6
    };
    
    const activeIndex = pageMap[currentPage];
    
    menuItems.forEach((item, index) => {
        if (index === activeIndex) {
            item.classList.add('active');
        } else {
            item.classList.remove('active');
        }
    });
}

/* === PROFILE DROPDOWN === */
function initializeProfile() {
    loadUserProfile();
}

function toggleProfile() {
    const dropdown = document.getElementById('profileDropdown') || document.getElementById('appProfileDropdown');
    const overlay = document.getElementById('overlay') || document.getElementById('appOverlay');
    
    if (!dropdown) return;
    
    const isVisible = dropdown.classList.contains('show');
    
    if (isVisible) {
        closeProfile();
    } else {
        dropdown.classList.add('show');
        if (overlay) overlay.classList.add('show');
    }
}

function closeProfile() {
    const dropdown = document.getElementById('profileDropdown') || document.getElementById('appProfileDropdown');
    const overlay = document.getElementById('overlay') || document.getElementById('appOverlay');
    
    if (dropdown) dropdown.classList.remove('show');
    if (overlay) overlay.classList.remove('show');
}

async function loadUserProfile() {
    const userId = currentUserId || sessionStorage.getItem('userId');
    if (!userId) return;
    
    try {
        const response = await fetch(`/api/user/${userId}`);
        if (!response.ok) throw new Error('Failed to load user');
        
        const user = await response.json();
        
        // Update profile display
        updateProfileDisplay(user);
    } catch (error) {
        console.error('Error loading profile:', error);
    }
}

function updateProfileDisplay(user) {
    // Get initials
    const initials = user.fullname
        .split(' ')
        .map(n => n[0])
        .join('')
        .toUpperCase()
        .substring(0, 2);
    
    // Update mini profile
    const miniInitials = document.getElementById('miniInitials');
    const miniName = document.getElementById('miniName');
    
    if (miniInitials) miniInitials.textContent = initials;
    if (miniName) miniName.textContent = user.fullname.split(' ')[0];
    
    // Update dropdown profile
    const avatarInitials = document.getElementById('avatarInitials');
    const userName = document.getElementById('userName');
    const userFullName = document.getElementById('userFullName');
    const userEmail = document.getElementById('userEmail');
    const userMobile = document.getElementById('userMobile');
    
    if (avatarInitials) avatarInitials.textContent = initials;
    if (userName) userName.textContent = user.fullname;
    if (userFullName) userFullName.textContent = user.fullname;
    if (userEmail) userEmail.textContent = user.email;
    if (userMobile) userMobile.textContent = user.mobile;
}

function logout() {
    // Clear session
    sessionStorage.clear();
    localStorage.removeItem('userId');
    
    // Show confirmation
    if (confirm('Are you sure you want to logout?')) {
        window.location.href = 'index.html';
    }
}

/* === THEME TOGGLE === */
function initializeTheme() {
    // Always start with light theme - dark mode only from settings
    const savedTheme = 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    
    // Update toggle button if exists
    updateThemeToggle(savedTheme);
}

function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    
    updateThemeToggle(newTheme);
}

function updateThemeToggle(theme) {
    const themeIcon = document.querySelector('.theme-icon');
    if (themeIcon) {
        themeIcon.textContent = theme === 'dark' ? '☀️' : '🌙';
    }
}

/* === MOBILE MENU === */
function initializeMobileMenu() {
    // Close sidebar when clicking overlay
    const overlay = document.getElementById('appSidebarOverlay');
    if (overlay) {
        overlay.addEventListener('click', collapseSidebar);
    }
    
    // Handle window resize
    window.addEventListener('resize', handleResize);
}

function handleResize() {
    if (window.innerWidth > 768 && sidebarCollapsed) {
        // Auto-expand on desktop
        expandSidebar();
    } else if (window.innerWidth <= 768 && !sidebarCollapsed) {
        // Auto-collapse on mobile
        collapseSidebar();
    }
}

/* === TOAST NOTIFICATIONS === */
function showToast(message, type = 'info', duration = 3000) {
    const toast = document.getElementById('toastNotification') || document.getElementById('appToast');
    if (!toast) return;
    
    const toastIcon = document.getElementById('toastIcon');
    const toastMessage = document.getElementById('toastMessage');
    
    // Set icon based on type
    const icons = {
        success: '✅',
        error: '❌',
        warning: '⚠️',
        info: 'ℹ️'
    };
    
    if (toastIcon) toastIcon.textContent = icons[type] || icons.info;
    if (toastMessage) toastMessage.textContent = message;
    
    // Show toast
    toast.classList.add('show');
    
    // Hide after duration
    setTimeout(() => {
        toast.classList.remove('show');
    }, duration);
}

/* === SETTINGS MODAL === */
function openSettings() {
    const modal = document.getElementById('settingsModal');
    if (modal) {
        modal.classList.add('show');
    }
}

function closeSettingsModal() {
    const modal = document.getElementById('settingsModal');
    if (modal) {
        modal.classList.remove('show');
    }
}

/* === UTILITY FUNCTIONS === */
function formatCurrency(amount, currency = 'USD') {
    const symbols = {
        'USD': '$',
        'INR': '₹',
        'EUR': '€',
        'GBP': '£',
        'JPY': '¥'
    };
    
    const symbol = symbols[currency] || '$';
    return `${symbol}${parseFloat(amount).toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    })}`;
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

function formatDateTime(dateString) {
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

/* === EXPORT FOR USE IN OTHER SCRIPTS === */
window.TracconomyNav = {
    navigateTo,
    navigateToDashboard,
    startTracking,
    viewReports,
    navigateToReminders,
    setGoals,
    openTools,
    goBack,
    toggleSidebar,
    toggleProfile,
    closeProfile,
    logout,
    toggleTheme,
    showToast,
    formatCurrency,
    formatDate,
    formatDateTime
};
