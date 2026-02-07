// Reminders functionality
let reminders = [];
let currentFilter = 'all';
let editingReminderId = null;
let selectedPriority = 'medium';
let currentUserId = null;

// Dark Mode Detection and Application
function initializeDarkMode() {
    const darkModePreference = localStorage.getItem('darkMode');
    const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    
    if (darkModePreference === 'enabled') {
        document.documentElement.setAttribute('data-theme', 'dark');
        document.body.classList.add('dark-mode');
    } else if (darkModePreference === 'disabled') {
        document.documentElement.setAttribute('data-theme', 'light');
        document.body.classList.remove('dark-mode');
    } else if (systemPrefersDark) {
        document.documentElement.setAttribute('data-theme', 'dark');
        document.body.classList.add('dark-mode');
    } else {
        document.documentElement.setAttribute('data-theme', 'light');
        document.body.classList.remove('dark-mode');
    }
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', function() {
    initializeDarkMode();
    getUserData();
    setupEventListeners();
    checkReminders();
    
    // Check reminders every minute
    setInterval(checkReminders, 60000);
    
    // Listen for system theme changes
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function(e) {
        if (localStorage.getItem('darkMode') === null) {
            if (e.matches) {
                document.documentElement.setAttribute('data-theme', 'dark');
                document.body.classList.add('dark-mode');
            } else {
                document.documentElement.setAttribute('data-theme', 'light');
                document.body.classList.remove('dark-mode');
            }
        }
    });
    
    // Listen for storage changes (when user changes theme in another tab/page)
    window.addEventListener('storage', function(e) {
        if (e.key === 'darkMode') {
            if (e.newValue === 'enabled') {
                document.documentElement.setAttribute('data-theme', 'dark');
                document.body.classList.add('dark-mode');
            } else if (e.newValue === 'disabled') {
                document.documentElement.setAttribute('data-theme', 'light');
                document.body.classList.remove('dark-mode');
            }
        }
    });
});

// Get user data from URL parameters
function getUserData() {
    console.log('=== REMINDERS PAGE: getUserData called ===');
    const urlParams = new URLSearchParams(window.location.search);
    const userId = urlParams.get('userId');
    console.log('URL params userId:', userId);
    console.log('Full URL:', window.location.href);
    
    if (userId) {
        console.log('✓ UserId found in URL, setting currentUserId');
        currentUserId = userId;
        localStorage.setItem('currentUserId', userId);
        fetchUserData(userId);
    } else {
        console.log('✗ No userId in URL, checking localStorage');
        // Try to get from localStorage
        const storedUserId = localStorage.getItem('currentUserId');
        console.log('localStorage userId:', storedUserId);
        
        if (storedUserId) {
            console.log('✓ Using stored userId');
            currentUserId = storedUserId;
            fetchUserData(storedUserId);
        } else {
            console.error('✗ No userId found anywhere, redirecting to home');
            window.location.href = 'index.html';
        }
    }
}

// Fetch user data from server
async function fetchUserData(userId) {
    try {
        const response = await fetch(`/api/user/${userId}`);
        
        if (response.ok) {
            const userData = await response.json();
            displayUserData(userData);
            loadReminders();
        } else {
            console.error('Failed to fetch user data');
            localStorage.removeItem('currentUserId');
            window.location.href = 'index.html';
        }
    } catch (error) {
        console.error('Error fetching user data:', error);
        localStorage.removeItem('currentUserId');
        window.location.href = 'index.html';
    }
}

// Display user data on the page
function displayUserData(user) {
    const initials = user.fullname.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
    
    document.getElementById('miniInitials').textContent = initials;
    document.getElementById('miniName').textContent = user.fullname.split(' ')[0];
    document.getElementById('avatarInitials').textContent = initials;
    document.getElementById('userName').textContent = user.fullname;
    document.getElementById('userFullName').textContent = user.fullname;
    document.getElementById('userEmail').textContent = user.email;
}

function checkAuth() {
    if (!currentUserId) {
        window.location.href = 'index.html';
        return false;
    }
    return true;
}

function loadUserInfo() {
    // This function is now handled by getUserData and displayUserData
}

function setupEventListeners() {
    // Form submission
    document.getElementById('reminderForm').addEventListener('submit', saveReminder);
    
    // Character count for note
    document.getElementById('reminderNote').addEventListener('input', function() {
        document.getElementById('charCount').textContent = this.value.length;
    });
    
    // Set minimum date to today
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('reminderDate').setAttribute('min', today);
    
    // Date selection handler - focus on title after date is selected
    document.getElementById('reminderDate').addEventListener('change', function() {
        if (this.value) {
            // Show a brief success indicator
            const dateGroup = this.closest('.form-group');
            dateGroup.style.borderColor = '#4caf50';
            
            setTimeout(() => {
                dateGroup.style.borderColor = '#667eea';
                // Focus on title input after date is selected
                document.getElementById('reminderTitle').focus();
            }, 500);
        }
    });
}

function loadReminders() {
    if (!currentUserId) return;
    
    fetch(`/api/reminders/${currentUserId}`)
        .then(response => response.json())
        .then(data => {
            reminders = data.reminders || [];
            displayReminders();
        })
        .catch(error => {
            console.error('Error loading reminders:', error);
            showToast('Failed to load reminders', 'error');
        });
}

async function saveRemindersToStorage() {
    // This function is no longer needed as we save directly to DB
    // Kept for compatibility
}

function displayReminders() {
    const grid = document.getElementById('remindersGrid');
    const emptyState = document.getElementById('emptyState');
    
    let filteredReminders = filterRemindersByType(reminders, currentFilter);
    
    if (filteredReminders.length === 0) {
        grid.style.display = 'none';
        emptyState.style.display = 'block';
        return;
    }
    
    grid.style.display = 'grid';
    emptyState.style.display = 'none';
    
    // Sort by date
    filteredReminders.sort((a, b) => new Date(a.reminder_date) - new Date(b.reminder_date));
    
    grid.innerHTML = filteredReminders.map(reminder => createReminderCard(reminder)).join('');
}

function filterRemindersByType(reminders, type) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    return reminders.filter(reminder => {
        const reminderDate = new Date(reminder.reminder_date);
        reminderDate.setHours(0, 0, 0, 0);
        
        switch(type) {
            case 'all':
                return true;
            case 'upcoming':
                return !reminder.completed && reminderDate > today;
            case 'today':
                return !reminder.completed && reminderDate.getTime() === today.getTime();
            case 'overdue':
                return !reminder.completed && reminderDate < today;
            case 'completed':
                return reminder.completed;
            default:
                return true;
        }
    });
}

function createReminderCard(reminder) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const reminderDate = new Date(reminder.reminder_date);
    reminderDate.setHours(0, 0, 0, 0);
    
    let cardClass = 'reminder-card';
    let statusBadge = '';
    
    if (reminder.completed) {
        cardClass += ' completed';
        statusBadge = '<span class="status-badge completed">✓ Completed</span>';
    } else if (reminderDate.getTime() === today.getTime()) {
        cardClass += ' today';
        statusBadge = '<span class="status-badge today">📅 Today</span>';
    } else if (reminderDate < today) {
        cardClass += ' overdue';
        statusBadge = '<span class="status-badge overdue">⚠️ Overdue</span>';
    } else {
        statusBadge = '<span class="status-badge upcoming">📆 Upcoming</span>';
    }
    
    const priorityIcons = {
        low: '🟢',
        medium: '🟡',
        high: '🔴'
    };
    
    const formattedDate = new Date(reminder.reminder_date).toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric'
    });
    
    const timeDisplay = reminder.reminder_time ? 
        `<div class="reminder-time">🕐 ${formatTime(reminder.reminder_time)}</div>` : '';
    
    return `
        <div class="${cardClass}">
            <div class="reminder-header">
                <div>
                    <h3 class="reminder-title">${reminder.title}</h3>
                    ${statusBadge}
                </div>
                <span class="reminder-priority">${priorityIcons[reminder.priority]}</span>
            </div>
            ${reminder.note ? `<p class="reminder-note">${reminder.note}</p>` : ''}
            <div class="reminder-datetime">
                <div class="reminder-date">📅 ${formattedDate}</div>
                ${timeDisplay}
            </div>
            <div class="reminder-actions">
                <button class="action-btn-small edit-btn-small" onclick="editReminder(${reminder.id})">
                    ✏️ Edit
                </button>
                <button class="action-btn-small delete-btn-small" onclick="deleteReminder(${reminder.id})">
                    🗑️ Delete
                </button>
            </div>
        </div>
    `;
}

function formatTime(time) {
    const [hours, minutes] = time.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${minutes} ${ampm}`;
}

function filterReminders(type) {
    currentFilter = type;
    
    // Update active button
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    event.target.classList.add('active');
    
    displayReminders();
}

function showAddReminderModal() {
    editingReminderId = null;
    selectedPriority = 'medium';
    document.getElementById('modalTitle').textContent = 'Add New Reminder';
    document.getElementById('reminderForm').reset();
    document.getElementById('charCount').textContent = '0';
    
    // Reset priority buttons
    document.querySelectorAll('.priority-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    document.querySelector('.priority-btn.medium').classList.add('active');
    
    // Set default date to today
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('reminderDate').value = today;
    
    // Prevent body scroll when modal is open
    document.body.style.overflow = 'hidden';
    
    document.getElementById('reminderModal').classList.add('show');
    
    // Automatically focus and open the date picker
    setTimeout(() => {
        const dateInput = document.getElementById('reminderDate');
        dateInput.focus();
        // Try to open the date picker (works in most modern browsers)
        try {
            dateInput.showPicker();
        } catch (e) {
            // Fallback for browsers that don't support showPicker()
            dateInput.click();
        }
    }, 100);
}

function closeReminderModal() {
    document.getElementById('reminderModal').classList.remove('show');
    document.getElementById('reminderMessage').style.display = 'none';
    // Restore body scroll
    document.body.style.overflow = '';
}

function setPriority(priority) {
    selectedPriority = priority;
    document.getElementById('reminderPriority').value = priority;
    
    // Update button states
    document.querySelectorAll('.priority-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    event.target.closest('.priority-btn').classList.add('active');
}

async function saveReminder(e) {
    e.preventDefault();
    
    const title = document.getElementById('reminderTitle').value.trim();
    const note = document.getElementById('reminderNote').value.trim();
    const date = document.getElementById('reminderDate').value;
    
    // Get time in 12-hour format
    const hour = document.getElementById('reminderHour').value;
    const minute = document.getElementById('reminderMinute').value;
    const ampm = document.getElementById('reminderAmPm').value;
    
    // Convert to 24-hour format for database
    let time24 = null;
    if (hour && minute) {
        let hour24 = parseInt(hour);
        if (ampm === 'PM' && hour24 !== 12) {
            hour24 += 12;
        } else if (ampm === 'AM' && hour24 === 12) {
            hour24 = 0;
        }
        time24 = `${hour24.toString().padStart(2, '0')}:${minute.padStart(2, '0')}:00`;
    }
    
    const priority = selectedPriority;
    
    if (!title || !date) {
        showMessage('Please fill in title and date', 'error');
        return;
    }
    
    const reminderData = {
        userId: currentUserId,
        title,
        note,
        reminderDate: date,
        reminderTime: time24,
        category: 'other', // Default category
        priority
    };
    
    try {
        if (editingReminderId) {
            // Update existing reminder
            const response = await fetch(`/api/reminders/${editingReminderId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...reminderData,
                    completed: false
                })
            });
            
            if (response.ok) {
                showToast('Reminder updated successfully!', 'success');
            } else {
                throw new Error('Failed to update reminder');
            }
        } else {
            // Create new reminder
            const response = await fetch('/api/reminders', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(reminderData)
            });
            
            if (response.ok) {
                showToast('Reminder created successfully!', 'success');
            } else {
                throw new Error('Failed to create reminder');
            }
        }
        
        loadReminders();
        closeReminderModal();
    } catch (error) {
        console.error('Error saving reminder:', error);
        showMessage('Failed to save reminder', 'error');
    }
}

function editReminder(id) {
    const reminder = reminders.find(r => r.id == id);
    if (!reminder) return;
    
    editingReminderId = id;
    selectedPriority = reminder.priority;
    
    document.getElementById('modalTitle').textContent = 'Edit Reminder';
    document.getElementById('reminderTitle').value = reminder.title;
    document.getElementById('reminderNote').value = reminder.note || '';
    document.getElementById('reminderDate').value = reminder.reminder_date;
    document.getElementById('charCount').textContent = (reminder.note || '').length;
    
    // Parse and set time if available
    if (reminder.reminder_time) {
        const timeParts = reminder.reminder_time.split(':');
        let hour = parseInt(timeParts[0]);
        const minute = timeParts[1];
        
        let ampm = 'AM';
        if (hour >= 12) {
            ampm = 'PM';
            if (hour > 12) hour -= 12;
        } else if (hour === 0) {
            hour = 12;
        }
        
        document.getElementById('reminderHour').value = hour;
        document.getElementById('reminderMinute').value = minute;
        document.getElementById('reminderAmPm').value = ampm;
    } else {
        document.getElementById('reminderHour').value = '';
        document.getElementById('reminderMinute').value = '';
        document.getElementById('reminderAmPm').value = 'AM';
    }
    
    // Update priority buttons
    document.querySelectorAll('.priority-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    document.querySelector(`.priority-btn.${reminder.priority}`).classList.add('active');
    
    document.getElementById('reminderModal').classList.add('show');
}

async function completeReminder(id) {
    try {
        const response = await fetch(`/api/reminders/${id}/complete`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' }
        });
        
        if (response.ok) {
            loadReminders();
            showToast('Reminder marked as completed!', 'success');
        } else {
            throw new Error('Failed to complete reminder');
        }
    } catch (error) {
        console.error('Error completing reminder:', error);
        showToast('Failed to complete reminder', 'error');
    }
}

async function deleteReminder(id) {
    if (confirm('Are you sure you want to delete this reminder?')) {
        try {
            const response = await fetch(`/api/reminders/${id}`, {
                method: 'DELETE'
            });
            
            if (response.ok) {
                loadReminders();
                showToast('Reminder deleted successfully!', 'success');
            } else {
                throw new Error('Failed to delete reminder');
            }
        } catch (error) {
            console.error('Error deleting reminder:', error);
            showToast('Failed to delete reminder', 'error');
        }
    }
}

function checkReminders() {
    const now = new Date();
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    reminders.forEach(reminder => {
        if (reminder.completed || reminder.notified) return;
        
        const reminderDate = new Date(reminder.date);
        reminderDate.setHours(0, 0, 0, 0);
        
        // Check if reminder is due today
        if (reminderDate.getTime() === today.getTime()) {
            if (reminder.time) {
                const [hours, minutes] = reminder.time.split(':');
                const reminderTime = new Date();
                reminderTime.setHours(parseInt(hours), parseInt(minutes), 0, 0);
                
                // Check if time has passed
                if (now >= reminderTime && !reminder.notified) {
                    showToast(`⏰ Reminder: ${reminder.title}`, 'info');
                    reminder.notified = true;
                    saveRemindersToStorage();
                }
            } else {
                // No specific time, notify once
                if (!reminder.notified) {
                    showToast(`⏰ Reminder: ${reminder.title}`, 'info');
                    reminder.notified = true;
                    saveRemindersToStorage();
                }
            }
        }
    });
}

function showMessage(message, type) {
    const messageEl = document.getElementById('reminderMessage');
    messageEl.textContent = message;
    messageEl.className = `reminder-message ${type}`;
    messageEl.style.display = 'block';
    
    setTimeout(() => {
        messageEl.style.display = 'none';
    }, 3000);
}

function showToast(message, type) {
    const toast = document.getElementById('toastNotification');
    const icon = document.getElementById('toastIcon');
    const msg = document.getElementById('toastMessage');
    
    const icons = {
        success: '✓',
        error: '✕',
        info: 'ℹ️'
    };
    
    icon.textContent = icons[type] || 'ℹ️';
    msg.textContent = message;
    toast.className = `toast-notification ${type}`;
    toast.style.display = 'block';
    
    setTimeout(() => {
        toast.style.display = 'none';
    }, 3000);
}

function toggleProfile() {
    const dropdown = document.getElementById('profileDropdown');
    const overlay = document.getElementById('overlay');
    
    if (dropdown.classList.contains('show')) {
        dropdown.classList.remove('show');
        overlay.classList.remove('show');
    } else {
        dropdown.classList.add('show');
        overlay.classList.add('show');
    }
}

function closeProfile() {
    document.getElementById('profileDropdown').classList.remove('show');
    document.getElementById('overlay').classList.remove('show');
}

function editProfile() {
    alert('Profile editing feature coming soon!');
}

function logout() {
    if (confirm('Are you sure you want to logout?')) {
        localStorage.removeItem('currentUserId');
        sessionStorage.clear();
        window.location.href = 'index.html';
    }
}

function goBackToDashboard() {
    const urlParams = new URLSearchParams(window.location.search);
    const userId = urlParams.get('userId') || currentUserId;
    
    if (userId) {
        window.location.href = `welcome.html?userId=${userId}`;
    } else {
        window.location.href = 'welcome.html';
    }
}

function toggleThemeQuick() {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    
    if (isDark) {
        document.documentElement.setAttribute('data-theme', 'light');
        document.body.classList.remove('dark-mode');
        localStorage.setItem('darkMode', 'disabled');
    } else {
        document.documentElement.setAttribute('data-theme', 'dark');
        document.body.classList.add('dark-mode');
        localStorage.setItem('darkMode', 'enabled');
    }
}
