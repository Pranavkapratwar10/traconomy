// Get user data from URL parameters or localStorage
function getUserData() {
    const urlParams = new URLSearchParams(window.location.search);
    const userId = urlParams.get('userId');
    
    console.log('getUserData called, userId from URL:', userId);
    
    if (userId) {
        // Fetch user data from server
        fetchUserData(userId);
    } else {
        console.log('No userId found, redirecting to home');
        // Redirect to home if no user ID
        window.location.href = '/';
    }
}

// Sidebar Toggle Function
function toggleSidebar() {
    const sidebar = document.getElementById('dashboardSidebar');
    const mainContent = document.querySelector('.dashboard-main-content');
    const toggleIcon = document.getElementById('toggleIcon');
    
    sidebar.classList.toggle('collapsed');
    
    // Update toggle icon
    if (sidebar.classList.contains('collapsed')) {
        toggleIcon.textContent = '»';
    } else {
        toggleIcon.textContent = '«';
    }
}

// Navigation Functions
function navigateToDashboard() {
    // Already on dashboard, just reload or scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Generic navigation function
function navigateTo(page) {
    const userId = currentUserId || sessionStorage.getItem('userId');
    
    const routes = {
        'dashboard': `welcome.html?userId=${userId}`,
        'welcome': `welcome.html?userId=${userId}`,
        'analytics': `analytics.html?userId=${userId}`,
        'reports': `reports.html?userId=${userId}`,
        'reminders': `reminders.html?userId=${userId}`,
        'goals': `goals.html?userId=${userId}`,
        'tools': `tools.html?userId=${userId}`
    };
    
    if (routes[page]) {
        window.location.href = routes[page];
    }
}

// Fetch user data from server
async function fetchUserData(userId) {
    try {
        console.log('Fetching user data for userId:', userId);
        
        const response = await fetch(`/api/user/${userId}`);
        console.log('User data response status:', response.status);
        
        if (response.ok) {
            const userData = await response.json();
            console.log('User data received:', userData);
            displayUserData(userData);
        } else {
            console.error('Failed to fetch user data, status:', response.status);
            window.location.href = '/';
        }
    } catch (error) {
        console.error('Error fetching user data:', error);
        window.location.href = '/';
    }
}

// Display user data on the page
function displayUserData(user) {
    // Store user ID for transactions
    currentUserId = user.id;
    console.log('User ID set to:', currentUserId);
    
    // Store user settings
    currentUserSettings = {
        theme: user.theme || 'light',
        currency: user.currency || 'USD',
        currency_symbol: user.currency_symbol || '$'
    };
    
    // Apply theme
    applyTheme(currentUserSettings.theme);
    
    // Set user name and initials
    const firstName = user.fullname.split(' ')[0];
    const initials = user.fullname.split(' ').map(name => name.charAt(0)).join('').toUpperCase();
    
    // Update mini profile in header
    document.getElementById('miniName').textContent = firstName;
    document.getElementById('miniInitials').textContent = initials;
    
    // Update dropdown profile
    document.getElementById('userName').textContent = firstName;
    document.getElementById('avatarInitials').textContent = initials;
    
    // Update welcome section
    document.getElementById('welcomeName').textContent = firstName;
    
    // Set profile information
    document.getElementById('userFullName').textContent = user.fullname;
    document.getElementById('userEmail').textContent = user.email;
    document.getElementById('userMobile').textContent = user.mobile;
    
    // Format and set member since date
    const memberDate = new Date(user.created_at);
    const formattedDate = memberDate.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
    document.getElementById('memberSince').textContent = formattedDate;
    
    // Generate random avatar color based on user name
    generateAvatarColor(user.fullname);
    
    // Update all currency displays with user's currency
    updateAllCurrencyDisplays();
    
    // Load and display dashboard data with currency
    loadDashboardData();
}

// Generate unique avatar color based on user name
function generateAvatarColor(name) {
    const colors = [
        'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
        'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
        'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
        'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
        'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)',
        'linear-gradient(135deg, #ff9a9e 0%, #fecfef 100%)',
        'linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)'
    ];
    
    // Simple hash function to get consistent color for same name
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
        hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    
    const colorIndex = Math.abs(hash) % colors.length;
    const selectedColor = colors[colorIndex];
    
    // Apply to both mini avatar and dropdown avatar
    document.getElementById('miniAvatar').style.background = selectedColor;
    document.getElementById('avatarCircle').style.background = selectedColor;
}

// Profile dropdown functions
function toggleProfile() {
    const dropdown = document.getElementById('profileDropdown');
    const overlay = document.getElementById('overlay');
    const profileMini = document.querySelector('.profile-mini');
    
    const isOpen = dropdown.classList.contains('show');
    
    if (isOpen) {
        closeProfile();
    } else {
        dropdown.classList.add('show');
        overlay.classList.add('show');
        profileMini.classList.add('active');
    }
}

function closeProfile() {
    const dropdown = document.getElementById('profileDropdown');
    const overlay = document.getElementById('overlay');
    const profileMini = document.querySelector('.profile-mini');
    
    dropdown.classList.remove('show');
    overlay.classList.remove('show');
    profileMini.classList.remove('active');
}

// Sidebar menu functionality
function initializeSidebar() {
    const menuItems = document.querySelectorAll('.menu-item');
    
    menuItems.forEach(item => {
        item.addEventListener('click', function() {
            // Remove active class from all items
            menuItems.forEach(i => i.classList.remove('active'));
            // Add active class to clicked item
            this.classList.add('active');
        });
    });
}

// Toggle sidebar
function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebarOverlay');
    const toggleBtn = document.getElementById('sidebarToggle');
    
    sidebar.classList.toggle('collapsed');
    overlay.classList.toggle('show');
    toggleBtn.classList.toggle('hidden');
}

// Action button functions
function startTracking() {
    window.location.href = `/analytics?userId=${currentUserId}`;
}

function viewReports() {
    console.log('Navigating to reports with userId:', currentUserId);
    if (!currentUserId) {
        showToastNotification('Please refresh the page and try again', 'error');
        return;
    }
    window.location.href = `/reports?userId=${currentUserId}`;
}

function addTransaction() {
    openTransactionModal();
}

function openTools() {
    window.location.href = `tools.html?userId=${currentUserId}`;
}

function setGoals() {
    window.location.href = `goals.html?userId=${currentUserId}`;
}

function navigateToReminders() {
    console.log('=== NAVIGATE TO REMINDERS CALLED ===');
    console.log('Current userId:', currentUserId);
    console.log('Building URL: reminders.html?userId=' + currentUserId);
    
    if (!currentUserId) {
        console.error('No userId available!');
        showToastNotification('Please refresh the page and try again', 'error');
        return;
    }
    
    const targetUrl = `reminders.html?userId=${currentUserId}`;
    console.log('Navigating to:', targetUrl);
    window.location.href = targetUrl;
}

function openSettings() {
    const modal = document.getElementById('settingsModal');
    if (modal) {
        modal.classList.add('show');
    }
}

// Transaction Modal Functions
let currentTransactionType = 'saving';
let currentUserId = null;
let currentUserSettings = {
    theme: 'light',
    currency: 'USD',
    currency_symbol: '$'
};
let customCategories = { saving: [], expense: [] };

// Currency symbols mapping
const currencySymbols = {
    'USD': '$',
    'INR': '₹',
    'EUR': '€',
    'GBP': '£',
    'JPY': '¥',
    'CAD': 'C$',
    'AUD': 'A$'
};

function openTransactionModal() {
    const modal = document.getElementById('transactionModal');
    modal.classList.add('show');
    
    // Set current date and time automatically
    setCurrentDateTime();
    
    // Reset form
    document.getElementById('transactionForm').reset();
    document.getElementById('amount').value = '0.00';
    setTransactionType('saving');
    
    // Set current date and time again after reset
    setCurrentDateTime();
    
    // Load custom categories
    loadCustomCategories();
}

function setCurrentDateTime() {
    const now = new Date();
    // Format for datetime-local input (YYYY-MM-DDTHH:MM)
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    
    const datetimeString = `${year}-${month}-${day}T${hours}:${minutes}`;
    document.getElementById('datetime').value = datetimeString;
}

function closeTransactionModal() {
    const modal = document.getElementById('transactionModal');
    modal.classList.remove('show');
    
    // Clear any messages
    const messageElement = document.getElementById('transactionMessage');
    messageElement.style.display = 'none';
    messageElement.className = 'transaction-message';
}

function setTransactionType(type) {
    currentTransactionType = type;
    
    // Update button states
    document.querySelectorAll('.type-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    
    document.querySelector(`.type-btn.${type}`).classList.add('active');
    
    // Show/hide appropriate categories
    const savingCategories = document.getElementById('savingCategories');
    const expenseCategories = document.getElementById('expenseCategories');
    const categorySelect = document.getElementById('category');
    
    if (type === 'saving') {
        savingCategories.style.display = 'block';
        expenseCategories.style.display = 'none';
    } else if (type === 'expense') {
        savingCategories.style.display = 'none';
        expenseCategories.style.display = 'block';
    }
    
    // Reset category selection
    categorySelect.value = '';
    
    // Update custom categories display
    updateCustomCategoriesDisplay();
}

function increaseAmount() {
    const amountInput = document.getElementById('amount');
    const currentValue = parseFloat(amountInput.value) || 0;
    amountInput.value = (currentValue + 1).toFixed(2);
}

function decreaseAmount() {
    const amountInput = document.getElementById('amount');
    const currentValue = parseFloat(amountInput.value) || 0;
    if (currentValue > 0) {
        amountInput.value = (currentValue - 1).toFixed(2);
    }
}

function showTransactionMessage(message, type) {
    const messageElement = document.getElementById('transactionMessage');
    messageElement.textContent = message;
    messageElement.className = `transaction-message ${type}`;
    messageElement.style.display = 'block';
    
    // Scroll message into view
    messageElement.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    
    // Also show toast notification for better visibility
    showToastNotification(message, type);
    
    // Auto hide after 5 seconds for success, 8 seconds for error
    const hideDelay = type === 'success' ? 5000 : 8000;
    setTimeout(() => {
        messageElement.style.display = 'none';
    }, hideDelay);
}

// Toast notification function
function showToastNotification(message, type) {
    const toast = document.getElementById('toastNotification');
    const icon = document.getElementById('toastIcon');
    const messageEl = document.getElementById('toastMessage');
    
    // Set content
    messageEl.textContent = message;
    
    // Set icon based on type
    if (type === 'success') {
        icon.textContent = '✅';
        toast.className = 'toast-notification success';
    } else if (type === 'error') {
        icon.textContent = '❌';
        toast.className = 'toast-notification error';
    } else if (type === 'info') {
        icon.textContent = 'ℹ️';
        toast.className = 'toast-notification info';
    }
    
    // Show toast
    toast.classList.add('show');
    
    // Hide after 4 seconds
    setTimeout(() => {
        toast.classList.remove('show');
    }, 4000);
}

// Submit transaction form
async function submitTransaction(formData) {
    try {
        console.log('Submitting transaction:', formData);
        
        const response = await fetch('/api/transactions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(formData)
        });
        
        console.log('Response status:', response.status);
        
        const result = await response.json();
        console.log('Response data:', result);
        
        if (response.ok) {
            // Check if there are linked goals for this category
            if (formData.type === 'saving') {
                try {
                    const goalsResponse = await fetch(`/api/goals/${currentUserId}/category/${encodeURIComponent(formData.category)}`);
                    if (goalsResponse.ok) {
                        const goalsData = await goalsResponse.json();
                        if (goalsData.goals && goalsData.goals.length > 0) {
                            const goalTitles = goalsData.goals.map(g => g.title).join(', ');
                            showTransactionMessage(`✅ Transaction added successfully! 🎉\n💰 Linked goal(s) updated: ${goalTitles}`, 'success');
                        } else {
                            showTransactionMessage('✅ Transaction added successfully! 🎉', 'success');
                        }
                    } else {
                        showTransactionMessage('✅ Transaction added successfully! 🎉', 'success');
                    }
                } catch (err) {
                    showTransactionMessage('✅ Transaction added successfully! 🎉', 'success');
                }
            } else {
                showTransactionMessage('✅ Transaction added successfully! 🎉', 'success');
            }
            
            // Add visual feedback
            const saveBtn = document.getElementById('saveTransactionBtn');
            const originalText = saveBtn.textContent;
            saveBtn.textContent = '✅ Saved!';
            saveBtn.style.background = '#4caf50';
            
            // Reset form
            document.getElementById('transactionForm').reset();
            document.getElementById('amount').value = '0.00';
            setTransactionType('saving');
            setCurrentDateTime();
            loadCustomCategories();
            
            // Reset button after delay
            setTimeout(() => {
                saveBtn.textContent = originalText;
                saveBtn.style.background = '';
            }, 2000);
            
            // Close modal after 3 seconds
            setTimeout(() => {
                closeTransactionModal();
                // Refresh dashboard data
                loadDashboardData();
            }, 3000);
        } else {
            showTransactionMessage(result.error || 'Failed to add transaction', 'error');
        }
    } catch (error) {
        console.error('Transaction error:', error);
        showTransactionMessage('Network error. Please try again.', 'error');
    }
}

function navigateToAnalytics() {
    window.location.href = `/analytics?userId=${currentUserId}`;
}

// Initialize transaction form
function initializeTransactionForm() {
    const form = document.getElementById('transactionForm');
    const saveBtn = document.getElementById('saveTransactionBtn');
    
    // Add click handler to save button as backup
    saveBtn.addEventListener('click', function(e) {
        console.log('Save button clicked');
        if (e.target.type === 'submit') {
            // Let form submission handle it
            return;
        }
        e.preventDefault();
        handleFormSubmission();
    });
    
    form.addEventListener('submit', function(e) {
        console.log('Form submit event triggered');
        e.preventDefault();
        handleFormSubmission();
    });
}

function handleFormSubmission() {
    console.log('Handling form submission, currentUserId:', currentUserId);
    
    // Check if user is logged in
    if (!currentUserId) {
        showTransactionMessage('User not found. Please refresh the page.', 'error');
        return;
    }
    
    const formData = {
        userId: currentUserId,
        type: currentTransactionType,
        amount: parseFloat(document.getElementById('amount').value),
        category: document.getElementById('category').value,
        description: document.getElementById('description').value.trim(),
        datetime: document.getElementById('datetime').value
    };
    
    console.log('Form data:', formData);
    
    // Validation
    if (!formData.amount || formData.amount <= 0) {
        showTransactionMessage('Please enter a valid amount', 'error');
        return;
    }
    
    if (!formData.category) {
        showTransactionMessage('Please select a category', 'error');
        return;
    }
    
    if (!formData.datetime) {
        showTransactionMessage('Please select a date and time', 'error');
        return;
    }
    
    submitTransaction(formData);
}

// Custom Category Functions
let deletedDefaultCategories = { saving: [], expense: [] };

async function loadCustomCategories() {
    try {
        // Load custom categories
        const response = await fetch(`/api/categories/${currentUserId}`);
        if (response.ok) {
            const data = await response.json();
            customCategories = data.categories || { saving: [], expense: [] };
        }
        
        // Load deleted default categories
        const deletedResponse = await fetch(`/api/categories/${currentUserId}/deleted-defaults`);
        if (deletedResponse.ok) {
            const deletedData = await deletedResponse.json();
            deletedDefaultCategories = deletedData.deletedDefaults || { saving: [], expense: [] };
        }
        
        updateCustomCategoriesDisplay();
    } catch (error) {
        console.error('Error loading custom categories:', error);
    }
}

function updateCustomCategoriesDisplay() {
    const categorySelect = document.getElementById('category');
    
    // Remove existing custom categories
    const existingCustom = categorySelect.querySelectorAll('.custom-category');
    existingCustom.forEach(option => option.remove());
    
    // Add custom categories for current type
    const currentCategories = customCategories[currentTransactionType] || [];
    const targetGroup = currentTransactionType === 'saving' ? 
        document.getElementById('savingCategories') : 
        document.getElementById('expenseCategories');
    
    currentCategories.forEach(category => {
        const option = document.createElement('option');
        option.value = `${category.icon} ${category.name}`;  // Store by name+icon, not ID
        option.textContent = `${category.icon} ${category.name}`;
        option.className = 'custom-category';
        targetGroup.appendChild(option);
    });
}

function showAddCategoryForm() {
    const form = document.getElementById('addCategoryForm');
    form.style.display = 'block';
    document.getElementById('customCategoryName').focus();
}

function hideAddCategoryForm() {
    const form = document.getElementById('addCategoryForm');
    form.style.display = 'none';
    document.getElementById('customCategoryName').value = '';
    document.getElementById('customCategoryIcon').value = '';
}

async function addCustomCategory() {
    const name = document.getElementById('customCategoryName').value.trim();
    const icon = document.getElementById('customCategoryIcon').value.trim();
    
    if (!name) {
        showTransactionMessage('Please enter a category name', 'error');
        return;
    }
    
    if (!icon) {
        showTransactionMessage('Please enter an icon (emoji)', 'error');
        return;
    }
    
    try {
        const response = await fetch('/api/categories', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                userId: currentUserId,
                type: currentTransactionType,
                name: name,
                icon: icon
            })
        });
        
        const result = await response.json();
        
        if (response.ok) {
            showTransactionMessage('Category added successfully!', 'success');
            hideAddCategoryForm();
            loadCustomCategories();
        } else {
            showTransactionMessage(result.error || 'Failed to add category', 'error');
        }
    } catch (error) {
        console.error('Error adding category:', error);
        showTransactionMessage('Network error. Please try again.', 'error');
    }
}

// Manage Categories Modal
function showManageCategoriesModal() {
    const modal = document.getElementById('manageCategoriesModal');
    modal.classList.add('show');
    showCategoryTab('saving');
}

function closeManageCategoriesModal() {
    const modal = document.getElementById('manageCategoriesModal');
    modal.classList.remove('show');
}

function showCategoryTab(type) {
    // Update tab buttons
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    event.target.classList.add('active');
    
    // Load categories for this type
    loadCategoriesForManagement(type);
}

async function loadCategoriesForManagement(type) {
    const categoryList = document.getElementById('categoryList');
    categoryList.innerHTML = '<div style="text-align: center; padding: 20px;">Loading...</div>';
    
    try {
        // Load custom categories
        const response = await fetch(`/api/categories/${currentUserId}`);
        // Load deleted defaults
        const deletedResponse = await fetch(`/api/categories/${currentUserId}/deleted-defaults`);
        
        if (response.ok && deletedResponse.ok) {
            const data = await response.json();
            const deletedData = await deletedResponse.json();
            deletedDefaultCategories = deletedData.deletedDefaults || { saving: [], expense: [] };
            displayCategoriesForManagement(type, data.categories);
        }
    } catch (error) {
        console.error('Error loading categories:', error);
        categoryList.innerHTML = '<div style="text-align: center; padding: 20px; color: red;">Error loading categories</div>';
    }
}

function displayCategoriesForManagement(type, categories) {
    const categoryList = document.getElementById('categoryList');
    const typeCategories = categories[type] || [];
    
    // Get default categories and filter out deleted ones
    const allDefaultCategories = getDefaultCategories(type);
    const deletedNames = deletedDefaultCategories[type].map(cat => cat.name);
    const defaultCategories = allDefaultCategories.filter(cat => !deletedNames.includes(cat.name));
    
    let html = '';
    
    // Show default categories (now deletable)
    defaultCategories.forEach(category => {
        html += `
            <div class="category-item">
                <div class="category-info">
                    <span class="category-icon">${category.icon}</span>
                    <span class="category-name">${category.name}</span>
                    <span class="category-type-badge default">Default</span>
                </div>
                <button class="delete-category-btn" onclick="deleteDefaultCategory('${type}', '${category.name}', '${category.icon}')">Delete</button>
            </div>
        `;
    });
    
    // Show custom categories
    typeCategories.forEach(category => {
        html += `
            <div class="category-item">
                <div class="category-info">
                    <span class="category-icon">${category.icon}</span>
                    <span class="category-name">${category.name}</span>
                    <span class="category-type-badge custom">Custom</span>
                </div>
                <button class="delete-category-btn" onclick="deleteCustomCategory(${category.id})">Delete</button>
            </div>
        `;
    });
    
    if (html === '') {
        html = '<div style="text-align: center; padding: 20px; color: #666;">No categories found</div>';
    }
    
    categoryList.innerHTML = html;
}

function getDefaultCategories(type) {
    if (type === 'saving') {
        return [
            { icon: '🏦', name: 'Fixed Deposit', value: '🏦 Fixed Deposit' },
            { icon: '📊', name: 'Mutual Fund', value: '📊 Mutual Fund' },
            { icon: '📈', name: 'Shares', value: '📈 Shares' },
            { icon: '🥇', name: 'Gold', value: '🥇 Gold' },
            { icon: '🏠', name: 'Real Estate', value: '🏠 Real Estate' },
            { icon: '🚨', name: 'Emergency Fund', value: '🚨 Emergency Fund' },
            { icon: '👴', name: 'Retirement Fund', value: '👴 Retirement Fund' }
        ];
    } else {
        return [
            { icon: '🛒', name: 'Grocery' },
            { icon: '🏥', name: 'Health' },
            { icon: '👕', name: 'Clothes' },
            { icon: '🎬', name: 'Entertainment' },
            { icon: '🚗', name: 'Transport' },
            { icon: '📚', name: 'Education' },
            { icon: '💡', name: 'Utilities' },
            { icon: '🍽️', name: 'Dining' },
            { icon: '✈️', name: 'Travel' },
            { icon: '🏠', name: 'Rent' },
            { icon: '🛡️', name: 'Insurance' },
            { icon: '⛽', name: 'Fuel' },
            { icon: '🛍️', name: 'Shopping' },
            { icon: '📄', name: 'Bills' },
            { icon: '📦', name: 'Other' }
        ];
    }
}

async function deleteDefaultCategory(type, name, icon) {
    if (!confirm(`Are you sure you want to delete the default category "${name}"? This will hide it from your category list.`)) {
        return;
    }
    
    try {
        // Add this default category to user's "deleted defaults" list
        const response = await fetch(`/api/categories/delete-default`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                userId: currentUserId,
                type: type,
                name: name,
                icon: icon
            })
        });
        
        const result = await response.json();
        
        if (response.ok) {
            showToastNotification(`Category "${name}" hidden successfully`, 'success');
            // Reload the current tab
            loadCategoriesForManagement(type);
            loadCustomCategories(); // Refresh the dropdown too
        } else {
            showToastNotification(result.error || 'Failed to hide category', 'error');
        }
    } catch (error) {
        console.error('Error hiding category:', error);
        showToastNotification('Network error. Please try again.', 'error');
    }
}

async function deleteCustomCategory(categoryId) {
    if (!confirm('Are you sure you want to delete this category?')) {
        return;
    }
    
    try {
        const response = await fetch(`/api/categories/${categoryId}`, {
            method: 'DELETE'
        });
        
        const result = await response.json();
        
        if (response.ok) {
            showToastNotification('Category deleted successfully', 'success');
            // Reload the current tab
            const activeTab = document.querySelector('.tab-btn.active').textContent;
            const type = activeTab.includes('Saving') ? 'saving' : 'expense';
            loadCategoriesForManagement(type);
            loadCustomCategories(); // Refresh the dropdown too
        } else {
            showToastNotification(result.error || 'Failed to delete category', 'error');
        }
    } catch (error) {
        console.error('Error deleting category:', error);
        showToastNotification('Network error. Please try again.', 'error');
    }
}

function editProfile() {
    alert('Edit Profile feature coming soon!');
    closeProfile();
}

function logout() {
    if (confirm('Are you sure you want to logout?')) {
        // Clear any stored user data
        localStorage.removeItem('currentUserId');
        sessionStorage.clear();
        
        // Show logout notification
        showToastNotification('Logging out...', 'info');
        
        // Redirect to home page after a short delay
        setTimeout(() => {
            window.location.href = '/';
        }, 500);
    }
}

// Close dropdown when clicking outside
document.addEventListener('click', function(event) {
    const profileMini = document.querySelector('.profile-mini');
    const dropdown = document.getElementById('profileDropdown');
    
    if (!profileMini.contains(event.target) && !dropdown.contains(event.target)) {
        closeProfile();
    }
});

// Initialize page when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    initializeWelcomeDarkMode();
    getUserData();
    initializeSidebar();
    initializeTransactionForm();
    
    // Close modals when clicking outside
    document.addEventListener('click', function(event) {
        const manageCategoriesModal = document.getElementById('manageCategoriesModal');
        if (event.target === manageCategoriesModal) {
            closeManageCategoriesModal();
        }
    });
});
// Settings Functions
function openSettings() {
    const modal = document.getElementById('settingsModal');
    modal.classList.add('show');
    
    // Load current settings
    loadCurrentSettings();
}

function closeSettingsModal() {
    const modal = document.getElementById('settingsModal');
    modal.classList.remove('show');
    
    // Clear any messages
    const messageElement = document.getElementById('settingsMessage');
    messageElement.style.display = 'none';
    messageElement.className = 'settings-message';
}

function loadCurrentSettings() {
    // Set theme toggle
    const themeToggle = document.getElementById('themeToggle');
    themeToggle.checked = currentUserSettings.theme === 'dark';
    
    // Set currency select
    const currencySelect = document.getElementById('currencySelect');
    if (currencySymbols[currentUserSettings.currency]) {
        currencySelect.value = currentUserSettings.currency;
    } else {
        currencySelect.value = 'CUSTOM';
        showCustomCurrencySection();
        document.getElementById('customCurrencyCode').value = currentUserSettings.currency;
        document.getElementById('customCurrencySymbol').value = currentUserSettings.currency_symbol;
    }
    
    updateCurrencyPreview();
}

function updateCurrencySymbol() {
    const currencySelect = document.getElementById('currencySelect');
    const customSection = document.getElementById('customCurrencySection');
    
    if (currencySelect.value === 'CUSTOM') {
        showCustomCurrencySection();
    } else {
        customSection.style.display = 'none';
    }
    
    updateCurrencyPreview();
}

function showCustomCurrencySection() {
    const customSection = document.getElementById('customCurrencySection');
    customSection.style.display = 'block';
}

function updateCurrencyPreview() {
    const currencySelect = document.getElementById('currencySelect');
    const preview = document.getElementById('currencyPreview');
    
    let symbol = '$';
    let code = 'USD';
    
    if (currencySelect.value === 'CUSTOM') {
        const customSymbol = document.getElementById('customCurrencySymbol').value;
        const customCode = document.getElementById('customCurrencyCode').value;
        symbol = customSymbol || '¤';
        code = customCode || 'XXX';
    } else {
        symbol = currencySymbols[currencySelect.value] || '$';
        code = currencySelect.value;
    }
    
    preview.textContent = `${symbol}1,234.56 ${code}`;
}

async function saveSettings() {
    try {
        const themeToggle = document.getElementById('themeToggle');
        const currencySelect = document.getElementById('currencySelect');
        
        let currency = currencySelect.value;
        let currencySymbol = currencySymbols[currency] || '$';
        
        if (currency === 'CUSTOM') {
            const customCode = document.getElementById('customCurrencyCode').value.trim();
            const customSymbol = document.getElementById('customCurrencySymbol').value.trim();
            
            if (!customCode || !customSymbol) {
                showSettingsMessage('Please enter both currency code and symbol for custom currency', 'error');
                return;
            }
            
            currency = customCode.toUpperCase();
            currencySymbol = customSymbol;
        }
        
        const settings = {
            theme: themeToggle.checked ? 'dark' : 'light',
            currency: currency,
            currency_symbol: currencySymbol
        };
        
        const response = await fetch(`/api/user/${currentUserId}/settings`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(settings)
        });
        
        const result = await response.json();
        
        if (response.ok) {
            // Update current settings
            currentUserSettings = settings;
            
            // Apply theme
            applyTheme(settings.theme);
            
            // Update all currency displays
            updateAllCurrencyDisplays();
            
            showSettingsMessage('Settings saved successfully!', 'success');
            
            // Close modal after 2 seconds
            setTimeout(() => {
                closeSettingsModal();
            }, 2000);
        } else {
            showSettingsMessage(result.error || 'Failed to save settings', 'error');
        }
    } catch (error) {
        console.error('Error saving settings:', error);
        showSettingsMessage('Network error. Please try again.', 'error');
    }
}

function showSettingsMessage(message, type) {
    const messageElement = document.getElementById('settingsMessage');
    messageElement.textContent = message;
    messageElement.className = `settings-message ${type}`;
    messageElement.style.display = 'block';
    
    // Auto hide after 5 seconds for success, 8 seconds for error
    const hideDelay = type === 'success' ? 5000 : 8000;
    setTimeout(() => {
        messageElement.style.display = 'none';
    }, hideDelay);
}

function applyTheme(theme) {
    const body = document.body;
    
    // Apply the theme correctly
    if (theme === 'dark') {
        document.documentElement.setAttribute('data-theme', 'dark');
        body.classList.add('dark-mode');
        body.classList.remove('light-mode');
        // Save to localStorage
        localStorage.setItem('darkMode', 'enabled');
    } else {
        document.documentElement.setAttribute('data-theme', 'light');
        body.classList.add('light-mode');
        body.classList.remove('dark-mode');
        // Save to localStorage
        localStorage.setItem('darkMode', 'disabled');
    }
}

function formatCurrency(amount) {
    const numAmount = parseFloat(amount) || 0;
    return `${currentUserSettings.currency_symbol}${numAmount.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    })}`;
}

function updateAllCurrencyDisplays() {
    // Update dashboard cards (these would be updated when data is loaded)
    // This function will be called whenever currency settings change
    
    // Update currency preview in settings
    updateCurrencyPreview();
    
    // Update all displayed amounts on the page
    const cardValues = document.querySelectorAll('.card-value');
    cardValues.forEach(element => {
        const text = element.textContent;
        // Extract number from text (remove any existing currency symbols)
        const match = text.match(/[\d,]+\.?\d*/);
        if (match) {
            const amount = parseFloat(match[0].replace(/,/g, ''));
            if (!isNaN(amount)) {
                element.textContent = formatCurrency(amount);
            }
        }
    });
    
    // Trigger refresh of any displayed amounts
    if (typeof refreshTransactionSummary === 'function') {
        refreshTransactionSummary();
    }
    
    // Reload dashboard data to apply currency
    if (currentUserId) {
        loadDashboardData();
    }
}

// Load dashboard data with currency formatting
async function loadDashboardData() {
    try {
        // Get current month's data
        const response = await fetch(`/api/transactions/${currentUserId}/monthly-summary`);
        if (response.ok) {
            const summary = await response.json();
            
            // Update dashboard cards with formatted currency
            document.getElementById('totalSavings').textContent = formatCurrency(summary.totalSavings || 0);
            document.getElementById('totalExpenses').textContent = formatCurrency(summary.totalExpenses || 0);
            document.getElementById('goalsAchieved').textContent = summary.goalsAchieved || 0;
            
            console.log('Dashboard data loaded:', summary);
        } else {
            // Set defaults if no data
            document.getElementById('totalSavings').textContent = formatCurrency(0);
            document.getElementById('totalExpenses').textContent = formatCurrency(0);
            document.getElementById('goalsAchieved').textContent = '0';
        }
    } catch (error) {
        console.log('Dashboard data will be loaded when available:', error);
        // Set defaults on error
        document.getElementById('totalSavings').textContent = formatCurrency(0);
        document.getElementById('totalExpenses').textContent = formatCurrency(0);
        document.getElementById('goalsAchieved').textContent = '0';
    }
}

// Add event listeners for custom currency inputs
document.addEventListener('DOMContentLoaded', function() {
    // Add event listeners for custom currency inputs
    const customCurrencyCode = document.getElementById('customCurrencyCode');
    const customCurrencySymbol = document.getElementById('customCurrencySymbol');
    
    if (customCurrencyCode) {
        customCurrencyCode.addEventListener('input', updateCurrencyPreview);
    }
    
    if (customCurrencySymbol) {
        customCurrencySymbol.addEventListener('input', updateCurrencyPreview);
    }
    
    // Setup theme toggle for instant save
    const themeToggle = document.getElementById('themeToggle');
    if (themeToggle) {
        themeToggle.addEventListener('change', function() {
            const newTheme = this.checked ? 'dark' : 'light';
            applyTheme(newTheme);
            currentUserSettings.theme = newTheme;
            saveThemeInstantly(newTheme);
        });
    }
    
    // Close settings modal when clicking outside
    document.addEventListener('click', function(event) {
        const settingsModal = document.getElementById('settingsModal');
        if (event.target === settingsModal) {
            closeSettingsModal();
        }
    });
});
// Save theme instantly when toggle is changed
async function saveThemeInstantly(theme) {
    try {
        const response = await fetch(`/api/user/${currentUserId}/settings`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                theme: theme,
                currency: currentUserSettings.currency,
                currency_symbol: currentUserSettings.currency_symbol
            })
        });
        
        if (response.ok) {
            showToastNotification(`Switched to ${theme} mode`, 'success');
        } else {
            console.error('Failed to save theme');
            showToastNotification('Failed to save theme preference', 'error');
        }
    } catch (error) {
        console.error('Error saving theme:', error);
        showToastNotification('Error saving theme preference', 'error');
    }
}

// Save currency instantly when changed
async function saveCurrencyInstantly() {
    try {
        const currencySelect = document.getElementById('currencySelect');
        
        let currency = currencySelect.value;
        let currencySymbol = currencySymbols[currency] || '$';
        
        if (currency === 'CUSTOM') {
            const customCode = document.getElementById('customCurrencyCode').value.trim();
            const customSymbol = document.getElementById('customCurrencySymbol').value.trim();
            
            if (!customCode || !customSymbol) {
                showToastNotification('Please enter both currency code and symbol', 'error');
                return;
            }
            
            currency = customCode.toUpperCase();
            currencySymbol = customSymbol;
        }
        
        const response = await fetch(`/api/user/${currentUserId}/settings`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                theme: currentUserSettings.theme,
                currency: currency,
                currency_symbol: currencySymbol
            })
        });
        
        if (response.ok) {
            // Update current settings
            currentUserSettings.currency = currency;
            currentUserSettings.currency_symbol = currencySymbol;
            
            // Update all currency displays
            updateAllCurrencyDisplays();
            
            // Refresh charts if on analytics page
            if (typeof createAllCharts === 'function' && filteredTransactions) {
                createAllCharts();
            }
            
            // Refresh reports if on reports page
            if (typeof displayTransactions === 'function' && filteredTransactions) {
                displayTransactions();
                if (typeof displaySummary === 'function') {
                    // Recalculate summary with new currency
                    const savingsTotal = filteredTransactions
                        .filter(t => t.type === 'saving')
                        .reduce((sum, t) => sum + parseFloat(t.amount), 0);
                    const expensesTotal = filteredTransactions
                        .filter(t => t.type === 'expense')
                        .reduce((sum, t) => sum + parseFloat(t.amount), 0);
                    const balance = savingsTotal - expensesTotal;
                    
                    displaySummary({
                        saving: savingsTotal,
                        expense: expensesTotal,
                        balance: balance
                    });
                }
            }
            
            showToastNotification('Currency updated successfully!', 'success');
        } else {
            showToastNotification('Failed to save currency preference', 'error');
        }
    } catch (error) {
        console.error('Error saving currency:', error);
        showToastNotification('Error saving currency preference', 'error');
    }
}
// Financial Health Calendar
let currentCalendarYear = new Date().getFullYear();
let monthlyFinancialData = {};

// Initialize Financial Calendar
function initializeFinancialCalendar() {
    document.getElementById('currentYear').textContent = currentCalendarYear;
    loadMonthlyFinancialData();
}

// Load monthly financial data from server
async function loadMonthlyFinancialData() {
    try {
        const response = await fetch(`/api/financial-health/${currentUserId}/${currentCalendarYear}`);
        if (response.ok) {
            monthlyFinancialData = await response.json();
            renderFinancialCalendar();
        } else {
            console.error('Failed to load financial data');
            monthlyFinancialData = {};
            renderFinancialCalendar();
        }
    } catch (error) {
        console.error('Error loading financial data:', error);
        monthlyFinancialData = {};
        renderFinancialCalendar();
    }
}

// Render the financial calendar
function renderFinancialCalendar() {
    const calendarGrid = document.getElementById('financialCalendar');
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    
    calendarGrid.innerHTML = '';
    
    months.forEach((month, index) => {
        const monthNum = index + 1;
        const monthData = monthlyFinancialData[monthNum];
        const monthCell = document.createElement('div');
        monthCell.className = 'month-cell';
        monthCell.textContent = month;
        
        if (monthData && monthData.transactionCount > 0) {
            const healthClass = getFinancialHealthClass(monthData.netBalance);
            monthCell.classList.add(healthClass);
            monthCell.style.cursor = 'pointer';
            
            // Add click event to show detailed popup
            monthCell.addEventListener('click', () => {
                showMonthDetailPopup(month, monthNum, monthData);
            });
            
            // Add tooltip with details
            const tooltip = document.createElement('div');
            tooltip.className = 'month-tooltip';
            const currencySymbol = currentUserSettings.currency_symbol || '₹';
            tooltip.innerHTML = `
                <div><strong>${month} ${currentCalendarYear}</strong></div>
                <div>Savings: ${currencySymbol}${monthData.savings.toLocaleString('en-IN', {maximumFractionDigits: 0})}</div>
                <div>Expenses: ${currencySymbol}${monthData.expenses.toLocaleString('en-IN', {maximumFractionDigits: 0})}</div>
                <div>Net Balance: ${currencySymbol}${monthData.netBalance.toLocaleString('en-IN', {maximumFractionDigits: 0})}</div>
                <div>Transactions: ${monthData.transactionCount}</div>
                <div style="margin-top: 5px; font-size: 11px; opacity: 0.8;">Click for details</div>
            `;
            monthCell.appendChild(tooltip);
        } else {
            monthCell.classList.add('no-data');
        }
        
        calendarGrid.appendChild(monthCell);
    });
}

// Show detailed month information popup
async function showMonthDetailPopup(monthName, monthNum, monthData) {
    const modal = document.getElementById('monthDetailModal');
    const currencySymbol = currentUserSettings.currency_symbol || '₹';
    
    // Store current month for analytics navigation
    window.currentModalMonth = monthNum;
    window.currentModalYear = currentCalendarYear;
    
    // Set modal title
    document.getElementById('modalMonthTitle').textContent = `${monthName} ${currentCalendarYear}`;
    
    // Set summary data
    document.getElementById('modalSavings').textContent = `${currencySymbol}${monthData.savings.toLocaleString('en-IN', {maximumFractionDigits: 2})}`;
    document.getElementById('modalExpenses').textContent = `${currencySymbol}${monthData.expenses.toLocaleString('en-IN', {maximumFractionDigits: 2})}`;
    document.getElementById('modalNetBalance').textContent = `${currencySymbol}${monthData.netBalance.toLocaleString('en-IN', {maximumFractionDigits: 2})}`;
    document.getElementById('modalTransactionCount').textContent = monthData.transactionCount;
    
    // Set net balance color
    const netBalanceEl = document.getElementById('modalNetBalance');
    if (monthData.netBalance >= 0) {
        netBalanceEl.style.color = '#10b981';
    } else {
        netBalanceEl.style.color = '#ef4444';
    }
    
    // Load detailed transactions for this month
    await loadMonthTransactions(monthNum);
    
    // Show modal
    modal.classList.add('show');
}

// Navigate to analytics for specific month
function viewMonthAnalytics() {
    if (window.currentModalMonth && window.currentModalYear && currentUserId) {
        const monthStr = String(window.currentModalMonth).padStart(2, '0');
        const yearMonth = `${window.currentModalYear}-${monthStr}`;
        window.location.href = `/analytics?userId=${currentUserId}&month=${yearMonth}`;
    }
}

// Load transactions for specific month
async function loadMonthTransactions(monthNum) {
    const transactionsList = document.getElementById('monthTransactionsList');
    transactionsList.innerHTML = '<div style="text-align: center; padding: 20px;">Loading transactions...</div>';
    
    try {
        const response = await fetch(`/api/transactions/${currentUserId}`);
        if (response.ok) {
            const data = await response.json();
            const transactions = data.transactions || [];
            
            // Filter transactions for this month and year
            const monthTransactions = transactions.filter(t => {
                const transDate = new Date(t.datetime);
                return transDate.getMonth() + 1 === monthNum && 
                       transDate.getFullYear() === currentCalendarYear;
            });
            
            // Sort by date (newest first)
            monthTransactions.sort((a, b) => new Date(b.datetime) - new Date(a.datetime));
            
            if (monthTransactions.length === 0) {
                transactionsList.innerHTML = '<div style="text-align: center; padding: 20px; color: #666;">No transactions found</div>';
                return;
            }
            
            // Display transactions
            const currencySymbol = currentUserSettings.currency_symbol || '₹';
            let html = '';
            
            monthTransactions.forEach(transaction => {
                const date = new Date(transaction.datetime);
                const dateStr = date.toLocaleDateString('en-IN', { 
                    day: 'numeric', 
                    month: 'short',
                    year: 'numeric'
                });
                const timeStr = date.toLocaleTimeString('en-IN', { 
                    hour: '2-digit', 
                    minute: '2-digit'
                });
                
                const typeClass = transaction.type === 'saving' ? 'saving' : 'expense';
                const typeIcon = transaction.type === 'saving' ? '💰' : '💸';
                const amountColor = transaction.type === 'saving' ? '#10b981' : '#ef4444';
                
                html += `
                    <div class="transaction-item">
                        <div class="transaction-icon ${typeClass}">${typeIcon}</div>
                        <div class="transaction-details">
                            <div class="transaction-category">${transaction.category}</div>
                            <div class="transaction-date">${dateStr} at ${timeStr}</div>
                            ${transaction.description ? `<div class="transaction-description">${transaction.description}</div>` : ''}
                        </div>
                        <div class="transaction-amount" style="color: ${amountColor}">
                            ${transaction.type === 'saving' ? '+' : '-'}${currencySymbol}${parseFloat(transaction.amount).toLocaleString('en-IN', {maximumFractionDigits: 2})}
                        </div>
                    </div>
                `;
            });
            
            transactionsList.innerHTML = html;
        }
    } catch (error) {
        console.error('Error loading month transactions:', error);
        transactionsList.innerHTML = '<div style="text-align: center; padding: 20px; color: red;">Error loading transactions</div>';
    }
}

// Close month detail modal
function closeMonthDetailModal() {
    const modal = document.getElementById('monthDetailModal');
    modal.classList.remove('show');
}

// Determine financial health class based on net balance
function getFinancialHealthClass(netBalance) {
    if (netBalance >= 10000) {
        return 'excellent'; // Dark green - Excellent (10k+)
    } else if (netBalance >= 5000) {
        return 'good'; // Light green - Good (5k-10k)
    } else if (netBalance >= 0) {
        return 'balanced'; // Yellow - Balanced (0-5k)
    } else if (netBalance >= -5000) {
        return 'poor'; // Light red - Poor (0 to -5k)
    } else {
        return 'critical'; // Dark red - Critical (below -5k)
    }
}

// Change calendar year
function changeCalendarYear(direction) {
    currentCalendarYear += direction;
    document.getElementById('currentYear').textContent = currentCalendarYear;
    loadMonthlyFinancialData();
}

// Add to the existing DOMContentLoaded event listener
document.addEventListener('DOMContentLoaded', function() {
    // ... existing code ...
    
    // Initialize financial calendar after user data is loaded
    setTimeout(() => {
        if (currentUserId) {
            initializeFinancialCalendar();
        }
    }, 1000);
});
// Dark Mode Detection and Application for Welcome Page
function initializeWelcomeDarkMode() {
    const darkModePreference = localStorage.getItem('darkMode');
    const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    
    // Fix the logic: enabled means dark mode should be ON
    if (darkModePreference === 'enabled') {
        document.documentElement.setAttribute('data-theme', 'dark');
        document.body.classList.add('dark-mode');
    } else if (darkModePreference === 'disabled') {
        document.documentElement.setAttribute('data-theme', 'light');
        document.body.classList.remove('dark-mode');
    } else if (systemPrefersDark) {
        // No preference set, use system preference
        document.documentElement.setAttribute('data-theme', 'dark');
        document.body.classList.add('dark-mode');
    } else {
        // Default to light mode
        document.documentElement.setAttribute('data-theme', 'light');
        document.body.classList.remove('dark-mode');
    }
}

// Listen for theme changes from other tabs
window.addEventListener('storage', function(e) {
    if (e.key === 'darkMode') {
        if (e.newValue === 'enabled') {
            document.documentElement.setAttribute('data-theme', 'dark');
            document.body.classList.add('dark-mode');
            document.body.classList.remove('light-mode');
        } else if (e.newValue === 'disabled') {
            document.documentElement.setAttribute('data-theme', 'light');
            document.body.classList.add('light-mode');
            document.body.classList.remove('dark-mode');
        }
    }
});

// Listen for system theme changes
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function(e) {
    if (localStorage.getItem('darkMode') === null) {
        if (e.matches) {
            document.documentElement.setAttribute('data-theme', 'dark');
            document.body.classList.add('dark-mode');
            document.body.classList.remove('light-mode');
        } else {
            document.documentElement.setAttribute('data-theme', 'light');
            document.body.classList.add('light-mode');
            document.body.classList.remove('dark-mode');
        }
    }
});