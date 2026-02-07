// Admin Panel JavaScript
let currentUser = null;
let allUsers = [];

// Check admin authentication
document.addEventListener('DOMContentLoaded', function() {
    checkAdminAuth();
    loadTheme();
    loadDashboardStats();
    loadUsers();
    
    // Email form submission
    document.getElementById('emailForm').addEventListener('submit', sendEmail);
    
    // Character count for email body
    document.getElementById('emailBody').addEventListener('input', function() {
        document.getElementById('emailCharCount').textContent = this.value.length;
    });
});

function checkAdminAuth() {
    const adminAuth = sessionStorage.getItem('adminAuth');
    if (!adminAuth) {
        window.location.href = '/';
    }
}

function logout() {
    if (confirm('Are you sure you want to logout?')) {
        sessionStorage.removeItem('adminAuth');
        window.location.href = '/';
    }
}

// Theme Management
function loadTheme() {
    const theme = localStorage.getItem('adminTheme') || 'light';
    if (theme === 'dark') {
        document.body.classList.add('dark-theme');
        document.getElementById('themeIcon').textContent = '☀️';
    }
}

function toggleTheme() {
    document.body.classList.toggle('dark-theme');
    const isDark = document.body.classList.contains('dark-theme');
    localStorage.setItem('adminTheme', isDark ? 'dark' : 'light');
    document.getElementById('themeIcon').textContent = isDark ? '☀️' : '🌙';
}

// Load Dashboard Stats
async function loadDashboardStats() {
    try {
        // Get all users
        const usersResponse = await fetch('/api/admin/users');
        const usersData = await usersResponse.json();
        document.getElementById('totalUsers').textContent = usersData.users.length;
        
        // Get total transactions
        const transResponse = await fetch('/api/admin/transactions/count');
        const transData = await transResponse.json();
        document.getElementById('totalTransactions').textContent = transData.count;
        
        // Get active reminders
        const remindersResponse = await fetch('/api/admin/reminders/count');
        const remindersData = await remindersResponse.json();
        document.getElementById('activeReminders').textContent = remindersData.count;
        
        // Get active goals
        const goalsResponse = await fetch('/api/admin/goals/count');
        const goalsData = await goalsResponse.json();
        document.getElementById('activeGoals').textContent = goalsData.count;
        
    } catch (error) {
        console.error('Error loading stats:', error);
    }
}

// Load Users
async function loadUsers() {
    try {
        const response = await fetch('/api/admin/users');
        const data = await response.json();
        allUsers = data.users;
        displayUsers(allUsers);
    } catch (error) {
        console.error('Error loading users:', error);
        showToast('Failed to load users', 'error');
    }
}

function displayUsers(users) {
    const tbody = document.getElementById('usersTableBody');
    
    if (users.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; padding: 40px;">No users found</td></tr>';
        return;
    }
    
    tbody.innerHTML = users.map(user => `
        <tr>
            <td>${user.id}</td>
            <td>${user.fullname}</td>
            <td>${user.email}</td>
            <td>${user.mobile}</td>
            <td>${formatDate(user.created_at)}</td>
            <td>
                <button class="action-btn view-btn" onclick="viewUserDetails(${user.id})">
                    👁️ View
                </button>
                <button class="action-btn email-btn" onclick="openEmailModal('${user.email}', '${user.fullname}')">
                    📧 Email
                </button>
            </td>
        </tr>
    `).join('');
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

// View User Details
async function viewUserDetails(userId) {
    try {
        const response = await fetch(`/api/admin/user/${userId}/details`);
        const data = await response.json();
        
        const content = document.getElementById('userDetailsContent');
        content.innerHTML = `
            <div class="detail-section">
                <h3>👤 Personal Information</h3>
                <div class="detail-grid">
                    <div class="detail-item">
                        <div class="detail-label">Full Name</div>
                        <div class="detail-value">${data.user.fullname}</div>
                    </div>
                    <div class="detail-item">
                        <div class="detail-label">Email</div>
                        <div class="detail-value">${data.user.email}</div>
                    </div>
                    <div class="detail-item">
                        <div class="detail-label">Mobile</div>
                        <div class="detail-value">${data.user.mobile}</div>
                    </div>
                    <div class="detail-item">
                        <div class="detail-label">Joined Date</div>
                        <div class="detail-value">${formatDate(data.user.created_at)}</div>
                    </div>
                </div>
            </div>
            
            <div class="detail-section">
                <h3>📊 Activity Summary</h3>
                <div class="detail-grid">
                    <div class="detail-item">
                        <div class="detail-label">Total Transactions</div>
                        <div class="detail-value">${data.stats.transactions}</div>
                    </div>
                    <div class="detail-item">
                        <div class="detail-label">Total Savings</div>
                        <div class="detail-value">$${data.stats.totalSavings.toFixed(2)}</div>
                    </div>
                    <div class="detail-item">
                        <div class="detail-label">Total Expenses</div>
                        <div class="detail-value">$${data.stats.totalExpenses.toFixed(2)}</div>
                    </div>
                    <div class="detail-item">
                        <div class="detail-label">Active Reminders</div>
                        <div class="detail-value">${data.stats.reminders}</div>
                    </div>
                    <div class="detail-item">
                        <div class="detail-label">Active Goals</div>
                        <div class="detail-value">${data.stats.goals}</div>
                    </div>
                </div>
            </div>
        `;
        
        document.getElementById('userDetailsModal').classList.add('show');
    } catch (error) {
        console.error('Error loading user details:', error);
        showToast('Failed to load user details', 'error');
    }
}

function closeUserDetailsModal() {
    document.getElementById('userDetailsModal').classList.remove('show');
}

// Email Modal
function openEmailModal(email, name) {
    currentUser = { email, name };
    document.getElementById('recipientEmail').value = email;
    document.getElementById('recipientName').textContent = `Sending to: ${name}`;
    document.getElementById('emailSubject').value = '';
    document.getElementById('emailBody').value = '';
    document.getElementById('emailCharCount').textContent = '0';
    document.getElementById('emailMessage').style.display = 'none';
    document.getElementById('emailModal').classList.add('show');
}

function closeEmailModal() {
    document.getElementById('emailModal').classList.remove('show');
    currentUser = null;
}

async function sendEmail(e) {
    e.preventDefault();
    
    const subject = document.getElementById('emailSubject').value.trim();
    const body = document.getElementById('emailBody').value.trim();
    
    if (!subject || !body) {
        showMessage('Please fill in all fields', 'error');
        return;
    }
    
    // Show sending message
    showMessage('Sending email...', 'info');
    
    try {
        const response = await fetch('/api/admin/send-email', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                to: currentUser.email,
                name: currentUser.name,
                subject,
                body
            })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showMessage('✓ Email sent successfully!', 'success');
            
            // Show acknowledgment toast
            setTimeout(() => {
                closeEmailModal();
                showToast(`Email delivered to ${currentUser.name} (${currentUser.email})`, 'success');
                
                // Show acknowledgment modal
                showAcknowledgment(currentUser.name, currentUser.email, subject);
            }, 1500);
        } else {
            showMessage(data.error || 'Failed to send email', 'error');
        }
    } catch (error) {
        console.error('Error sending email:', error);
        showMessage('Network error. Failed to send email', 'error');
    }
}

function showAcknowledgment(name, email, subject) {
    const acknowledgment = document.createElement('div');
    acknowledgment.className = 'acknowledgment-modal';
    acknowledgment.innerHTML = `
        <div class="acknowledgment-content">
            <div class="acknowledgment-icon">✓</div>
            <h2>Email Sent Successfully!</h2>
            <div class="acknowledgment-details">
                <p><strong>Recipient:</strong> ${name}</p>
                <p><strong>Email:</strong> ${email}</p>
                <p><strong>Subject:</strong> ${subject}</p>
                <p><strong>Status:</strong> <span class="status-delivered">Delivered</span></p>
                <p class="timestamp">Sent at ${new Date().toLocaleString()}</p>
            </div>
            <button class="btn-acknowledge" onclick="closeAcknowledgment()">OK, Got it!</button>
        </div>
    `;
    document.body.appendChild(acknowledgment);
    
    // Show with animation
    setTimeout(() => {
        acknowledgment.classList.add('show');
    }, 100);
}

function closeAcknowledgment() {
    const acknowledgment = document.querySelector('.acknowledgment-modal');
    if (acknowledgment) {
        acknowledgment.classList.remove('show');
        setTimeout(() => {
            acknowledgment.remove();
        }, 300);
    }
}

function showMessage(message, type) {
    const messageEl = document.getElementById('emailMessage');
    messageEl.textContent = message;
    messageEl.className = `email-message ${type}`;
    messageEl.style.display = 'block';
}

function showToast(message, type) {
    const toast = document.getElementById('toast');
    const icon = document.getElementById('toastIcon');
    const msg = document.getElementById('toastMessage');
    
    const icons = {
        success: '✅',
        error: '❌',
        info: 'ℹ️'
    };
    
    icon.textContent = icons[type] || 'ℹ️';
    msg.textContent = message;
    
    toast.classList.add('show');
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}
