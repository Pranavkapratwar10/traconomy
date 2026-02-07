// Tools Page JavaScript

// Dark Mode Detection and Application
function initializeDarkMode() {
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

function updateThemeToggle(isDark) {
    // No theme toggle button on this page, but keep function for compatibility
}

// Go back to dashboard
function goBackToDashboard() {
    const urlParams = new URLSearchParams(window.location.search);
    const userId = urlParams.get('userId');
    
    if (userId) {
        window.location.href = `welcome.html?userId=${userId}`;
    } else {
        window.location.href = 'welcome.html';
    }
}

// Calculator Modal Functions
function openCalculatorModal(type) {
    document.getElementById(type + 'Modal').classList.add('show');
    // Clear previous results
    const resultSection = document.getElementById(type + 'Result');
    if (resultSection) {
        resultSection.style.display = 'none';
    }
}

function closeCalculatorModal(type) {
    document.getElementById(type + 'Modal').classList.remove('show');
}

// Close modals when clicking outside
window.addEventListener('click', function(event) {
    const modals = ['emiModal', 'sipModal', 'taxModal', 'fdModal'];
    modals.forEach(modalId => {
        const modal = document.getElementById(modalId);
        if (event.target === modal) {
            modal.classList.remove('show');
        }
    });
});

// EMI Calculator Function
function calculateEMI() {
    const loanAmount = parseFloat(document.getElementById('emiLoanAmount').value);
    const annualRate = parseFloat(document.getElementById('emiInterestRate').value);
    const loanTenureYears = parseFloat(document.getElementById('emiLoanTenure').value);
    
    // Validation
    if (!loanAmount || !annualRate || !loanTenureYears) {
        alert('Please fill in all fields');
        return;
    }
    
    if (loanAmount <= 0 || annualRate <= 0 || loanTenureYears <= 0) {
        alert('Please enter valid positive numbers');
        return;
    }
    
    // EMI Calculation
    const monthlyRate = (annualRate / 12) / 100;
    const numberOfMonths = loanTenureYears * 12;
    
    const emi = (loanAmount * monthlyRate * Math.pow(1 + monthlyRate, numberOfMonths)) / 
                (Math.pow(1 + monthlyRate, numberOfMonths) - 1);
    
    const totalPayment = emi * numberOfMonths;
    const totalInterest = totalPayment - loanAmount;
    
    // Display Results
    document.getElementById('monthlyEMI').textContent = `₹${emi.toLocaleString('en-IN', {maximumFractionDigits: 0})}`;
    document.getElementById('totalPayment').textContent = `₹${totalPayment.toLocaleString('en-IN', {maximumFractionDigits: 0})}`;
    document.getElementById('totalInterest').textContent = `₹${totalInterest.toLocaleString('en-IN', {maximumFractionDigits: 0})}`;
    
    document.getElementById('emiResult').style.display = 'block';
}

// SIP Calculator Function
function calculateSIP() {
    const monthlyAmount = parseFloat(document.getElementById('sipAmount').value);
    const annualRate = parseFloat(document.getElementById('sipRate').value);
    const years = parseFloat(document.getElementById('sipTenure').value);
    
    if (!monthlyAmount || !annualRate || !years) {
        alert('Please fill in all fields');
        return;
    }
    
    if (monthlyAmount <= 0 || annualRate <= 0 || years <= 0) {
        alert('Please enter valid positive numbers');
        return;
    }
    
    const monthlyRate = (annualRate / 12) / 100;
    const months = years * 12;
    
    // SIP Formula: FV = P * [((1 + r)^n - 1) / r] * (1 + r)
    const futureValue = monthlyAmount * (((Math.pow(1 + monthlyRate, months) - 1) / monthlyRate) * (1 + monthlyRate));
    const totalInvestment = monthlyAmount * months;
    const totalGains = futureValue - totalInvestment;
    
    document.getElementById('totalInvestment').textContent = `₹${totalInvestment.toLocaleString('en-IN', {maximumFractionDigits: 0})}`;
    document.getElementById('maturityAmount').textContent = `₹${futureValue.toLocaleString('en-IN', {maximumFractionDigits: 0})}`;
    document.getElementById('totalGains').textContent = `₹${totalGains.toLocaleString('en-IN', {maximumFractionDigits: 0})}`;
    
    document.getElementById('sipResult').style.display = 'block';
}

// Tax Calculator Function
function calculateTax() {
    const annualIncome = parseFloat(document.getElementById('annualIncome').value);
    const regime = document.getElementById('taxRegime').value;
    const deductions = parseFloat(document.getElementById('deductions').value) || 0;
    
    if (!annualIncome) {
        alert('Please enter annual income');
        return;
    }
    
    if (annualIncome < 0) {
        alert('Please enter valid income');
        return;
    }
    
    let taxableIncome = annualIncome - deductions;
    let tax = 0;
    
    // Simplified tax calculation (Old Regime)
    if (regime === 'old') {
        if (taxableIncome > 250000) {
            if (taxableIncome <= 500000) {
                tax = (taxableIncome - 250000) * 0.05;
            } else if (taxableIncome <= 1000000) {
                tax = 250000 * 0.05 + (taxableIncome - 500000) * 0.20;
            } else {
                tax = 250000 * 0.05 + 500000 * 0.20 + (taxableIncome - 1000000) * 0.30;
            }
        }
    } else {
        // New Regime
        if (taxableIncome > 300000) {
            if (taxableIncome <= 600000) {
                tax = (taxableIncome - 300000) * 0.05;
            } else if (taxableIncome <= 900000) {
                tax = 300000 * 0.05 + (taxableIncome - 600000) * 0.10;
            } else if (taxableIncome <= 1200000) {
                tax = 300000 * 0.05 + 300000 * 0.10 + (taxableIncome - 900000) * 0.15;
            } else if (taxableIncome <= 1500000) {
                tax = 300000 * 0.05 + 300000 * 0.10 + 300000 * 0.15 + (taxableIncome - 1200000) * 0.20;
            } else {
                tax = 300000 * 0.05 + 300000 * 0.10 + 300000 * 0.15 + 300000 * 0.20 + (taxableIncome - 1500000) * 0.30;
            }
        }
    }
    
    const netIncome = annualIncome - tax;
    
    document.getElementById('taxableIncome').textContent = `₹${taxableIncome.toLocaleString('en-IN', {maximumFractionDigits: 0})}`;
    document.getElementById('incomeTax').textContent = `₹${tax.toLocaleString('en-IN', {maximumFractionDigits: 0})}`;
    document.getElementById('netIncome').textContent = `₹${netIncome.toLocaleString('en-IN', {maximumFractionDigits: 0})}`;
    
    document.getElementById('taxResult').style.display = 'block';
}

// FD Calculator Function
function calculateFD() {
    const principal = parseFloat(document.getElementById('fdAmount').value);
    const rate = parseFloat(document.getElementById('fdRate').value);
    const time = parseFloat(document.getElementById('fdTenure').value);
    const frequency = parseFloat(document.getElementById('compoundFreq').value);
    
    if (!principal || !rate || !time) {
        alert('Please fill in all fields');
        return;
    }
    
    if (principal <= 0 || rate <= 0 || time <= 0) {
        alert('Please enter valid positive numbers');
        return;
    }
    
    // Compound Interest Formula: A = P(1 + r/n)^(nt)
    const amount = principal * Math.pow((1 + (rate / 100) / frequency), (frequency * time));
    const interest = amount - principal;
    
    document.getElementById('fdPrincipal').textContent = `₹${principal.toLocaleString('en-IN', {maximumFractionDigits: 0})}`;
    document.getElementById('fdMaturity').textContent = `₹${amount.toLocaleString('en-IN', {maximumFractionDigits: 0})}`;
    document.getElementById('fdInterest').textContent = `₹${interest.toLocaleString('en-IN', {maximumFractionDigits: 0})}`;
    
    document.getElementById('fdResult').style.display = 'block';
}

// Initialize page
document.addEventListener('DOMContentLoaded', function() {
    initializeDarkMode();
    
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
    
    // Listen for storage changes (when user changes theme in another tab/page)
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
});