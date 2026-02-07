// Reports Page JavaScript
// Note: currentUserId is declared in global-navigation.js
let allTransactions = [];
let filteredTransactions = [];
let currentPage = 1;
let itemsPerPage = 10;
let sortColumn = -1;
let sortDirection = 'asc';
let currentUserSettings = {
    theme: 'light',
    currency: 'USD',
    currency_symbol: '$'
};

// Initialize page
document.addEventListener('DOMContentLoaded', function() {
    getUserData();
    
    // Close dropdown when clicking outside
    document.addEventListener('click', function(event) {
        const profileMini = document.querySelector('.profile-mini');
        const dropdown = document.getElementById('profileDropdown');
        
        if (profileMini && dropdown && !profileMini.contains(event.target) && !dropdown.contains(event.target)) {
            closeProfile();
        }
    });
});

// Get user data from URL parameters
function getUserData() {
    const urlParams = new URLSearchParams(window.location.search);
    let userId = urlParams.get('userId');
    
    // If no userId in URL, try sessionStorage
    if (!userId) {
        userId = sessionStorage.getItem('userId');
        console.log('📌 No userId in URL, checking sessionStorage:', userId);
    }
    
    if (userId) {
        console.log('✅ Found userId:', userId);
        fetchUserData(userId);
    } else {
        console.error('❌ No userId found, redirecting to home');
        alert('Please login first');
        window.location.href = '/';
    }
}

// Fetch user data from server
async function fetchUserData(userId) {
    try {
        console.log('🔍 Fetching user data for userId:', userId);
        const response = await fetch(`/api/user/${userId}`);
        
        console.log('📡 Response status:', response.status);
        
        if (response.ok) {
            const userData = await response.json();
            console.log('✅ User data loaded:', userData);
            displayUserData(userData);
            loadTransactions();
        } else {
            console.error('❌ Failed to fetch user data, status:', response.status);
            // Don't redirect, just show error and continue
            showToast('Failed to load user data. Continuing anyway...', 'error');
            currentUserId = userId;
            loadTransactions();
        }
    } catch (error) {
        console.error('❌ Error fetching user data:', error);
        // Don't redirect, just show error and continue
        showToast('Error loading user data. Continuing anyway...', 'error');
        currentUserId = userId;
        loadTransactions();
    }
}

// Display user data
function displayUserData(user) {
    currentUserId = user.id;
    
    console.log('👤 Displaying user data for:', user.fullname);
    
    // Apply user's theme preference
    const theme = user.theme || 'light';
    applyTheme(theme);
    
    // Store user currency settings
    currentUserSettings = {
        theme: theme,
        currency: user.currency || 'USD',
        currency_symbol: user.currency_symbol || '$'
    };
    
    console.log('✅ User data displayed, theme applied:', theme);
}

// Apply theme
function applyTheme(theme) {
    const body = document.body;
    if (theme === 'dark') {
        body.classList.add('dark-theme');
    } else {
        body.classList.remove('dark-theme');
    }
}

// Currency formatting function
function formatCurrency(amount) {
    const numAmount = parseFloat(amount) || 0;
    return `${currentUserSettings.currency_symbol}${numAmount.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    })}`;
}

// Generate avatar color
function generateAvatarColor(name) {
    const colors = [
        'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
        'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
        'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
        'linear-gradient(135deg, #fa709a 0%, #fee140 100%)'
    ];
    
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
        hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    
    const colorIndex = Math.abs(hash) % colors.length;
    const selectedColor = colors[colorIndex];
    
    document.getElementById('miniAvatar').style.background = selectedColor;
    document.getElementById('avatarCircle').style.background = selectedColor;
}

// Load transactions
async function loadTransactions() {
    try {
        console.log('🔍 Loading transactions for user:', currentUserId);
        showLoading();
        
        const [transactionsResponse, summaryResponse] = await Promise.all([
            fetch(`/api/transactions/${currentUserId}`),
            fetch(`/api/transactions/${currentUserId}/monthly-summary`)
        ]);
        
        console.log('📡 Transactions response:', transactionsResponse.status);
        console.log('📡 Summary response:', summaryResponse.status);
        
        if (transactionsResponse.ok && summaryResponse.ok) {
            const transactionsData = await transactionsResponse.json();
            const summaryData = await summaryResponse.json();
            
            allTransactions = transactionsData.transactions || [];
            filteredTransactions = [...allTransactions];
            
            console.log('✅ Loaded transactions:', allTransactions.length);
            console.log('✅ Monthly summary:', summaryData);
            
            displayMonthlySummary(summaryData);
            populateCategoryFilter();
            displayTransactions();
            updatePagination();
        } else {
            console.error('❌ Failed to load transactions');
            showToastNotification('Failed to load transactions', 'error');
        }
    } catch (error) {
        console.error('❌ Error loading transactions:', error);
        showToastNotification('Network error loading transactions', 'error');
    }
}

// Show loading state
function showLoading() {
    const tbody = document.getElementById('transactionsTableBody');
    tbody.innerHTML = '<tr><td colspan="7" class="loading">Loading transactions...</td></tr>';
}

// Display monthly summary
function displayMonthlySummary(summary) {
    const totalSavings = summary.totalSavings || 0;
    const totalExpenses = summary.totalExpenses || 0;
    const netBalance = totalSavings - totalExpenses;
    
    document.getElementById('totalSavings').textContent = formatCurrency(totalSavings);
    document.getElementById('totalExpenses').textContent = formatCurrency(totalExpenses);
    document.getElementById('netBalance').textContent = formatCurrency(netBalance);
    
    // Update balance color
    const balanceElement = document.getElementById('netBalance');
    if (netBalance >= 0) {
        balanceElement.style.color = '#4caf50';
    } else {
        balanceElement.style.color = '#f44336';
    }
}

// Keep old function for backward compatibility
function displaySummary(summary) {
    displayMonthlySummary(summary);
}

// Populate category filter
function populateCategoryFilter() {
    const categoryFilter = document.getElementById('categoryFilter');
    const categories = [...new Set(allTransactions.map(t => t.category))].sort();
    
    // Clear existing options except "All Categories"
    categoryFilter.innerHTML = '<option value="">All Categories</option>';
    
    categories.forEach(category => {
        const option = document.createElement('option');
        option.value = category;
        option.textContent = formatCategoryName(category);
        categoryFilter.appendChild(option);
    });
}

// Format category name
function formatCategoryName(category) {
    return category.split('-').map(word => 
        word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
}

// Display transactions
function displayTransactions() {
    console.log('📋 Displaying transactions, filtered count:', filteredTransactions.length);
    
    const tbody = document.getElementById('transactionsTableBody');
    
    if (!tbody) {
        console.error('❌ transactionsTableBody element not found!');
        return;
    }
    
    if (filteredTransactions.length === 0) {
        console.log('⚠️ No transactions to display');
        tbody.innerHTML = '<tr><td colspan="7" style="text-align: center; padding: 40px; color: #666;">No transactions found</td></tr>';
        return;
    }
    
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const pageTransactions = filteredTransactions.slice(startIndex, endIndex);
    
    console.log('📄 Displaying page', currentPage, '- showing', pageTransactions.length, 'transactions');
    
    tbody.innerHTML = pageTransactions.map(transaction => `
        <tr>
            <td>${transaction.id}</td>
            <td>${formatDateTime(transaction.datetime)}</td>
            <td><span class="type-badge ${transaction.type}">${transaction.type}</span></td>
            <td>${formatCategoryName(transaction.category)}</td>
            <td>${transaction.description || '-'}</td>
            <td class="${transaction.type === 'saving' ? 'amount-positive' : 'amount-negative'}">
                ${transaction.type === 'saving' ? '+' : '-'}${formatCurrency(transaction.amount)}
            </td>
            <td>
                <div class="row-actions">
                    <button class="row-btn edit-btn" onclick="editTransaction(${transaction.id})">Edit</button>
                    <button class="row-btn delete-btn" onclick="deleteTransaction(${transaction.id})">Delete</button>
                </div>
            </td>
        </tr>
    `).join('');
    
    console.log('✅ Transactions displayed successfully');
}

// Format date time
function formatDateTime(datetime) {
    const date = new Date(datetime);
    return date.toLocaleString('en-US', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// Apply filters
function applyFilters() {
    const typeFilter = document.getElementById('typeFilter').value;
    const categoryFilter = document.getElementById('categoryFilter').value;
    const dateFromFilter = document.getElementById('dateFromFilter').value;
    const dateToFilter = document.getElementById('dateToFilter').value;
    
    filteredTransactions = allTransactions.filter(transaction => {
        // Type filter
        if (typeFilter && transaction.type !== typeFilter) return false;
        
        // Category filter
        if (categoryFilter && transaction.category !== categoryFilter) return false;
        
        // Date filters
        const transactionDate = new Date(transaction.datetime).toISOString().split('T')[0];
        if (dateFromFilter && transactionDate < dateFromFilter) return false;
        if (dateToFilter && transactionDate > dateToFilter) return false;
        
        return true;
    });
    
    currentPage = 1;
    displayTransactions();
    updatePagination();
}

// Clear filters
function clearFilters() {
    document.getElementById('typeFilter').value = '';
    document.getElementById('categoryFilter').value = '';
    document.getElementById('dateFromFilter').value = '';
    document.getElementById('dateToFilter').value = '';
    
    filteredTransactions = [...allTransactions];
    currentPage = 1;
    displayTransactions();
    updatePagination();
}

// Sort table
function sortTable(columnIndex) {
    if (sortColumn === columnIndex) {
        sortDirection = sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
        sortColumn = columnIndex;
        sortDirection = 'asc';
    }
    
    filteredTransactions.sort((a, b) => {
        let aValue, bValue;
        
        switch (columnIndex) {
            case 0: // ID
                aValue = a.id;
                bValue = b.id;
                break;
            case 1: // Date
                aValue = new Date(a.datetime);
                bValue = new Date(b.datetime);
                break;
            case 2: // Type
                aValue = a.type;
                bValue = b.type;
                break;
            case 3: // Category
                aValue = a.category;
                bValue = b.category;
                break;
            case 4: // Description
                aValue = a.description || '';
                bValue = b.description || '';
                break;
            case 5: // Amount
                aValue = a.amount;
                bValue = b.amount;
                break;
            default:
                return 0;
        }
        
        if (aValue < bValue) return sortDirection === 'asc' ? -1 : 1;
        if (aValue > bValue) return sortDirection === 'asc' ? 1 : -1;
        return 0;
    });
    
    // Update sort arrows
    document.querySelectorAll('.sort-arrow').forEach(arrow => {
        arrow.textContent = '↕️';
    });
    
    const currentArrow = document.querySelectorAll('.sort-arrow')[columnIndex];
    currentArrow.textContent = sortDirection === 'asc' ? '↑' : '↓';
    
    displayTransactions();
}

// Pagination
function updatePagination() {
    const totalPages = Math.ceil(filteredTransactions.length / itemsPerPage);
    const startItem = (currentPage - 1) * itemsPerPage + 1;
    const endItem = Math.min(currentPage * itemsPerPage, filteredTransactions.length);
    
    // Update info
    document.getElementById('paginationInfo').textContent = 
        `Showing ${startItem}-${endItem} of ${filteredTransactions.length} transactions`;
    
    // Update buttons
    document.getElementById('prevBtn').disabled = currentPage === 1;
    document.getElementById('nextBtn').disabled = currentPage === totalPages || totalPages === 0;
    
    // Update page numbers
    const pageNumbers = document.getElementById('pageNumbers');
    pageNumbers.innerHTML = '';
    
    const maxVisiblePages = 5;
    let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
    let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);
    
    if (endPage - startPage + 1 < maxVisiblePages) {
        startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }
    
    for (let i = startPage; i <= endPage; i++) {
        const pageBtn = document.createElement('span');
        pageBtn.className = `page-number ${i === currentPage ? 'active' : ''}`;
        pageBtn.textContent = i;
        pageBtn.onclick = () => goToPage(i);
        pageNumbers.appendChild(pageBtn);
    }
}

function changePage(direction) {
    const totalPages = Math.ceil(filteredTransactions.length / itemsPerPage);
    const newPage = currentPage + direction;
    
    if (newPage >= 1 && newPage <= totalPages) {
        currentPage = newPage;
        displayTransactions();
        updatePagination();
    }
}

function goToPage(page) {
    currentPage = page;
    displayTransactions();
    updatePagination();
}

// Download CSV
function downloadCSV() {
    if (filteredTransactions.length === 0) {
        showToastNotification('No transactions to download', 'error');
        return;
    }
    
    const headers = ['ID', 'Date & Time', 'Type', 'Category', 'Description', 'Amount'];
    const csvContent = [
        headers.join(','),
        ...filteredTransactions.map(transaction => [
            transaction.id,
            `"${formatDateTime(transaction.datetime)}"`,
            transaction.type,
            `"${formatCategoryName(transaction.category)}"`,
            `"${transaction.description || ''}"`,
            formatCurrency(transaction.amount)
        ].join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    link.setAttribute('href', url);
    link.setAttribute('download', `transactions_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    showToastNotification('CSV file downloaded successfully!', 'success');
}

// Refresh data
function refreshData() {
    loadTransactions();
    showToastNotification('Data refreshed successfully!', 'success');
}

// Edit transaction (now functional)
async function editTransaction(id) {
    try {
        // Find the transaction in our data
        const transaction = allTransactions.find(t => t.id === id);
        if (!transaction) {
            showToastNotification('Transaction not found', 'error');
            return;
        }
        
        // Show edit modal
        showEditTransactionModal(transaction);
    } catch (error) {
        console.error('Error editing transaction:', error);
        showToastNotification('Error loading transaction for edit', 'error');
    }
}

// Delete transaction (now functional)
async function deleteTransaction(id) {
    if (!confirm('Are you sure you want to delete this transaction? This action cannot be undone.')) {
        return;
    }
    
    try {
        const response = await fetch(`/api/transactions/${id}`, {
            method: 'DELETE'
        });
        
        const result = await response.json();
        
        if (response.ok) {
            showToastNotification('Transaction deleted successfully!', 'success');
            
            // Remove from local arrays
            allTransactions = allTransactions.filter(t => t.id !== id);
            filteredTransactions = filteredTransactions.filter(t => t.id !== id);
            
            // Refresh display
            displayTransactions();
            updatePagination();
            
            // Recalculate and update summary
            const savingsTotal = allTransactions
                .filter(t => t.type === 'saving')
                .reduce((sum, t) => sum + parseFloat(t.amount), 0);
            const expensesTotal = allTransactions
                .filter(t => t.type === 'expense')
                .reduce((sum, t) => sum + parseFloat(t.amount), 0);
            const balance = savingsTotal - expensesTotal;
            
            displaySummary({
                saving: savingsTotal,
                expense: expensesTotal,
                balance: balance
            });
        } else {
            showToastNotification(result.error || 'Failed to delete transaction', 'error');
        }
    } catch (error) {
        console.error('Error deleting transaction:', error);
        showToastNotification('Network error. Please try again.', 'error');
    }
}

// Profile functions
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

function editProfile() {
    showToastNotification('Edit Profile functionality coming soon!', 'error');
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
            window.location.href = 'index.html';
        }, 500);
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

// Toast notification
function showToastNotification(message, type) {
    const toast = document.getElementById('toastNotification');
    const icon = document.getElementById('toastIcon');
    const messageEl = document.getElementById('toastMessage');
    
    messageEl.textContent = message;
    
    if (type === 'success') {
        icon.textContent = '✅';
        toast.className = 'toast-notification success';
    } else if (type === 'error') {
        icon.textContent = '❌';
        toast.className = 'toast-notification error';
    }
    
    toast.classList.add('show');
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 4000);
}

// Edit Transaction Modal Functions
let currentEditTransactionId = null;
let currentEditTransactionType = 'saving';

function showEditTransactionModal(transaction) {
    const modal = document.getElementById('editTransactionModal');
    currentEditTransactionId = transaction.id;
    
    // Populate form with transaction data
    document.getElementById('editAmount').value = transaction.amount;
    document.getElementById('editCategory').value = transaction.category;
    document.getElementById('editDescription').value = transaction.description || '';
    
    // Format datetime for input
    const date = new Date(transaction.datetime);
    const formattedDate = date.toISOString().slice(0, 16);
    document.getElementById('editDatetime').value = formattedDate;
    
    // Set transaction type
    setEditTransactionType(transaction.type);
    
    // Populate categories
    populateEditCategories();
    
    modal.classList.add('show');
}

function closeEditTransactionModal() {
    const modal = document.getElementById('editTransactionModal');
    modal.classList.remove('show');
    
    // Clear form
    document.getElementById('editTransactionForm').reset();
    currentEditTransactionId = null;
    
    // Clear any messages
    const messageElement = document.getElementById('editTransactionMessage');
    messageElement.style.display = 'none';
    messageElement.className = 'transaction-message';
}

function setEditTransactionType(type) {
    currentEditTransactionType = type;
    
    // Update button states
    document.querySelectorAll('.type-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    
    document.querySelector(`.type-btn.${type}`).classList.add('active');
    
    // Update categories
    populateEditCategories();
}

function populateEditCategories() {
    const categorySelect = document.getElementById('editCategory');
    const currentValue = categorySelect.value;
    
    // Clear existing options
    categorySelect.innerHTML = '<option value="">Select Category</option>';
    
    // Define categories based on type
    let categories = [];
    if (currentEditTransactionType === 'saving') {
        categories = [
            { value: '🏦 Fixed Deposit', text: '🏦 Fixed Deposit' },
            { value: '📊 Mutual Fund', text: '📊 Mutual Fund' },
            { value: '📈 Shares', text: '📈 Shares' },
            { value: '🥇 Gold', text: '🥇 Gold' },
            { value: '🏠 Real Estate', text: '🏠 Real Estate' },
            { value: '🚨 Emergency Fund', text: '🚨 Emergency Fund' },
            { value: '👴 Retirement Fund', text: '👴 Retirement Fund' }
        ];
    } else {
        categories = [
            { value: 'grocery', text: '🛒 Grocery' },
            { value: 'health', text: '🏥 Health' },
            { value: 'clothes', text: '👕 Clothes' },
            { value: 'entertainment', text: '🎬 Entertainment' },
            { value: 'transport', text: '🚗 Transport' },
            { value: 'education', text: '📚 Education' },
            { value: 'utilities', text: '💡 Utilities' },
            { value: 'dining', text: '🍽️ Dining' },
            { value: 'travel', text: '✈️ Travel' },
            { value: 'rent', text: '🏠 Rent' },
            { value: 'insurance', text: '🛡️ Insurance' },
            { value: 'fuel', text: '⛽ Fuel' },
            { value: 'shopping', text: '🛍️ Shopping' },
            { value: 'bills', text: '📄 Bills' },
            { value: 'other', text: '📦 Other' }
        ];
    }
    
    // Add categories to select
    categories.forEach(category => {
        const option = document.createElement('option');
        option.value = category.value;
        option.textContent = category.text;
        categorySelect.appendChild(option);
    });
    
    // Restore previous value if it exists in new category list
    if (currentValue && categories.some(cat => cat.value === currentValue)) {
        categorySelect.value = currentValue;
    }
}

function increaseEditAmount() {
    const amountInput = document.getElementById('editAmount');
    const currentValue = parseFloat(amountInput.value) || 0;
    amountInput.value = (currentValue + 1).toFixed(2);
}

function decreaseEditAmount() {
    const amountInput = document.getElementById('editAmount');
    const currentValue = parseFloat(amountInput.value) || 0;
    if (currentValue > 0) {
        amountInput.value = (currentValue - 1).toFixed(2);
    }
}

// Handle edit form submission
document.addEventListener('DOMContentLoaded', function() {
    const editForm = document.getElementById('editTransactionForm');
    if (editForm) {
        editForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            if (!currentEditTransactionId) {
                showEditTransactionMessage('No transaction selected for editing', 'error');
                return;
            }
            
            const formData = {
                type: currentEditTransactionType,
                amount: parseFloat(document.getElementById('editAmount').value),
                category: document.getElementById('editCategory').value,
                description: document.getElementById('editDescription').value.trim(),
                datetime: document.getElementById('editDatetime').value
            };
            
            // Validation
            if (!formData.amount || formData.amount <= 0) {
                showEditTransactionMessage('Please enter a valid amount', 'error');
                return;
            }
            
            if (!formData.category) {
                showEditTransactionMessage('Please select a category', 'error');
                return;
            }
            
            if (!formData.datetime) {
                showEditTransactionMessage('Please select a date and time', 'error');
                return;
            }
            
            try {
                const response = await fetch(`/api/transactions/${currentEditTransactionId}`, {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(formData)
                });
                
                const result = await response.json();
                
                if (response.ok) {
                    showEditTransactionMessage('Transaction updated successfully!', 'success');
                    
                    // Update local data
                    const transactionIndex = allTransactions.findIndex(t => t.id == currentEditTransactionId);
                    if (transactionIndex !== -1) {
                        allTransactions[transactionIndex] = { ...allTransactions[transactionIndex], ...formData };
                    }
                    
                    // Update filtered data
                    const filteredIndex = filteredTransactions.findIndex(t => t.id == currentEditTransactionId);
                    if (filteredIndex !== -1) {
                        filteredTransactions[filteredIndex] = { ...filteredTransactions[filteredIndex], ...formData };
                    }
                    
                    // Refresh display
                    displayTransactions();
                    
                    // Recalculate summary
                    const savingsTotal = allTransactions
                        .filter(t => t.type === 'saving')
                        .reduce((sum, t) => sum + parseFloat(t.amount), 0);
                    const expensesTotal = allTransactions
                        .filter(t => t.type === 'expense')
                        .reduce((sum, t) => sum + parseFloat(t.amount), 0);
                    const balance = savingsTotal - expensesTotal;
                    
                    displaySummary({
                        saving: savingsTotal,
                        expense: expensesTotal,
                        balance: balance
                    });
                    
                    // Close modal after delay
                    setTimeout(() => {
                        closeEditTransactionModal();
                    }, 2000);
                } else {
                    showEditTransactionMessage(result.error || 'Failed to update transaction', 'error');
                }
            } catch (error) {
                console.error('Error updating transaction:', error);
                showEditTransactionMessage('Network error. Please try again.', 'error');
            }
        });
    }
});

function showEditTransactionMessage(message, type) {
    const messageElement = document.getElementById('editTransactionMessage');
    messageElement.textContent = message;
    messageElement.className = `transaction-message ${type}`;
    messageElement.style.display = 'block';
    
    // Scroll message into view
    messageElement.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    
    // Auto hide after delay
    const hideDelay = type === 'success' ? 5000 : 8000;
    setTimeout(() => {
        messageElement.style.display = 'none';
    }, hideDelay);
}