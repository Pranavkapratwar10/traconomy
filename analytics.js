// Analytics Dashboard JavaScript
// Note: currentUserId is declared in global-navigation.js
let allTransactions = [];
let filteredTransactions = [];
let charts = {};
let currentUserSettings = {
    theme: 'light',
    currency: 'USD',
    currency_symbol: '$'
};
let currentFilteredMonth = null; // Track if viewing specific month
let currentDateRange = null; // Track custom date range
let isCreatingCharts = false; // Prevent multiple simultaneous chart creation

// Settings Modal Functions
function openSettings() {
    document.getElementById('settingsModal').classList.add('show');
}

function closeSettingsModal() {
    document.getElementById('settingsModal').classList.remove('show');
}

// Update currency symbol preview
function updateCurrencySymbol() {
    const currencySelect = document.getElementById('currencySelect');
    const customSection = document.getElementById('customCurrencySection');
    const preview = document.getElementById('currencyPreview');
    
    const currencySymbols = {
        'USD': '$',
        'INR': '₹',
        'EUR': '€',
        'GBP': '£',
        'JPY': '¥',
        'CAD': 'C$',
        'AUD': 'A$'
    };
    
    if (currencySelect.value === 'CUSTOM') {
        customSection.style.display = 'block';
        const customSymbol = document.getElementById('customCurrencySymbol').value || '$';
        preview.textContent = `${customSymbol}1,234.56`;
    } else {
        customSection.style.display = 'none';
        const symbol = currencySymbols[currencySelect.value] || '$';
        preview.textContent = `${symbol}1,234.56`;
    }
}

// Save currency instantly
async function saveCurrencyInstantly() {
    const currencySelect = document.getElementById('currencySelect');
    let currency = currencySelect.value;
    let currencySymbol;
    
    const currencySymbols = {
        'USD': '$',
        'INR': '₹',
        'EUR': '€',
        'GBP': '£',
        'JPY': '¥',
        'CAD': 'C$',
        'AUD': 'A$'
    };
    
    if (currency === 'CUSTOM') {
        currency = document.getElementById('customCurrencyCode').value || 'USD';
        currencySymbol = document.getElementById('customCurrencySymbol').value || '$';
    } else {
        currencySymbol = currencySymbols[currency];
    }
    
    currentUserSettings.currency = currency;
    currentUserSettings.currency_symbol = currencySymbol;
    
    try {
        const response = await fetch(`/api/user/${currentUserId}/settings`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ currency, currency_symbol: currencySymbol })
        });
        
        if (response.ok) {
            updateCurrencySymbol();
            // Refresh analytics to show new currency
            if (allTransactions.length > 0) {
                updateCharts();
            }
        }
    } catch (error) {
        console.error('Error saving currency:', error);
    }
}

// Save theme instantly
async function saveThemeInstantly(theme) {
    try {
        const response = await fetch(`/api/user/${currentUserId}/settings`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ theme })
        });
        
        if (!response.ok) {
            console.error('Failed to save theme');
        }
    } catch (error) {
        console.error('Error saving theme:', error);
    }
}

// Apply theme
function applyTheme(theme) {
    if (theme === 'dark') {
        document.body.classList.add('dark-theme');
        document.documentElement.setAttribute('data-theme', 'dark');
    } else {
        document.body.classList.remove('dark-theme');
        document.documentElement.setAttribute('data-theme', 'light');
    }
    
    // Update all charts with new theme
    if (Object.keys(charts).length > 0) {
        updateCharts();
    }
}

// Color schemes for professional charts - Enhanced for dark mode visibility
const colorSchemes = {
    primary: ['#3b82f6', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444'],
    savings: ['#10b981', '#059669', '#047857', '#065f46', '#064e3b', '#022c22'],
    expenses: ['#ef4444', '#dc2626', '#b91c1c', '#991b1b', '#7f1d1d', '#450a0a'],
    // Dark mode specific colors
    darkMode: {
        primary: ['#60a5fa', '#a78bfa', '#22d3ee', '#34d399', '#fbbf24', '#f87171'],
        savings: ['#34d399', '#10b981', '#059669', '#047857', '#065f46', '#064e3b'],
        expenses: ['#f87171', '#ef4444', '#dc2626', '#b91c1c', '#991b1b', '#7f1d1d'],
        text: '#f8fafc',
        gridLines: '#475569',
        tooltipBg: '#1e293b',
        tooltipBorder: '#64748b'
    }
};

// Initialize analytics page
document.addEventListener('DOMContentLoaded', function() {
    getUserData();
    
    // Setup period select change handler
    document.getElementById('periodSelect').addEventListener('change', function() {
        const dateRangeSection = document.getElementById('dateRangeSection');
        if (this.value === 'custom') {
            dateRangeSection.style.display = 'block';
        } else {
            dateRangeSection.style.display = 'none';
            updateCharts();
        }
    });
    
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
});

// Get user data from URL parameters
function getUserData() {
    const urlParams = new URLSearchParams(window.location.search);
    let userId = urlParams.get('userId');
    
    // If no userId in URL, try to get from sessionStorage
    if (!userId) {
        userId = sessionStorage.getItem('userId');
        console.log('📌 No userId in URL, checking sessionStorage:', userId);
    }
    
    const month = urlParams.get('month'); // e.g., "2026-02"
    const year = urlParams.get('year');
    
    if (userId) {
        console.log('✅ Found userId:', userId);
        // Store month filter if provided
        if (month && year) {
            currentFilteredMonth = { month: parseInt(month), year: parseInt(year) };
        } else if (month) {
            // month in format "2026-02"
            const [y, m] = month.split('-');
            currentFilteredMonth = { month: parseInt(m), year: parseInt(y) };
        }
        
        fetchUserData(userId);
    } else {
        console.error('❌ No userId found in URL or sessionStorage, redirecting to home');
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
            loadAnalytics();
        } else {
            console.error('❌ Failed to fetch user data, status:', response.status);
            // Don't redirect, just show error
            showToastNotification('Failed to load user data. Please try refreshing.', 'error');
            // Try to load analytics anyway with the userId we have
            currentUserId = userId;
            loadAnalytics();
        }
    } catch (error) {
        console.error('❌ Error fetching user data:', error);
        // Don't redirect, just show error
        showToastNotification('Error loading user data. Continuing anyway...', 'error');
        // Try to load analytics anyway with the userId we have
        currentUserId = userId;
        loadAnalytics();
    }
}

// Display user data
function displayUserData(user) {
    currentUserId = user.id;
    
    console.log('👤 Displaying user data for:', user.fullname);
    
    // Store user settings
    currentUserSettings = {
        theme: user.theme || 'light',
        currency: user.currency || 'USD',
        currency_symbol: user.currency_symbol || '$'
    };
    
    // Apply theme
    applyTheme(currentUserSettings.theme);
    
    // Update theme icon if it exists
    updateThemeIcon(currentUserSettings.theme);
    
    // Note: The new clean header doesn't have profile elements
    // So we skip updating miniName, miniInitials, etc.
    console.log('✅ User data displayed, theme applied:', currentUserSettings.theme);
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

// Load analytics data
async function loadAnalytics() {
    try {
        showLoadingOverlay();
        
        console.log('🔍 Loading analytics for user:', currentUserId);
        
        // Set the period select to current month FIRST
        const periodSelect = document.getElementById('periodSelect');
        if (periodSelect) {
            periodSelect.value = 'current-month';
        }
        
        // Fetch all transactions
        const transactionsResponse = await fetch(`/api/transactions/${currentUserId}`);
        
        if (transactionsResponse.ok) {
            const transactionsData = await transactionsResponse.json();
            allTransactions = transactionsData.transactions || [];
            
            console.log('✅ Loaded transactions:', allTransactions.length);
            
            // Apply initial filter based on URL params or default to current month
            if (currentFilteredMonth) {
                // Filter for specific month from URL (when clicked from calendar)
                filterByMonth(currentFilteredMonth.year, currentFilteredMonth.month);
            } else {
                // Default to current month ONLY
                const now = new Date();
                filterByMonth(now.getFullYear(), now.getMonth() + 1);
            }
            
            console.log('📊 Filtered transactions:', filteredTransactions.length);
            
            // Load categories for filter
            loadCategoriesForFilter();
            
            // Update summary and charts with ONLY filtered month data
            updateFilteredSummary();
            createAllCharts();
            generateInsights();
        } else {
            console.error('❌ Failed to fetch transactions');
            showToastNotification('Failed to load transactions', 'error');
        }
    } catch (error) {
        console.error('❌ Error loading analytics:', error);
        showToastNotification('Error loading analytics data', 'error');
    } finally {
        hideLoadingOverlay();
    }
}

// Filter transactions by specific month ONLY
function filterByMonth(year, month) {
    const startDate = new Date(year, month - 1, 1, 0, 0, 0, 0);
    const endDate = new Date(year, month, 0, 23, 59, 59, 999);
    
    console.log(`Filtering for ${year}-${month}`);
    console.log(`Date range: ${startDate.toISOString()} to ${endDate.toISOString()}`);
    console.log(`Total transactions available: ${allTransactions.length}`);
    
    // Filter to show ONLY this month's transactions
    filteredTransactions = allTransactions.filter(transaction => {
        const transactionDate = new Date(transaction.datetime);
        const transYear = transactionDate.getFullYear();
        const transMonth = transactionDate.getMonth() + 1;
        
        // Simple year and month comparison
        const isInRange = (transYear === year && transMonth === month);
        
        if (isInRange) {
            console.log(`✓ Transaction ${transaction.id} on ${transactionDate.toISOString()} is in ${year}-${month}`);
        }
        return isInRange;
    });
    
    currentDateRange = { startDate, endDate };
    
    // Update period info display
    const monthName = startDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    const periodInfo = document.getElementById('analyticsPeriodInfo');
    if (periodInfo) {
        periodInfo.textContent = `Showing: ${monthName}`;
    }
    
    console.log(`✅ Showing ONLY ${year}-${String(month).padStart(2, '0')}: ${filteredTransactions.length} transactions`);
}

// Load categories for filter dropdown
function loadCategoriesForFilter() {
    updateCategoryOptions();
}

// Update category options based on selected category type
function updateCategoryOptions() {
    const categoryTypeFilter = document.getElementById('categoryTypeFilter').value;
    const categoryFilter = document.getElementById('categoryFilter');
    
    // Clear existing options
    categoryFilter.innerHTML = '<option value="all">All Categories</option>';
    
    let categoriesToShow = [];
    
    if (categoryTypeFilter === 'all') {
        // Show all categories from FILTERED transactions (not all)
        const allCategories = new Set();
        filteredTransactions.forEach(transaction => {
            allCategories.add(transaction.category);
        });
        categoriesToShow = Array.from(allCategories);
    } else {
        // Show only categories of selected type from FILTERED transactions
        const typeFilteredTransactions = filteredTransactions.filter(t => t.type === categoryTypeFilter);
        const categories = new Set();
        typeFilteredTransactions.forEach(transaction => {
            categories.add(transaction.category);
        });
        categoriesToShow = Array.from(categories);
    }
    
    // Add categories to dropdown
    categoriesToShow.sort().forEach(category => {
        const option = document.createElement('option');
        option.value = category;
        option.textContent = getCategoryDisplayName(category);
        categoryFilter.appendChild(option);
    });
    
    // DON'T call updateCharts here - it will reset the filter
    // updateCharts();
}

// Apply all filters
function applyFilters() {
    const periodFilter = document.getElementById('periodSelect').value;
    const categoryTypeFilter = document.getElementById('categoryTypeFilter').value;
    const categoryFilter = document.getElementById('categoryFilter').value;
    
    let filtered = [...allTransactions];
    let periodText = '';
    
    // Apply period filter - IMPORTANT: Default is current month ONLY
    if (periodFilter === 'current-month') {
        // Current month ONLY - use simple year/month comparison
        const now = new Date();
        const currentYear = now.getFullYear();
        const currentMonth = now.getMonth() + 1;
        
        filtered = filtered.filter(transaction => {
            const transactionDate = new Date(transaction.datetime);
            const transYear = transactionDate.getFullYear();
            const transMonth = transactionDate.getMonth() + 1;
            return (transYear === currentYear && transMonth === currentMonth);
        });
        
        const firstDay = new Date(currentYear, currentMonth - 1, 1);
        const lastDay = new Date(currentYear, currentMonth, 0, 23, 59, 59, 999);
        currentDateRange = { startDate: firstDay, endDate: lastDay };
        periodText = `Showing: ${firstDay.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}`;
    } else if (periodFilter === 'custom') {
        const startDate = document.getElementById('startDate').value;
        const endDate = document.getElementById('endDate').value;
        
        if (startDate && endDate) {
            const start = new Date(startDate);
            const end = new Date(endDate);
            end.setHours(23, 59, 59, 999);
            
            filtered = filtered.filter(transaction => {
                const transactionDate = new Date(transaction.datetime);
                return transactionDate >= start && transactionDate <= end;
            });
            
            currentDateRange = { startDate: start, endDate: end };
            periodText = `Showing: ${start.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} - ${end.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
        }
    } else if (periodFilter !== 'all') {
        // Days filter (7, 30, 90, etc.)
        const days = parseInt(periodFilter);
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - days);
        
        filtered = filtered.filter(transaction => {
            const transactionDate = new Date(transaction.datetime);
            return transactionDate >= cutoffDate;
        });
        
        currentDateRange = { startDate: cutoffDate, endDate: new Date() };
        periodText = `Showing: Last ${days} Days`;
    } else {
        // All time
        currentDateRange = null;
        periodText = 'Showing: All Time';
    }
    
    // Update period info display
    const periodInfo = document.getElementById('analyticsPeriodInfo');
    if (periodInfo) {
        periodInfo.textContent = periodText;
    }
    
    // Apply category type filter (savings or expenses)
    if (categoryTypeFilter !== 'all') {
        filtered = filtered.filter(transaction => transaction.type === categoryTypeFilter);
    }
    
    // Apply specific category filter
    if (categoryFilter !== 'all') {
        filtered = filtered.filter(transaction => transaction.category === categoryFilter);
    }
    
    filteredTransactions = filtered;
    
    console.log(`✅ After all filters applied: ${filteredTransactions.length} transactions`);
    
    // Update summary with filtered data
    updateFilteredSummary();
    
    // Create charts with filtered data
    createAllCharts();
}

// Update summary cards with filtered data
function updateFilteredSummary() {
    const savingsTotal = filteredTransactions
        .filter(t => t.type === 'saving')
        .reduce((sum, t) => sum + parseFloat(t.amount), 0);
    
    const expensesTotal = filteredTransactions
        .filter(t => t.type === 'expense')
        .reduce((sum, t) => sum + parseFloat(t.amount), 0);
    
    const balance = savingsTotal - expensesTotal;
    const totalCount = filteredTransactions.length;
    
    document.getElementById('totalTransactions').textContent = totalCount.toLocaleString();
    document.getElementById('totalSavings').textContent = formatCurrency(savingsTotal);
    document.getElementById('totalExpenses').textContent = formatCurrency(expensesTotal);
    document.getElementById('netBalance').textContent = formatCurrency(balance);
    
    // Update balance card color based on positive/negative
    const balanceCard = document.querySelector('.summary-card.balance');
    if (balance >= 0) {
        balanceCard.style.borderLeftColor = '#48bb78';
    } else {
        balanceCard.style.borderLeftColor = '#f56565';
    }
}

// Create all charts
function createAllCharts() {
    console.log('📊 Creating charts with', filteredTransactions.length, 'transactions');
    
    if (!filteredTransactions || filteredTransactions.length === 0) {
        console.log('⚠️ No transactions to display');
        showNoDataState();
        return;
    }
    
    // Prevent multiple simultaneous chart creation
    if (isCreatingCharts) {
        console.log('⏳ Charts already being created, skipping...');
        return;
    }
    
    isCreatingCharts = true;
    console.log('✅ Starting chart creation...');
    
    // Use setTimeout to ensure DOM is fully rendered
    setTimeout(() => {
        try {
            createSavingsExpensesPieChart();
            createMonthlyTrendChart();
            createSavingsCategoriesChart();
            createExpensesCategoriesChart();
            createWeeklyActivityChart();
            createAmountDistributionChart();
            console.log('✅ All charts created successfully');
        } catch (error) {
            console.error('❌ Error creating charts:', error);
        } finally {
            isCreatingCharts = false;
        }
    }, 100);
}

// Chart 1: Savings vs Expenses Pie Chart
function createSavingsExpensesPieChart() {
    console.log('📊 Creating Savings vs Expenses Pie Chart...');
    
    const canvas = document.getElementById('savingsExpensesPieChart');
    if (!canvas) {
        console.error('❌ Canvas element savingsExpensesPieChart not found');
        return;
    }
    
    // Check if Chart.js is loaded
    if (typeof Chart === 'undefined') {
        console.error('❌ Chart.js is not loaded!');
        return;
    }
    
    const ctx = canvas.getContext('2d');
    
    const savingsTotal = filteredTransactions
        .filter(t => t.type === 'saving')
        .reduce((sum, t) => sum + parseFloat(t.amount), 0);
    
    const expensesTotal = filteredTransactions
        .filter(t => t.type === 'expense')
        .reduce((sum, t) => sum + parseFloat(t.amount), 0);
    
    console.log('💰 Savings:', savingsTotal, 'Expenses:', expensesTotal);
    
    if (charts.savingsExpensesPie) {
        charts.savingsExpensesPie.destroy();
    }
    
    const isDarkMode = document.body.classList.contains('dark-theme');
    const textColor = isDarkMode ? '#f8fafc' : '#333';
    const borderColor = isDarkMode ? '#475569' : '#fff';
    const savingsColor = isDarkMode ? '#34d399' : '#48bb78';
    const expensesColor = isDarkMode ? '#f87171' : '#f56565';
    
    try {
        charts.savingsExpensesPie = new Chart(ctx, {
            type: 'pie',
            data: {
                labels: ['Savings', 'Expenses'],
                datasets: [{
                    data: [savingsTotal, expensesTotal],
                    backgroundColor: [savingsColor, expensesColor],
                    borderWidth: 3,
                    borderColor: borderColor,
                    hoverBorderWidth: 4,
                    hoverBorderColor: isDarkMode ? '#64748b' : '#ddd'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            padding: 20,
                            color: textColor,
                            font: {
                                size: 14,
                                weight: 'bold'
                            },
                            usePointStyle: true,
                            pointStyle: 'circle'
                        }
                    },
                    tooltip: {
                        backgroundColor: isDarkMode ? colorSchemes.darkMode.tooltipBg : 'rgba(0, 0, 0, 0.8)',
                        titleColor: isDarkMode ? colorSchemes.darkMode.text : '#fff',
                        bodyColor: isDarkMode ? '#e2e8f0' : '#fff',
                        borderColor: isDarkMode ? colorSchemes.darkMode.tooltipBorder : 'rgba(0, 0, 0, 0.1)',
                        borderWidth: 1,
                        cornerRadius: 8,
                        displayColors: true,
                        callbacks: {
                            label: function(context) {
                                const total = savingsTotal + expensesTotal;
                                const percentage = total > 0 ? ((context.parsed / total) * 100).toFixed(1) : 0;
                                return `${context.label}: ${formatCurrency(context.parsed)} (${percentage}%)`;
                            }
                        }
                    }
                }
            }
        });
        console.log('✅ Savings vs Expenses Pie Chart created');
    } catch (error) {
        console.error('❌ Error creating Savings vs Expenses Pie Chart:', error);
    }
}

// Chart 2: Monthly Trend Line Chart
function createMonthlyTrendChart() {
    const canvas = document.getElementById('monthlyTrendChart');
    if (!canvas) {
        console.warn('Canvas element monthlyTrendChart not found');
        return;
    }
    const ctx = canvas.getContext('2d');
    
    // Group transactions by month
    const monthlyData = {};
    
    filteredTransactions.forEach(transaction => {
        const date = new Date(transaction.datetime);
        const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        
        if (!monthlyData[monthKey]) {
            monthlyData[monthKey] = { savings: 0, expenses: 0 };
        }
        
        if (transaction.type === 'saving') {
            monthlyData[monthKey].savings += parseFloat(transaction.amount);
        } else {
            monthlyData[monthKey].expenses += parseFloat(transaction.amount);
        }
    });
    
    const sortedMonths = Object.keys(monthlyData).sort();
    const savingsData = sortedMonths.map(month => monthlyData[month].savings);
    const expensesData = sortedMonths.map(month => monthlyData[month].expenses);
    const labels = sortedMonths.map(month => {
        const [year, monthNum] = month.split('-');
        const date = new Date(year, monthNum - 1);
        return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
    });
    
    if (charts.monthlyTrend) {
        charts.monthlyTrend.destroy();
    }
    
    const isDarkMode = document.body.classList.contains('dark-theme');
    const textColor = isDarkMode ? '#f8fafc' : '#333';
    const gridColor = isDarkMode ? '#475569' : '#e5e7eb';
    const savingsBorderColor = isDarkMode ? '#34d399' : '#48bb78';
    const savingsBgColor = isDarkMode ? 'rgba(52, 211, 153, 0.15)' : 'rgba(72, 187, 120, 0.1)';
    const expensesBorderColor = isDarkMode ? '#f87171' : '#f56565';
    const expensesBgColor = isDarkMode ? 'rgba(248, 113, 113, 0.15)' : 'rgba(245, 101, 101, 0.1)';
    
    charts.monthlyTrend = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Savings',
                    data: savingsData,
                    borderColor: savingsBorderColor,
                    backgroundColor: savingsBgColor,
                    fill: true,
                    tension: 0.4,
                    borderWidth: 3,
                    pointBackgroundColor: savingsBorderColor,
                    pointBorderColor: isDarkMode ? '#1e293b' : '#fff',
                    pointBorderWidth: 2,
                    pointRadius: 4,
                    pointHoverRadius: 6
                },
                {
                    label: 'Expenses',
                    data: expensesData,
                    borderColor: expensesBorderColor,
                    backgroundColor: expensesBgColor,
                    fill: true,
                    tension: 0.4,
                    borderWidth: 3,
                    pointBackgroundColor: expensesBorderColor,
                    pointBorderColor: isDarkMode ? '#1e293b' : '#fff',
                    pointBorderWidth: 2,
                    pointRadius: 4,
                    pointHoverRadius: 6
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'top',
                    labels: {
                        color: textColor,
                        font: {
                            size: 14,
                            weight: 'bold'
                        },
                        padding: 15,
                        usePointStyle: true
                    }
                },
                tooltip: {
                    backgroundColor: isDarkMode ? colorSchemes.darkMode.tooltipBg : 'rgba(0, 0, 0, 0.8)',
                    titleColor: isDarkMode ? colorSchemes.darkMode.text : '#fff',
                    bodyColor: isDarkMode ? '#e2e8f0' : '#fff',
                    borderColor: isDarkMode ? colorSchemes.darkMode.tooltipBorder : 'rgba(0, 0, 0, 0.1)',
                    borderWidth: 1,
                    cornerRadius: 8,
                    callbacks: {
                        label: function(context) {
                            return `${context.dataset.label}: ${formatCurrency(context.parsed.y)}`;
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        color: textColor,
                        font: {
                            size: 12
                        },
                        callback: function(value) {
                            return formatCurrency(value);
                        }
                    },
                    grid: {
                        color: gridColor,
                        drawBorder: false
                    }
                },
                x: {
                    ticks: {
                        color: textColor,
                        font: {
                            size: 12
                        }
                    },
                    grid: {
                        color: gridColor,
                        drawBorder: false
                    }
                }
            }
        }
    });
}

// Chart 3: Savings Categories Doughnut Chart
function createSavingsCategoriesChart() {
    const canvas = document.getElementById('savingsCategoriesChart');
    if (!canvas) {
        console.warn('Canvas element savingsCategoriesChart not found');
        return;
    }
    const ctx = canvas.getContext('2d');
    
    const savingsTransactions = filteredTransactions.filter(t => t.type === 'saving');
    const categoryData = {};
    
    savingsTransactions.forEach(transaction => {
        const category = getCategoryDisplayName(transaction.category);
        categoryData[category] = (categoryData[category] || 0) + parseFloat(transaction.amount);
    });
    
    const labels = Object.keys(categoryData);
    const data = Object.values(categoryData);
    
    if (charts.savingsCategories) {
        charts.savingsCategories.destroy();
    }
    
    const isDarkMode = document.body.classList.contains('dark-theme');
    const textColor = isDarkMode ? '#f8fafc' : '#333';
    const borderColor = isDarkMode ? '#1e293b' : '#fff';
    const colors = isDarkMode ? colorSchemes.darkMode.savings : colorSchemes.savings;
    
    charts.savingsCategories = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: data,
                backgroundColor: colors,
                borderWidth: 3,
                borderColor: borderColor,
                hoverBorderWidth: 4,
                hoverBorderColor: isDarkMode ? '#64748b' : '#ddd'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'right',
                    labels: {
                        color: textColor,
                        padding: 15,
                        font: {
                            size: 12,
                            weight: '600'
                        },
                        usePointStyle: true,
                        pointStyle: 'circle'
                    }
                },
                tooltip: {
                    backgroundColor: isDarkMode ? colorSchemes.darkMode.tooltipBg : 'rgba(0, 0, 0, 0.8)',
                    titleColor: isDarkMode ? colorSchemes.darkMode.text : '#fff',
                    bodyColor: isDarkMode ? '#e2e8f0' : '#fff',
                    borderColor: isDarkMode ? colorSchemes.darkMode.tooltipBorder : 'rgba(0, 0, 0, 0.1)',
                    borderWidth: 1,
                    cornerRadius: 8,
                    callbacks: {
                        label: function(context) {
                            const total = data.reduce((a, b) => a + b, 0);
                            const percentage = total > 0 ? ((context.parsed / total) * 100).toFixed(1) : 0;
                            return `${context.label}: ${formatCurrency(context.parsed)} (${percentage}%)`;
                        }
                    }
                }
            }
        }
    });
}

// Chart 4: Expenses Categories Bar Chart
function createExpensesCategoriesChart() {
    const canvas = document.getElementById('expensesCategoriesChart');
    if (!canvas) {
        console.warn('Canvas element expensesCategoriesChart not found');
        return;
    }
    const ctx = canvas.getContext('2d');
    
    const expenseTransactions = filteredTransactions.filter(t => t.type === 'expense');
    const categoryData = {};
    
    expenseTransactions.forEach(transaction => {
        const category = getCategoryDisplayName(transaction.category);
        categoryData[category] = (categoryData[category] || 0) + parseFloat(transaction.amount);
    });
    
    const labels = Object.keys(categoryData);
    const data = Object.values(categoryData);
    
    if (charts.expensesCategories) {
        charts.expensesCategories.destroy();
    }
    
    const isDarkMode = document.body.classList.contains('dark-theme');
    const textColor = isDarkMode ? '#f8fafc' : '#333';
    const gridColor = isDarkMode ? '#475569' : '#e5e7eb';
    const barColor = isDarkMode ? '#f87171' : '#f56565';
    const barBorderColor = isDarkMode ? '#ef4444' : '#e53e3e';
    
    charts.expensesCategories = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Amount Spent',
                data: data,
                backgroundColor: barColor,
                borderColor: barBorderColor,
                borderWidth: 2,
                borderRadius: 6,
                hoverBackgroundColor: isDarkMode ? '#ef4444' : '#e53e3e'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    backgroundColor: isDarkMode ? colorSchemes.darkMode.tooltipBg : 'rgba(0, 0, 0, 0.8)',
                    titleColor: isDarkMode ? colorSchemes.darkMode.text : '#fff',
                    bodyColor: isDarkMode ? '#e2e8f0' : '#fff',
                    borderColor: isDarkMode ? colorSchemes.darkMode.tooltipBorder : 'rgba(0, 0, 0, 0.1)',
                    borderWidth: 1,
                    cornerRadius: 8,
                    callbacks: {
                        label: function(context) {
                            return `Amount: ${formatCurrency(context.parsed.y)}`;
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        color: textColor,
                        font: {
                            size: 12
                        },
                        callback: function(value) {
                            return formatCurrency(value);
                        }
                    },
                    grid: {
                        color: gridColor,
                        drawBorder: false
                    }
                },
                x: {
                    ticks: {
                        color: textColor,
                        font: {
                            size: 12
                        },
                        maxRotation: 45,
                        minRotation: 45
                    },
                    grid: {
                        display: false,
                        drawBorder: false
                    }
                }
            }
        }
    });
}

// Chart 5: Weekly Activity Radar Chart
function createWeeklyActivityChart() {
    const canvas = document.getElementById('weeklyActivityChart');
    if (!canvas) {
        console.warn('Canvas element weeklyActivityChart not found');
        return;
    }
    const ctx = canvas.getContext('2d');
    
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const dayData = new Array(7).fill(0);
    
    filteredTransactions.forEach(transaction => {
        const date = new Date(transaction.datetime);
        const dayOfWeek = date.getDay();
        dayData[dayOfWeek]++;
    });
    
    if (charts.weeklyActivity) {
        charts.weeklyActivity.destroy();
    }
    
    const isDarkMode = document.body.classList.contains('dark-theme');
    const textColor = isDarkMode ? '#f8fafc' : '#333';
    const gridColor = isDarkMode ? '#475569' : '#e5e7eb';
    const radarColor = isDarkMode ? '#60a5fa' : '#667eea';
    const radarBgColor = isDarkMode ? 'rgba(96, 165, 250, 0.2)' : 'rgba(102, 126, 234, 0.2)';
    
    charts.weeklyActivity = new Chart(ctx, {
        type: 'radar',
        data: {
            labels: dayNames,
            datasets: [{
                label: 'Transaction Count',
                data: dayData,
                backgroundColor: radarBgColor,
                borderColor: radarColor,
                borderWidth: 3,
                pointBackgroundColor: radarColor,
                pointBorderColor: isDarkMode ? '#1e293b' : '#fff',
                pointBorderWidth: 2,
                pointRadius: 5,
                pointHoverRadius: 7,
                pointHoverBackgroundColor: radarColor,
                pointHoverBorderColor: isDarkMode ? '#1e293b' : '#fff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    backgroundColor: isDarkMode ? colorSchemes.darkMode.tooltipBg : 'rgba(0, 0, 0, 0.8)',
                    titleColor: isDarkMode ? colorSchemes.darkMode.text : '#fff',
                    bodyColor: isDarkMode ? '#e2e8f0' : '#fff',
                    borderColor: isDarkMode ? colorSchemes.darkMode.tooltipBorder : 'rgba(0, 0, 0, 0.1)',
                    borderWidth: 1,
                    cornerRadius: 8
                }
            },
            scales: {
                r: {
                    beginAtZero: true,
                    ticks: {
                        stepSize: 1,
                        color: textColor,
                        backdropColor: 'transparent',
                        font: {
                            size: 11
                        }
                    },
                    grid: {
                        color: gridColor
                    },
                    pointLabels: {
                        color: textColor,
                        font: {
                            size: 12,
                            weight: '600'
                        }
                    },
                    angleLines: {
                        color: gridColor
                    }
                }
            }
        }
    });
}

// Chart 6: Amount Distribution Histogram
function createAmountDistributionChart() {
    const canvas = document.getElementById('amountDistributionChart');
    if (!canvas) {
        console.warn('Canvas element amountDistributionChart not found');
        return;
    }
    const ctx = canvas.getContext('2d');
    
    // Create amount ranges
    const ranges = [
        { label: '$0-50', min: 0, max: 50 },
        { label: '$51-100', min: 51, max: 100 },
        { label: '$101-250', min: 101, max: 250 },
        { label: '$251-500', min: 251, max: 500 },
        { label: '$501-1000', min: 501, max: 1000 },
        { label: '$1000+', min: 1001, max: Infinity }
    ];
    
    const rangeData = ranges.map(range => {
        return filteredTransactions.filter(t => {
            const amount = parseFloat(t.amount);
            return amount >= range.min && amount <= range.max;
        }).length;
    });
    
    if (charts.amountDistribution) {
        charts.amountDistribution.destroy();
    }
    
    const isDarkMode = document.body.classList.contains('dark-theme');
    const textColor = isDarkMode ? '#f8fafc' : '#333';
    const gridColor = isDarkMode ? '#475569' : '#e5e7eb';
    const barColor = isDarkMode ? '#a78bfa' : '#667eea';
    const barBorderColor = isDarkMode ? '#8b5cf6' : '#5a67d8';
    
    charts.amountDistribution = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: ranges.map(r => r.label),
            datasets: [{
                label: 'Number of Transactions',
                data: rangeData,
                backgroundColor: barColor,
                borderColor: barBorderColor,
                borderWidth: 2,
                borderRadius: 6,
                hoverBackgroundColor: isDarkMode ? '#8b5cf6' : '#5a67d8'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    backgroundColor: isDarkMode ? colorSchemes.darkMode.tooltipBg : 'rgba(0, 0, 0, 0.8)',
                    titleColor: isDarkMode ? colorSchemes.darkMode.text : '#fff',
                    bodyColor: isDarkMode ? '#e2e8f0' : '#fff',
                    borderColor: isDarkMode ? colorSchemes.darkMode.tooltipBorder : 'rgba(0, 0, 0, 0.1)',
                    borderWidth: 1,
                    cornerRadius: 8
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        stepSize: 1,
                        color: textColor,
                        font: {
                            size: 12
                        }
                    },
                    grid: {
                        color: gridColor,
                        drawBorder: false
                    }
                },
                x: {
                    ticks: {
                        color: textColor,
                        font: {
                            size: 12
                        }
                    },
                    grid: {
                        display: false,
                        drawBorder: false
                    }
                }
            }
        }
    });
}

// Generate insights
function generateInsights() {
    const insights = [];
    
    const savingsTotal = filteredTransactions
        .filter(t => t.type === 'saving')
        .reduce((sum, t) => sum + parseFloat(t.amount), 0);
    
    const expensesTotal = filteredTransactions
        .filter(t => t.type === 'expense')
        .reduce((sum, t) => sum + parseFloat(t.amount), 0);
    
    // Savings rate insight
    if (savingsTotal + expensesTotal > 0) {
        const savingsRate = (savingsTotal / (savingsTotal + expensesTotal) * 100).toFixed(1);
        insights.push({
            title: '💰 Savings Rate',
            description: `You're saving ${savingsRate}% of your total financial activity. ${savingsRate > 50 ? 'Excellent job!' : savingsRate > 30 ? 'Good progress!' : 'Consider increasing your savings rate.'}`,
            type: savingsRate > 50 ? 'positive' : savingsRate > 30 ? 'neutral' : 'negative'
        });
    }
    
    displayInsights(insights);
}

// Display insights
function displayInsights(insights) {
    const insightsGrid = document.getElementById('insightsGrid');
    
    insightsGrid.innerHTML = insights.map(insight => `
        <div class="insight-card ${insight.type}">
            <h4>${insight.title}</h4>
            <p>${insight.description}</p>
        </div>
    `).join('');
}

// Helper functions
function getCategoryDisplayName(category) {
    const categoryMap = {
        'fixed-deposit': '🏦 Fixed Deposit',
        'mutual-fund': '📊 Mutual Fund',
        'shares': '📈 Shares',
        'gold': '🥇 Gold',
        'real-estate': '🏠 Real Estate',
        'emergency-fund': '🚨 Emergency Fund',
        'retirement': '👴 Retirement Fund',
        '🏦 Fixed Deposit': '🏦 Fixed Deposit',
        '📊 Mutual Fund': '📊 Mutual Fund',
        '📈 Shares': '📈 Shares',
        '🥇 Gold': '🥇 Gold',
        '🏠 Real Estate': '🏠 Real Estate',
        '🚨 Emergency Fund': '🚨 Emergency Fund',
        '👴 Retirement Fund': '👴 Retirement Fund',
        'grocery': '🛒 Grocery',
        'health': '🏥 Health',
        'clothes': '👕 Clothes',
        'entertainment': '🎬 Entertainment',
        'transport': '🚗 Transport',
        'education': '📚 Education',
        'utilities': '💡 Utilities',
        'dining': '🍽️ Dining',
        'travel': '✈️ Travel',
        'rent': '🏠 Rent',
        'insurance': '🛡️ Insurance',
        'fuel': '⛽ Fuel',
        'shopping': '🛍️ Shopping',
        'bills': '📄 Bills',
        'other': '📦 Other'
    };
    
    return categoryMap[category] || category;
}

// Get plain text category name (no emojis) for PDF
function getCategoryPlainText(category) {
    const categoryMap = {
        'fixed-deposit': 'Fixed Deposit',
        'mutual-fund': 'Mutual Fund',
        'shares': 'Shares',
        'gold': 'Gold',
        'real-estate': 'Real Estate',
        'emergency-fund': 'Emergency Fund',
        'retirement': 'Retirement Fund',
        '🏦 Fixed Deposit': 'Fixed Deposit',
        '📊 Mutual Fund': 'Mutual Fund',
        '📈 Shares': 'Shares',
        '🥇 Gold': 'Gold',
        '🏠 Real Estate': 'Real Estate',
        '🚨 Emergency Fund': 'Emergency Fund',
        '👴 Retirement Fund': 'Retirement Fund',
        'grocery': 'Grocery',
        'health': 'Health',
        'clothes': 'Clothes',
        'entertainment': 'Entertainment',
        'transport': 'Transport',
        'education': 'Education',
        'utilities': 'Utilities',
        'dining': 'Dining',
        'travel': 'Travel',
        'rent': 'Rent',
        'insurance': 'Insurance',
        'fuel': 'Fuel',
        'shopping': 'Shopping',
        'bills': 'Bills',
        'other': 'Other',
        'crypto': 'Crypto'
    };
    
    // Remove emojis from the category name
    let plainText = categoryMap[category] || category;
    // Remove any remaining emojis using regex
    plainText = plainText.replace(/[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/gu, '').trim();
    
    return plainText;
}

// Update summary cards with monthly data
function updateMonthlySummaryCards(summary) {
    const totalTransactions = (summary.savingCount || 0) + (summary.expenseCount || 0);
    const totalSavings = summary.totalSavings || 0;
    const totalExpenses = summary.totalExpenses || 0;
    const netBalance = totalSavings - totalExpenses;
    
    document.getElementById('totalTransactions').textContent = totalTransactions.toLocaleString();
    document.getElementById('totalSavings').textContent = formatCurrency(totalSavings);
    document.getElementById('totalExpenses').textContent = formatCurrency(totalExpenses);
    document.getElementById('netBalance').textContent = formatCurrency(netBalance);
    
    // Update balance card color based on positive/negative
    const balanceCard = document.querySelector('.summary-card.balance');
    if (balanceCard) {
        if (netBalance >= 0) {
            balanceCard.style.borderLeftColor = '#48bb78';
        } else {
            balanceCard.style.borderLeftColor = '#f56565';
        }
    }
}

// Keep old function for backward compatibility
function updateSummaryCards(summary) {
    updateMonthlySummaryCards(summary);
}

// Clear all filters
function clearAllFilters() {
    document.getElementById('periodSelect').value = 'all';
    document.getElementById('categoryTypeFilter').value = 'all';
    document.getElementById('categoryFilter').value = 'all';
    document.getElementById('startDate').value = '';
    document.getElementById('endDate').value = '';
    document.getElementById('dateRangeSection').style.display = 'none';
    
    // Reset category options to show all categories
    updateCategoryOptions();
    
    showToastNotification('Filters cleared successfully!', 'success');
}

// Update charts (called by filter changes)
function updateCharts() {
    applyFilters();
}

// Update charts with custom date range
function updateChartsWithDateRange() {
    const startDate = document.getElementById('startDate').value;
    const endDate = document.getElementById('endDate').value;
    
    if (startDate && endDate) {
        applyFilters();
    }
}

// PDF Export functionality
async function downloadPDF() {
    try {
        showToastNotification('Generating PDF report...', 'info');
        
        // Check if jsPDF is available
        if (typeof window.jspdf === 'undefined') {
            throw new Error('jsPDF library not loaded');
        }
        
        // Get jsPDF from global scope
        const { jsPDF } = window.jspdf;
        const pdf = new jsPDF('p', 'mm', 'a4');
        
        let yPos = 20;
        
        // Add title
        pdf.setFontSize(22);
        pdf.setTextColor(102, 126, 234);
        pdf.text('Trackonomy Analytics Report', 105, yPos, { align: 'center' });
        yPos += 10;
        
        // Add horizontal line
        pdf.setDrawColor(102, 126, 234);
        pdf.setLineWidth(0.5);
        pdf.line(20, yPos, 190, yPos);
        yPos += 10;
        
        // Add date range info
        pdf.setFontSize(11);
        pdf.setTextColor(0, 0, 0);
        const currentDate = new Date().toLocaleDateString('en-US', { 
            year: 'numeric', month: 'long', day: 'numeric' 
        });
        pdf.text(`Generated on: ${currentDate}`, 20, yPos);
        yPos += 7;
        
        // Add period information
        if (currentDateRange) {
            const startStr = currentDateRange.startDate.toLocaleDateString('en-US', { 
                year: 'numeric', month: 'long', day: 'numeric' 
            });
            const endStr = currentDateRange.endDate.toLocaleDateString('en-US', { 
                year: 'numeric', month: 'long', day: 'numeric' 
            });
            pdf.setTextColor(102, 126, 234);
            pdf.text(`Report Period: ${startStr} to ${endStr}`, 20, yPos);
            yPos += 10;
        } else {
            yPos += 3;
        }
        
        // Add summary section
        pdf.setFontSize(16);
        pdf.setTextColor(0, 0, 0);
        pdf.text('Financial Summary', 20, yPos);
        yPos += 8;
        
        // Calculate summary data
        const savingsTotal = filteredTransactions
            .filter(t => t.type === 'saving')
            .reduce((sum, t) => sum + parseFloat(t.amount), 0);
        
        const expensesTotal = filteredTransactions
            .filter(t => t.type === 'expense')
            .reduce((sum, t) => sum + parseFloat(t.amount), 0);
        
        const balance = savingsTotal - expensesTotal;
        
        // Get currency symbol
        const currencySymbol = currentUserSettings.currency_symbol || '$';
        
        // Summary box
        pdf.setFillColor(248, 250, 252);
        pdf.rect(20, yPos, 170, 35, 'F');
        yPos += 8;
        
        pdf.setFontSize(12);
        pdf.text(`Total Transactions: ${filteredTransactions.length}`, 25, yPos);
        yPos += 8;
        pdf.setTextColor(16, 185, 129);
        pdf.text(`Total Savings: ${currencySymbol}${savingsTotal.toFixed(2)}`, 25, yPos);
        yPos += 8;
        pdf.setTextColor(239, 68, 68);
        pdf.text(`Total Expenses: ${currencySymbol}${expensesTotal.toFixed(2)}`, 25, yPos);
        yPos += 8;
        pdf.setTextColor(balance >= 0 ? 16 : 239, balance >= 0 ? 185 : 68, balance >= 0 ? 129 : 68);
        pdf.text(`Net Balance: ${currencySymbol}${balance.toFixed(2)}`, 25, yPos);
        yPos += 15;
        
        // Reset color
        pdf.setTextColor(0, 0, 0);
        
        // Add category breakdown - Savings
        pdf.setFontSize(14);
        pdf.text('Savings by Category', 20, yPos);
        yPos += 7;
        
        const savingsCategories = {};
        filteredTransactions
            .filter(t => t.type === 'saving')
            .forEach(t => {
                const cat = getCategoryPlainText(t.category); // Use plain text version
                savingsCategories[cat] = (savingsCategories[cat] || 0) + parseFloat(t.amount);
            });
        
        if (Object.keys(savingsCategories).length > 0) {
            pdf.setFontSize(10);
            Object.entries(savingsCategories)
                .sort((a, b) => b[1] - a[1])
                .forEach(([cat, amount]) => {
                    if (yPos > 270) {
                        pdf.addPage();
                        yPos = 20;
                    }
                    pdf.text(`${cat}: ${currencySymbol}${amount.toFixed(2)}`, 25, yPos);
                    yPos += 6;
                });
        } else {
            pdf.setFontSize(10);
            pdf.setTextColor(128, 128, 128);
            pdf.text('No savings transactions', 25, yPos);
            pdf.setTextColor(0, 0, 0);
            yPos += 6;
        }
        
        yPos += 5;
        
        // Add category breakdown - Expenses
        pdf.setFontSize(14);
        pdf.text('Expenses by Category', 20, yPos);
        yPos += 7;
        
        const expenseCategories = {};
        filteredTransactions
            .filter(t => t.type === 'expense')
            .forEach(t => {
                const cat = getCategoryPlainText(t.category); // Use plain text version
                expenseCategories[cat] = (expenseCategories[cat] || 0) + parseFloat(t.amount);
            });
        
        if (Object.keys(expenseCategories).length > 0) {
            pdf.setFontSize(10);
            Object.entries(expenseCategories)
                .sort((a, b) => b[1] - a[1])
                .forEach(([cat, amount]) => {
                    if (yPos > 270) {
                        pdf.addPage();
                        yPos = 20;
                    }
                    pdf.text(`${cat}: ${currencySymbol}${amount.toFixed(2)}`, 25, yPos);
                    yPos += 6;
                });
        } else {
            pdf.setFontSize(10);
            pdf.setTextColor(128, 128, 128);
            pdf.text('No expense transactions', 25, yPos);
            pdf.setTextColor(0, 0, 0);
            yPos += 6;
        }
        
        // Add footer
        const pageCount = pdf.internal.getNumberOfPages();
        for (let i = 1; i <= pageCount; i++) {
            pdf.setPage(i);
            pdf.setFontSize(9);
            pdf.setTextColor(128, 128, 128);
            pdf.text(`Page ${i} of ${pageCount}`, 105, 287, { align: 'center' });
            pdf.text('Generated by Trackonomy', 105, 292, { align: 'center' });
        }
        
        // Save the PDF
        const dateStr = currentDateRange 
            ? `${currentDateRange.startDate.toISOString().split('T')[0]}_to_${currentDateRange.endDate.toISOString().split('T')[0]}`
            : new Date().toISOString().split('T')[0];
        const fileName = `trackonomy-analytics-${dateStr}.pdf`;
        pdf.save(fileName);
        
        showToastNotification('PDF report downloaded successfully!', 'success');
        
    } catch (error) {
        console.error('Error generating PDF:', error);
        showToastNotification(`Error generating PDF: ${error.message}`, 'error');
    }
}

function refreshAnalytics() {
    loadAnalytics();
    showToastNotification('Analytics refreshed!', 'success');
}

function showLoadingOverlay() {
    document.getElementById('loadingOverlay').classList.add('show');
}

function hideLoadingOverlay() {
    document.getElementById('loadingOverlay').classList.remove('show');
}

function showNoDataState() {
    const chartsGrid = document.querySelector('.charts-grid');
    chartsGrid.innerHTML = `
        <div class="no-data" style="grid-column: 1 / -1;">
            <div class="no-data-icon">📊</div>
            <h3>No Transaction Data</h3>
            <p>No transactions match the current filters. Try adjusting your filter criteria or add some transactions.</p>
            <button class="add-transaction-btn" onclick="goBack()">Go to Dashboard</button>
        </div>
    `;
}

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
    } else if (type === 'info') {
        icon.textContent = 'ℹ️';
        toast.className = 'toast-notification info';
    }
    
    toast.classList.add('show');
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 4000);
}

// Profile dropdown functions
function toggleProfile() {
    const dropdown = document.getElementById('profileDropdown');
    const overlay = document.getElementById('overlay');
    
    dropdown.classList.toggle('show');
    overlay.classList.toggle('show');
}

function closeProfile() {
    document.getElementById('profileDropdown').classList.remove('show');
    document.getElementById('overlay').classList.remove('show');
}

function editProfile() {
    showToastNotification('Edit Profile feature coming soon!', 'info');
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

function goBack() {
    window.location.href = `/welcome?userId=${currentUserId}`;
}
// Currency formatting function
function formatCurrency(amount) {
    const numAmount = parseFloat(amount) || 0;
    return `${currentUserSettings.currency_symbol}${numAmount.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    })}`;
}

// Apply theme function
function applyTheme(theme) {
    const body = document.body;
    if (theme === 'dark') {
        body.classList.add('dark-theme');
    } else {
        body.classList.remove('dark-theme');
    }
}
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
            console.log('Theme saved successfully');
        } else {
            console.error('Failed to save theme');
        }
    } catch (error) {
        console.error('Error saving theme:', error);
    }
}
// Quick theme toggle function
function toggleThemeQuick() {
    const newTheme = currentUserSettings.theme === 'light' ? 'dark' : 'light';
    applyTheme(newTheme);
    currentUserSettings.theme = newTheme;
    
    // Update theme icon
    updateThemeIcon(newTheme);
    
    // Save theme
    saveThemeInstantly(newTheme);
    
    showToastNotification(`Switched to ${newTheme} mode`, 'success');
}

// Update theme icon
function updateThemeIcon(theme) {
    const themeIcon = document.querySelector('.theme-icon');
    if (themeIcon) {
        themeIcon.textContent = theme === 'light' ? '🌙' : '☀️';
    }
}

// Toggle navigation sidebar
function toggleNavSidebar() {
    const sidebar = document.getElementById('navSidebar');
    const overlay = document.getElementById('navOverlay');
    
    sidebar.classList.toggle('show');
    overlay.classList.toggle('show');
}

// Navigate to different pages
function navigateTo(page) {
    const userId = currentUserId;
    
    if (!userId) {
        window.location.href = '/';
        return;
    }
    
    switch(page) {
        case 'welcome':
            window.location.href = `/welcome?userId=${userId}`;
            break;
        case 'reports':
            window.location.href = `/reports?userId=${userId}`;
            break;
        case 'tools':
            window.location.href = `/tools.html?userId=${userId}`;
            break;
        case 'analytics':
            // Already on analytics page
            toggleNavSidebar();
            break;
        case 'reminders':
            window.location.href = `reminders.html?userId=${userId}`;
            break;
        default:
            window.location.href = `/welcome?userId=${userId}`;
    }
    
    // Prevent default anchor behavior
    return false;
}

// Navigate to previous page
function navigatePrevious() {
    // Current page is Analytics (index 2)
    // Previous page is Reports (index 1)
    navigateTo('reports');
}

// Navigate to next page
function navigateNext() {
    // Current page is Analytics (index 2)
    // Next page is Home/Welcome (index 0) - circular navigation
    navigateTo('welcome');
}

// Show transaction list modal
function showTransactionList() {
    const modal = document.createElement('div');
    modal.className = 'transaction-modal';
    modal.id = 'transactionModal';
    
    const modalContent = `
        <div class="transaction-modal-content">
            <div class="transaction-modal-header">
                <h2>📝 All Transactions</h2>
                <button class="close-modal-btn" onclick="closeTransactionModal()">✕</button>
            </div>
            <div class="transaction-modal-body">
                <div class="transaction-list" id="transactionList">
                    ${generateTransactionListHTML()}
                </div>
            </div>
        </div>
    `;
    
    modal.innerHTML = modalContent;
    document.body.appendChild(modal);
    
    // Show modal with animation
    setTimeout(() => {
        modal.classList.add('show');
    }, 10);
}

// Generate transaction list HTML
function generateTransactionListHTML() {
    if (filteredTransactions.length === 0) {
        return '<div class="no-transactions">No transactions found</div>';
    }
    
    return filteredTransactions.map(transaction => {
        const date = new Date(transaction.datetime);
        const formattedDate = date.toLocaleDateString('en-US', { 
            year: 'numeric', 
            month: 'short', 
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
        
        return `
            <div class="transaction-item ${transaction.type}">
                <div class="transaction-info">
                    <div class="transaction-category">${getCategoryDisplayName(transaction.category)}</div>
                    <div class="transaction-description">${transaction.description || 'No description'}</div>
                    <div class="transaction-date">${formattedDate}</div>
                </div>
                <div class="transaction-amount ${transaction.type}">
                    ${transaction.type === 'saving' ? '+' : '-'}${formatCurrency(transaction.amount)}
                </div>
                <div class="transaction-actions">
                    <button class="edit-btn" onclick="editTransaction(${transaction.id})" title="Edit">✏️</button>
                    <button class="delete-btn" onclick="deleteTransaction(${transaction.id})" title="Delete">🗑️</button>
                </div>
            </div>
        `;
    }).join('');
}

// Close transaction modal
function closeTransactionModal() {
    const modal = document.getElementById('transactionModal');
    if (modal) {
        modal.classList.remove('show');
        setTimeout(() => {
            modal.remove();
        }, 300);
    }
}

// Edit transaction
async function editTransaction(transactionId) {
    const transaction = allTransactions.find(t => t.id === transactionId);
    if (!transaction) {
        showToastNotification('Transaction not found', 'error');
        return;
    }
    
    // Close transaction list modal
    closeTransactionModal();
    
    // Fetch user's custom categories
    let customCategories = { saving: [], expense: [] };
    try {
        const response = await fetch(`/api/categories/${currentUserId}`);
        if (response.ok) {
            const data = await response.json();
            customCategories = data.categories;
        }
    } catch (error) {
        console.error('Error fetching categories:', error);
    }
    
    // Create edit modal
    const modal = document.createElement('div');
    modal.className = 'transaction-modal';
    modal.id = 'editTransactionModal';
    
    const date = new Date(transaction.datetime);
    const formattedDate = date.toISOString().slice(0, 16);
    
    // Define default categories
    const defaultSavingCategories = [
        { value: '🏦 Fixed Deposit', label: '🏦 Fixed Deposit' },
        { value: '📊 Mutual Fund', label: '📊 Mutual Fund' },
        { value: '📈 Shares', label: '📈 Shares' },
        { value: '🥇 Gold', label: '🥇 Gold' },
        { value: '🏠 Real Estate', label: '🏠 Real Estate' },
        { value: '🚨 Emergency Fund', label: '🚨 Emergency Fund' },
        { value: '👴 Retirement Fund', label: '👴 Retirement Fund' }
    ];
    
    const defaultExpenseCategories = [
        { value: 'grocery', label: '🛒 Grocery' },
        { value: 'health', label: '🏥 Health' },
        { value: 'clothes', label: '👕 Clothes' },
        { value: 'entertainment', label: '🎬 Entertainment' },
        { value: 'transport', label: '🚗 Transport' },
        { value: 'education', label: '📚 Education' },
        { value: 'utilities', label: '💡 Utilities' },
        { value: 'dining', label: '🍽️ Dining' },
        { value: 'travel', label: '✈️ Travel' },
        { value: 'rent', label: '🏠 Rent' },
        { value: 'insurance', label: '🛡️ Insurance' },
        { value: 'fuel', label: '⛽ Fuel' },
        { value: 'shopping', label: '🛍️ Shopping' },
        { value: 'bills', label: '📄 Bills' },
        { value: 'other', label: '📦 Other' }
    ];
    
    // Generate category options based on type
    function generateCategoryOptions(type) {
        const defaultCategories = type === 'saving' ? defaultSavingCategories : defaultExpenseCategories;
        const userCategories = customCategories[type] || [];
        
        let options = '';
        
        // Add default categories
        defaultCategories.forEach(cat => {
            const selected = transaction.category === cat.value ? 'selected' : '';
            options += `<option value="${cat.value}" ${selected}>${cat.label}</option>`;
        });
        
        // Add custom categories
        if (userCategories.length > 0) {
            options += '<optgroup label="Custom Categories">';
            userCategories.forEach(cat => {
                const selected = transaction.category === cat.name ? 'selected' : '';
                options += `<option value="${cat.name}" ${selected}>${cat.icon} ${cat.name}</option>`;
            });
            options += '</optgroup>';
        }
        
        return options;
    }
    
    const modalContent = `
        <div class="transaction-modal-content edit-modal">
            <div class="transaction-modal-header">
                <h2>✏️ Edit Transaction</h2>
                <button class="close-modal-btn" onclick="closeEditModal()">✕</button>
            </div>
            <div class="transaction-modal-body">
                <form id="editTransactionForm" onsubmit="saveEditedTransaction(event, ${transactionId})">
                    <div class="form-group">
                        <label for="editType">Transaction Type: <span class="required">*</span></label>
                        <select id="editType" required onchange="updateEditCategoryOptions()">
                            <option value="saving" ${transaction.type === 'saving' ? 'selected' : ''}>💰 Saving</option>
                            <option value="expense" ${transaction.type === 'expense' ? 'selected' : ''}>💸 Expense</option>
                        </select>
                    </div>
                    
                    <div class="form-group">
                        <label for="editAmount">Amount: <span class="required">*</span></label>
                        <div class="amount-input-wrapper">
                            <span class="currency-symbol">${currentUserSettings.currency_symbol}</span>
                            <input type="number" id="editAmount" step="0.01" min="0.01" value="${transaction.amount}" required placeholder="0.00">
                            <div class="amount-controls">
                                <button type="button" class="amount-btn plus-btn" onclick="incrementAmount()">+</button>
                                <button type="button" class="amount-btn minus-btn" onclick="decrementAmount()">−</button>
                            </div>
                        </div>
                    </div>
                    
                    <div class="form-group">
                        <label for="editCategory">Category: <span class="required">*</span></label>
                        <select id="editCategory" required>
                            ${generateCategoryOptions(transaction.type)}
                        </select>
                    </div>
                    
                    <div class="form-group">
                        <label for="editDescription">Description:</label>
                        <textarea id="editDescription" rows="3" placeholder="Add a note about this transaction...">${transaction.description || ''}</textarea>
                    </div>
                    
                    <div class="form-group">
                        <label for="editDatetime">Date & Time: <span class="required">*</span></label>
                        <input type="datetime-local" id="editDatetime" value="${formattedDate}" required>
                    </div>
                    
                    <div class="form-actions">
                        <button type="button" class="cancel-btn" onclick="closeEditModal()">✕ Cancel</button>
                        <button type="submit" class="save-btn">💾 Save Changes</button>
                    </div>
                </form>
            </div>
        </div>
    `;
    
    modal.innerHTML = modalContent;
    document.body.appendChild(modal);
    
    // Store categories data for dynamic updates
    window.editModalCategories = {
        saving: defaultSavingCategories,
        expense: defaultExpenseCategories,
        custom: customCategories
    };
    
    // Show modal with animation
    setTimeout(() => {
        modal.classList.add('show');
    }, 10);
}

// Update category options when type changes in edit modal
function updateEditCategoryOptions() {
    const typeSelect = document.getElementById('editType');
    const categorySelect = document.getElementById('editCategory');
    const type = typeSelect.value;
    
    if (!window.editModalCategories) return;
    
    const defaultCategories = window.editModalCategories[type];
    const customCategories = window.editModalCategories.custom[type] || [];
    
    let options = '';
    
    // Add default categories
    defaultCategories.forEach(cat => {
        options += `<option value="${cat.value}">${cat.label}</option>`;
    });
    
    // Add custom categories
    if (customCategories.length > 0) {
        options += '<optgroup label="Custom Categories">';
        customCategories.forEach(cat => {
            options += `<option value="${cat.name}">${cat.icon} ${cat.name}</option>`;
        });
        options += '</optgroup>';
    }
    
    categorySelect.innerHTML = options;
}

// Increment amount
function incrementAmount() {
    const amountInput = document.getElementById('editAmount');
    if (amountInput) {
        const currentValue = parseFloat(amountInput.value) || 0;
        amountInput.value = (currentValue + 1).toFixed(2);
    }
}

// Decrement amount
function decrementAmount() {
    const amountInput = document.getElementById('editAmount');
    if (amountInput) {
        const currentValue = parseFloat(amountInput.value) || 0;
        const newValue = Math.max(0.01, currentValue - 1);
        amountInput.value = newValue.toFixed(2);
    }
}

// Close edit modal
function closeEditModal() {
    const modal = document.getElementById('editTransactionModal');
    if (modal) {
        modal.classList.remove('show');
        setTimeout(() => {
            modal.remove();
        }, 300);
    }
}

// Save edited transaction
async function saveEditedTransaction(event, transactionId) {
    event.preventDefault();
    
    const type = document.getElementById('editType').value;
    const amount = parseFloat(document.getElementById('editAmount').value);
    const category = document.getElementById('editCategory').value;
    const description = document.getElementById('editDescription').value;
    const datetime = document.getElementById('editDatetime').value;
    
    if (!type || !amount || !category || !datetime) {
        showToastNotification('Please fill in all required fields', 'error');
        return;
    }
    
    if (amount <= 0) {
        showToastNotification('Amount must be greater than 0', 'error');
        return;
    }
    
    try {
        showLoadingOverlay();
        
        const response = await fetch(`/api/transactions/${transactionId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                type,
                amount,
                category,
                description,
                datetime
            })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showToastNotification('Transaction updated successfully!', 'success');
            closeEditModal();
            
            // Reload analytics data
            await loadAnalytics();
        } else {
            showToastNotification(data.error || 'Failed to update transaction', 'error');
        }
    } catch (error) {
        console.error('Error updating transaction:', error);
        showToastNotification('Error updating transaction', 'error');
    } finally {
        hideLoadingOverlay();
    }
}

// Delete transaction
async function deleteTransaction(transactionId) {
    if (!confirm('Are you sure you want to delete this transaction? This action cannot be undone.')) {
        return;
    }
    
    try {
        showLoadingOverlay();
        
        const response = await fetch(`/api/transactions/${transactionId}`, {
            method: 'DELETE'
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showToastNotification('Transaction deleted successfully!', 'success');
            
            // Close modal if open
            closeTransactionModal();
            
            // Reload analytics data
            await loadAnalytics();
        } else {
            showToastNotification(data.error || 'Failed to delete transaction', 'error');
        }
    } catch (error) {
        console.error('Error deleting transaction:', error);
        showToastNotification('Error deleting transaction', 'error');
    } finally {
        hideLoadingOverlay();
    }
}