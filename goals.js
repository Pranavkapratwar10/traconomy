// Goals Page JavaScript
let currentUserId = null;
let currentUserSettings = {
    theme: 'light',
    currency: 'USD',
    currency_symbol: '$'
};
let allGoals = [];
let editingGoalId = null;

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

// Initialize page
document.addEventListener('DOMContentLoaded', function() {
    initializeDarkMode();
    getUserData();
    
    // Setup form submission
    document.getElementById('goalForm').addEventListener('submit', handleGoalSubmit);
    
    // Set minimum dates
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('startDate').value = today;
    document.getElementById('startDate').min = today;
    document.getElementById('endDate').min = today;
    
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

// Get user data from URL
function getUserData() {
    const urlParams = new URLSearchParams(window.location.search);
    const userId = urlParams.get('userId');
    
    if (userId) {
        currentUserId = userId;
        localStorage.setItem('currentUserId', userId);
        fetchUserData(userId);
    } else {
        const storedUserId = localStorage.getItem('currentUserId');
        if (storedUserId) {
            currentUserId = storedUserId;
            fetchUserData(storedUserId);
        } else {
            window.location.href = 'index.html';
        }
    }
}

// Fetch user data
async function fetchUserData(userId) {
    try {
        const response = await fetch(`/api/user/${userId}`);
        if (response.ok) {
            const userData = await response.json();
            displayUserData(userData);
            loadGoals();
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

// Display user data
function displayUserData(user) {
    currentUserId = user.id;
    currentUserSettings = {
        theme: user.theme || 'light',
        currency: user.currency || 'USD',
        currency_symbol: user.currency_symbol || '$'
    };
    
    // Update currency symbol
    document.getElementById('currencySymbol').textContent = currentUserSettings.currency_symbol;
}

// Load goals
async function loadGoals() {
    showLoading();
    try {
        const response = await fetch(`/api/goals/${currentUserId}`);
        if (response.ok) {
            const data = await response.json();
            allGoals = data.goals || [];
            displayGoals(allGoals);
        } else {
            console.error('Failed to load goals');
        }
    } catch (error) {
        console.error('Error loading goals:', error);
    } finally {
        hideLoading();
    }
}

// Display goals
function displayGoals(goals) {
    const goalsGrid = document.getElementById('goalsGrid');
    const emptyState = document.getElementById('emptyState');
    
    if (!goals || goals.length === 0) {
        goalsGrid.style.display = 'none';
        emptyState.style.display = 'block';
        return;
    }
    
    goalsGrid.style.display = 'grid';
    emptyState.style.display = 'none';
    
    goalsGrid.innerHTML = goals.map(goal => createGoalCard(goal)).join('');
}

// Create goal card HTML
function createGoalCard(goal) {
    const currentAmount = parseFloat(goal.current_amount) || 0;
    const targetAmount = parseFloat(goal.target_amount) || 1;
    const progress = (currentAmount / targetAmount) * 100;
    const progressCapped = Math.min(progress, 100);
    const isCompleted = goal.status === 'completed';
    
    const startDate = new Date(goal.start_date).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
    });
    const endDate = new Date(goal.end_date).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
    });
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const targetDate = new Date(goal.end_date);
    targetDate.setHours(0, 0, 0, 0);
    const daysLeft = Math.ceil((targetDate - today) / (1000 * 60 * 60 * 24));
    
    const remaining = Math.max(0, targetAmount - currentAmount);
    
    return `
        <div class="goal-card ${isCompleted ? 'completed' : ''}">
            <div class="goal-status-badge ${goal.status}">
                ${isCompleted ? '✓ Completed' : '🎯 Active'}
            </div>
            
            <div class="goal-header">
                <h3 class="goal-title">${escapeHtml(goal.title)}</h3>
                ${goal.category ? `<div class="goal-category">${escapeHtml(goal.category)}</div>` : ''}
            </div>
            
            <div class="goal-dates">
                <div class="date-item">
                    <span class="date-label">Start Date</span>
                    <span class="date-value">${startDate}</span>
                </div>
                <div class="date-item">
                    <span class="date-label">Target Date</span>
                    <span class="date-value">${endDate}</span>
                </div>
            </div>
            
            <div class="goal-progress">
                <div class="progress-header">
                    <div>
                        <div class="progress-amount">${formatCurrency(currentAmount)}</div>
                        <div class="progress-target">of ${formatCurrency(targetAmount)}</div>
                    </div>
                    <div class="progress-percentage">${progressCapped.toFixed(1)}%</div>
                </div>
                
                <div class="progress-bar-container">
                    <div class="progress-bar-fill ${isCompleted ? 'completed' : ''}" 
                         style="width: ${progressCapped}%"></div>
                </div>
                
                <div class="progress-stats">
                    <div class="stat-item">
                        <div class="stat-label">Remaining</div>
                        <div class="stat-value">${formatCurrency(remaining)}</div>
                    </div>
                    <div class="stat-item">
                        <div class="stat-label">Days Left</div>
                        <div class="stat-value">${daysLeft > 0 ? daysLeft : (daysLeft === 0 ? 'Today' : 'Overdue')}</div>
                    </div>
                </div>
            </div>
            
            <div class="goal-actions">
                ${!isCompleted ? `
                    <button class="goal-btn add-savings-btn" onclick="addSavingsToGoal(${goal.id})">
                        💰 Add Savings
                    </button>
                ` : ''}
                <button class="goal-btn delete-goal-btn" onclick="deleteGoal(${goal.id})">
                    🗑️ Delete
                </button>
            </div>
        </div>
    `;
}

// Show add goal modal
function showAddGoalModal() {
    document.getElementById('goalModal').classList.add('show');
    document.getElementById('goalForm').reset();
    document.getElementById('modalTitle').textContent = 'Create New Goal';
    document.getElementById('goalMessage').style.display = 'none';
    
    // Set default dates
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('startDate').value = today;
    
    // Prevent body scroll
    document.body.style.overflow = 'hidden';
}

// Close goal modal
function closeGoalModal() {
    document.getElementById('goalModal').classList.remove('show');
    document.getElementById('goalMessage').style.display = 'none';
    document.body.style.overflow = '';
}

// Handle goal form submission
async function handleGoalSubmit(e) {
    e.preventDefault();
    
    const title = document.getElementById('goalTitle').value.trim();
    const category = document.getElementById('goalCategory').value;
    const targetAmount = parseFloat(document.getElementById('targetAmount').value);
    const startDate = document.getElementById('startDate').value;
    const endDate = document.getElementById('endDate').value;
    
    // Validation
    if (!title || !category || !targetAmount || !startDate || !endDate) {
        showGoalMessage('error', 'Please fill in all fields');
        return;
    }
    
    if (targetAmount <= 0) {
        showGoalMessage('error', 'Target amount must be greater than 0');
        return;
    }
    
    if (new Date(endDate) <= new Date(startDate)) {
        showGoalMessage('error', 'End date must be after start date');
        return;
    }
    
    showLoading();
    
    try {
        const response = await fetch('/api/goals', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                userId: currentUserId,
                title: title,
                category: category,
                targetAmount: targetAmount,
                startDate: startDate,
                endDate: endDate
            })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showGoalMessage('success', '✓ Goal created successfully!');
            setTimeout(() => {
                closeGoalModal();
                loadGoals();
            }, 1500);
        } else {
            showGoalMessage('error', data.error || 'Failed to create goal');
        }
    } catch (error) {
        console.error('Error creating goal:', error);
        showGoalMessage('error', 'Error creating goal');
    } finally {
        hideLoading();
    }
}

// Add savings to goal
async function addSavingsToGoal(goalId) {
    const amount = prompt('Enter savings amount to add to this goal:');
    
    if (!amount || isNaN(amount) || parseFloat(amount) <= 0) {
        alert('Please enter a valid amount');
        return;
    }
    
    showLoading();
    
    try {
        const response = await fetch(`/api/goals/${goalId}/progress`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                amount: parseFloat(amount)
            })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            if (data.isCompleted) {
                alert('🎉 Congratulations! You\'ve completed your goal! Check your email for confirmation.');
            } else {
                alert('✓ Savings added successfully!');
            }
            loadGoals();
        } else {
            alert(data.error || 'Failed to update goal');
        }
    } catch (error) {
        console.error('Error updating goal:', error);
        alert('Error updating goal');
    } finally {
        hideLoading();
    }
}

// Delete goal
async function deleteGoal(goalId) {
    if (!confirm('Are you sure you want to delete this goal?')) {
        return;
    }
    
    showLoading();
    
    try {
        const response = await fetch(`/api/goals/${goalId}`, {
            method: 'DELETE'
        });
        
        const data = await response.json();
        
        if (response.ok) {
            alert('✓ Goal deleted successfully');
            loadGoals();
        } else {
            alert(data.error || 'Failed to delete goal');
        }
    } catch (error) {
        console.error('Error deleting goal:', error);
        alert('Error deleting goal');
    } finally {
        hideLoading();
    }
}

// Show goal message
function showGoalMessage(type, message) {
    const messageDiv = document.getElementById('goalMessage');
    messageDiv.className = `goal-message ${type}`;
    messageDiv.textContent = message;
    messageDiv.style.display = 'block';
    
    setTimeout(() => {
        messageDiv.style.display = 'none';
    }, 5000);
}

// Format currency
function formatCurrency(amount) {
    return `${currentUserSettings.currency_symbol}${parseFloat(amount).toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    })}`;
}

// Escape HTML
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Show loading
function showLoading() {
    document.getElementById('loadingOverlay').classList.add('show');
}

// Hide loading
function hideLoading() {
    document.getElementById('loadingOverlay').classList.remove('show');
}

// Go back to dashboard
function goBackToDashboard() {
    const urlParams = new URLSearchParams(window.location.search);
    const userId = urlParams.get('userId') || currentUserId;
    
    if (userId) {
        window.location.href = `welcome.html?userId=${userId}`;
    } else {
        window.location.href = 'welcome.html';
    }
}
