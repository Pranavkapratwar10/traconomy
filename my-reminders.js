// My Reminders JavaScript - Complete Functionality
let currentUserId = null;
let allReminders = [];
let currentFilter = 'all';
let editingReminderId = null;
let selectedPriority = 'medium';

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    getUserData();
    setupEventListeners();
});

// Get user data from URL
function getUserData() {
    const urlParams = new URLSearchParams(window.location.search);
    const userId = urlParams.get('userId');
    
    if (userId) {
        currentUserId = userId;
        localStorage.setItem('currentUserId', userId);
        loadReminders();
    } else {
        const storedUserId = localStorage.getItem('currentUserId');
        if (storedUserId) {
            currentUserId = storedUserId;
            loadReminders();
        } else {
            window.location.href = 'index.html';
        }
    }
}

// Setup event listeners
function setupEventListeners() {
    // Character count for note
    const noteInput = document.getElementById('reminderNote');
    if (noteInput) {
        noteInput.addEventListener('input', function() {
            document.getElementById('charCount').textContent = this.value.length;
        });
    }
}

// Load reminders from server
async function loadReminders() {
    if (!currentUserId) return;
    
    try {
        const response = await fetch(`/api/reminders/${currentUserId}`);
        if (response.ok) {
            const data = await response.json();
            allReminders = data.reminders || [];
            displayReminders();
        }
    } catch (error) {
        console.error('Error loading reminders:', error);
        showToast('❌ Failed to load reminders', 'error');
    }
}

// Display reminders
function displayReminders() {
    const grid = document.getElementById('remindersGrid');
    const emptyState = document.getElementById('emptyState');
    
    let filtered = filterRemindersByStatus(allReminders, currentFilter);
    
    if (filtered.length === 0) {
        grid.style.display = 'none';
        emptyState.style.display = 'block';
        return;
    }
    
    grid.style.display = 'grid';
    emptyState.style.display = 'none';
    
    grid.innerHTML = filtered.map(reminder => createReminderCard(reminder)).join('');
}

// Filter reminders by status
function filterRemindersByStatus(reminders, status) {
    const today = new Date().toISOString().split('T')[0];
    
    return reminders.filter(reminder => {
        if (status === 'all') return true;
        if (status === 'completed') return reminder.completed === 1;
        if (reminder.completed === 1) return false;
        
        const reminderDate = reminder.reminder_date;
        
        if (status === 'today') return reminderDate === today;
        if (status === 'upcoming') return reminderDate > today;
        if (status === 'overdue') return reminderDate < today;
        
        return true;
    });
}

// Create reminder card HTML
function createReminderCard(reminder) {
    const date = new Date(reminder.reminder_date);
    const formattedDate = date.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric', 
        year: 'numeric' 
    });
    
    let timeDisplay = '';
    if (reminder.reminder_time) {
        const time = new Date(`2000-01-01T${reminder.reminder_time}`);
        timeDisplay = ` at ${time.toLocaleTimeString('en-US', { 
            hour: 'numeric', 
            minute: '2-digit',
            hour12: true 
        })}`;
    }
    
    const status = getStatus(reminder);
    const priorityIcon = {
        'low': '🟢',
        'medium': '🟡',
        'high': '🔴'
    }[reminder.priority] || '🟡';
    
    return `
        <div class="reminder-card">
            <div class="reminder-header">
                <h3 class="reminder-title">${reminder.title}</h3>
                <span class="priority-badge ${reminder.priority}">
                    ${priorityIcon} ${reminder.priority}
                </span>
            </div>
            
            <div class="reminder-date">
                📅 ${formattedDate}${timeDisplay}
            </div>
            
            ${reminder.note ? `<div class="reminder-note">${reminder.note}</div>` : ''}
            
            <span class="status-badge ${status}">${status}</span>
            
            <div class="reminder-actions">
                ${reminder.completed === 0 ? `
                    <button class="action-btn complete-btn" onclick="completeReminder(${reminder.id})">
                        ✓ Complete
                    </button>
                ` : ''}
                <button class="action-btn edit-btn" onclick="editReminder(${reminder.id})">
                    ✏️ Edit
                </button>
                <button class="action-btn delete-btn" onclick="deleteReminder(${reminder.id})">
                    🗑️ Delete
                </button>
            </div>
        </div>
    `;
}

// Get reminder status
function getStatus(reminder) {
    if (reminder.completed === 1) return 'completed';
    
    const today = new Date().toISOString().split('T')[0];
    const reminderDate = reminder.reminder_date;
    
    if (reminderDate === today) return 'today';
    if (reminderDate > today) return 'upcoming';
    return 'overdue';
}

// Filter reminders
function filterReminders(filter) {
    currentFilter = filter;
    
    // Update active button
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.filter === filter) {
            btn.classList.add('active');
        }
    });
    
    displayReminders();
}

// Open add reminder modal
function openAddReminderModal() {
    editingReminderId = null;
    selectedPriority = 'medium';
    
    document.getElementById('modalTitle').textContent = 'Add New Reminder';
    document.getElementById('reminderForm').reset();
    document.getElementById('charCount').textContent = '0';
    
    // Set default priority
    document.querySelectorAll('.priority-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.priority === 'medium') {
            btn.classList.add('active');
        }
    });
    
    showModal();
}

// Edit reminder
function editReminder(id) {
    const reminder = allReminders.find(r => r.id === id);
    if (!reminder) return;
    
    editingReminderId = id;
    selectedPriority = reminder.priority;
    
    document.getElementById('modalTitle').textContent = 'Edit Reminder';
    document.getElementById('reminderTitle').value = reminder.title;
    document.getElementById('reminderNote').value = reminder.note || '';
    document.getElementById('reminderDate').value = reminder.reminder_date;
    document.getElementById('charCount').textContent = (reminder.note || '').length;
    
    // Set time if available
    if (reminder.reminder_time) {
        const time = new Date(`2000-01-01T${reminder.reminder_time}`);
        let hours = time.getHours();
        const minutes = time.getMinutes();
        const ampm = hours >= 12 ? 'PM' : 'AM';
        hours = hours % 12 || 12;
        
        document.getElementById('reminderHour').value = hours;
        document.getElementById('reminderMinute').value = minutes.toString().padStart(2, '0');
        document.getElementById('reminderAmPm').value = ampm;
    }
    
    // Set priority
    document.querySelectorAll('.priority-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.priority === reminder.priority) {
            btn.classList.add('active');
        }
    });
    
    showModal();
}

// Save reminder
async function saveReminder(event) {
    event.preventDefault();
    
    const title = document.getElementById('reminderTitle').value.trim();
    const note = document.getElementById('reminderNote').value.trim();
    const date = document.getElementById('reminderDate').value;
    
    // Get time
    const hour = document.getElementById('reminderHour').value;
    const minute = document.getElementById('reminderMinute').value;
    const ampm = document.getElementById('reminderAmPm').value;
    
    let time24 = null;
    if (hour && minute) {
        let hour24 = parseInt(hour);
        if (ampm === 'PM' && hour24 !== 12) hour24 += 12;
        if (ampm === 'AM' && hour24 === 12) hour24 = 0;
        time24 = `${hour24.toString().padStart(2, '0')}:${minute.padStart(2, '0')}:00`;
    }
    
    const reminderData = {
        userId: currentUserId,
        title,
        note,
        reminderDate: date,
        reminderTime: time24,
        category: 'other',
        priority: selectedPriority
    };
    
    try {
        let response;
        if (editingReminderId) {
            response = await fetch(`/api/reminders/${editingReminderId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...reminderData, completed: 0 })
            });
        } else {
            response = await fetch('/api/reminders', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(reminderData)
            });
        }
        
        if (response.ok) {
            showToast(editingReminderId ? '✓ Reminder updated!' : '✓ Reminder created!', 'success');
            closeModal();
            loadReminders();
        } else {
            throw new Error('Failed to save reminder');
        }
    } catch (error) {
        console.error('Error saving reminder:', error);
        showToast('❌ Failed to save reminder', 'error');
    }
}

// Complete reminder
async function completeReminder(id) {
    if (!confirm('Mark this reminder as complete?')) return;
    
    try {
        const response = await fetch(`/api/reminders/${id}/complete`, {
            method: 'PUT'
        });
        
        if (response.ok) {
            showToast('✓ Reminder completed!', 'success');
            loadReminders();
        } else {
            throw new Error('Failed to complete reminder');
        }
    } catch (error) {
        console.error('Error completing reminder:', error);
        showToast('❌ Failed to complete reminder', 'error');
    }
}

// Delete reminder
async function deleteReminder(id) {
    if (!confirm('Are you sure you want to delete this reminder?')) return;
    
    try {
        const response = await fetch(`/api/reminders/${id}`, {
            method: 'DELETE'
        });
        
        if (response.ok) {
            showToast('✓ Reminder deleted!', 'success');
            loadReminders();
        } else {
            throw new Error('Failed to delete reminder');
        }
    } catch (error) {
        console.error('Error deleting reminder:', error);
        showToast('❌ Failed to delete reminder', 'error');
    }
}

// Set priority
function setPriority(priority) {
    selectedPriority = priority;
    document.querySelectorAll('.priority-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.priority === priority) {
            btn.classList.add('active');
        }
    });
}

// Show modal
function showModal() {
    document.getElementById('modalOverlay').classList.add('show');
    document.getElementById('reminderModal').classList.add('show');
}

// Close modal
function closeModal() {
    document.getElementById('modalOverlay').classList.remove('show');
    document.getElementById('reminderModal').classList.remove('show');
}

// Show toast notification
function showToast(message, type) {
    const toast = document.getElementById('toast');
    const icon = document.getElementById('toastIcon');
    const msg = document.getElementById('toastMessage');
    
    icon.textContent = type === 'success' ? '✓' : '❌';
    msg.textContent = message;
    
    toast.classList.add('show');
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// Go back to dashboard
function goBackToDashboard() {
    const userId = currentUserId || localStorage.getItem('currentUserId');
    if (userId) {
        window.location.href = `welcome.html?userId=${userId}`;
    } else {
        window.location.href = 'welcome.html';
    }
}
