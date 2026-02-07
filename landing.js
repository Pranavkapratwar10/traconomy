// Landing Page JavaScript

// Toggle Password Visibility
function togglePasswordVisibility(inputId, button) {
    const input = document.getElementById(inputId);
    
    if (input.type === 'password') {
        input.type = 'text';
        button.innerHTML = '🙈 Hide Password';
    } else {
        input.type = 'password';
        button.innerHTML = '👁️ Show Password';
    }
}

// Show Login Modal (shows sign in form)
function showLoginModal() {
    document.getElementById('signupModal').classList.add('show');
}

// Close Login Modal (closes sign in form)
function closeLoginModal() {
    document.getElementById('signupModal').classList.remove('show');
}

// Show Signup Modal (shows sign up form)
function showSignupModal() {
    document.getElementById('loginModal').classList.add('show');
}

// Close Signup Modal (closes sign up form)
function closeSignupModal() {
    document.getElementById('loginModal').classList.remove('show');
}

// Switch from Signup to Login (from sign up form to sign in form)
function switchToLogin() {
    closeSignupModal();
    showLoginModal();
}

// Switch from Login to Signup (from sign in form to sign up form)
function switchToSignup() {
    closeLoginModal();
    showSignupModal();
}

// Scroll to Features
function scrollToFeatures() {
    document.getElementById('features').scrollIntoView({ behavior: 'smooth' });
}

// Close modals when clicking outside
window.onclick = function(event) {
    const loginModal = document.getElementById('loginModal');
    const signupModal = document.getElementById('signupModal');
    
    if (event.target === signupModal) {
        closeLoginModal();
    }
    if (event.target === loginModal) {
        closeSignupModal();
    }
}

// Login Form Handler
document.getElementById('loginForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    const messageDiv = document.getElementById('loginMessage');
    
    try {
        const response = await fetch('/api/signin', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email, password })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            messageDiv.textContent = 'Login successful! Redirecting...';
            messageDiv.className = 'auth-message success';
            
            // Check if admin login
            if (data.isAdmin) {
                sessionStorage.setItem('adminAuth', 'true');
                setTimeout(() => {
                    window.location.href = '/admin';
                }, 1000);
            } else {
                setTimeout(() => {
                    window.location.href = `/welcome?userId=${data.user.id}`;
                }, 1000);
            }
        } else {
            messageDiv.textContent = data.error || 'Login failed';
            messageDiv.className = 'auth-message error';
        }
    } catch (error) {
        console.error('Error:', error);
        messageDiv.textContent = 'An error occurred. Please try again.';
        messageDiv.className = 'auth-message error';
    }
});

// Signup Form Handler
document.getElementById('signupForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const fullname = document.getElementById('signupFullname').value;
    const email = document.getElementById('signupEmail').value;
    const password = document.getElementById('signupPassword').value;
    const mobile = document.getElementById('signupMobile').value;
    const messageDiv = document.getElementById('signupMessage');
    
    // Validation
    if (!email.endsWith('@gmail.com')) {
        messageDiv.textContent = 'Please use a Gmail address (@gmail.com)';
        messageDiv.className = 'auth-message error';
        return;
    }
    
    if (password.length < 8 || !/[A-Z]/.test(password) || !/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
        messageDiv.textContent = 'Password does not meet requirements';
        messageDiv.className = 'auth-message error';
        return;
    }
    
    if (!/^[0-9]{10}$/.test(mobile)) {
        messageDiv.textContent = 'Mobile number must be 10 digits';
        messageDiv.className = 'auth-message error';
        return;
    }
    
    try {
        const response = await fetch('/api/register', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ fullname, email, password, mobile })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            messageDiv.textContent = 'Registration successful! Redirecting...';
            messageDiv.className = 'auth-message success';
            
            setTimeout(() => {
                window.location.href = `/welcome?userId=${data.userId}`;
            }, 1000);
        } else {
            messageDiv.textContent = data.error || 'Registration failed';
            messageDiv.className = 'auth-message error';
        }
    } catch (error) {
        console.error('Error:', error);
        messageDiv.textContent = 'An error occurred. Please try again.';
        messageDiv.className = 'auth-message error';
    }
});

// Password Strength Indicator
document.getElementById('signupPassword').addEventListener('input', function() {
    const password = this.value;
    const strengthDiv = document.getElementById('passwordStrength');
    
    // Check requirements
    const lengthReq = document.getElementById('length');
    const uppercaseReq = document.getElementById('uppercase');
    const specialReq = document.getElementById('special');
    
    // Length check
    if (password.length >= 8) {
        lengthReq.classList.add('valid');
    } else {
        lengthReq.classList.remove('valid');
    }
    
    // Uppercase check
    if (/[A-Z]/.test(password)) {
        uppercaseReq.classList.add('valid');
    } else {
        uppercaseReq.classList.remove('valid');
    }
    
    // Special character check
    if (/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
        specialReq.classList.add('valid');
    } else {
        specialReq.classList.remove('valid');
    }
    
    // Calculate strength
    let strength = 0;
    if (password.length >= 8) strength++;
    if (/[A-Z]/.test(password)) strength++;
    if (/[!@#$%^&*(),.?":{}|<>]/.test(password)) strength++;
    
    // Update strength indicator
    strengthDiv.className = 'password-strength';
    if (strength === 1) {
        strengthDiv.classList.add('weak');
    } else if (strength === 2) {
        strengthDiv.classList.add('medium');
    } else if (strength === 3) {
        strengthDiv.classList.add('strong');
    }
});
// Calculator Modal Functions
function openCalculatorModal(type) {
    document.getElementById(type + 'Modal').classList.add('show');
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
// Dark Mode Detection and Application
function initializeDarkMode() {
    // Check if user has dark mode preference stored
    const darkModePreference = localStorage.getItem('darkMode');
    const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    
    // Apply dark mode if user preference is set to dark or system prefers dark
    if (darkModePreference === 'enabled' || (darkModePreference === null && systemPrefersDark)) {
        document.documentElement.setAttribute('data-theme', 'dark');
    } else {
        document.documentElement.setAttribute('data-theme', 'light');
    }
}

// Initialize dark mode on page load
document.addEventListener('DOMContentLoaded', function() {
    initializeDarkMode();
    
    // Listen for system theme changes
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function(e) {
        // Only apply system preference if user hasn't manually set a preference
        if (localStorage.getItem('darkMode') === null) {
            if (e.matches) {
                document.documentElement.setAttribute('data-theme', 'dark');
            } else {
                document.documentElement.setAttribute('data-theme', 'light');
            }
        }
    });
});

// Function to toggle dark mode (can be called from other pages)
function toggleDarkMode() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('darkMode', newTheme === 'dark' ? 'enabled' : 'disabled');
}

// Function to set dark mode (can be called when user logs out)
function setDarkMode(enabled) {
    const theme = enabled ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('darkMode', enabled ? 'enabled' : 'disabled');
}

// Gmail Popup Function for Twitter Link
function showGmailPopup(event) {
    event.preventDefault();
    
    const gmail = 'pranavkapratwar106@gmail.com';
    
    // Create popup overlay
    const overlay = document.createElement('div');
    overlay.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.7);
        display: flex;
        justify-content: center;
        align-items: center;
        z-index: 10000;
        animation: fadeIn 0.3s ease;
    `;
    
    // Create popup content
    const popup = document.createElement('div');
    popup.style.cssText = `
        background: white;
        padding: 30px;
        border-radius: 15px;
        box-shadow: 0 10px 40px rgba(0, 0, 0, 0.3);
        text-align: center;
        max-width: 400px;
        animation: slideUp 0.3s ease;
    `;
    
    popup.innerHTML = `
        <div style="font-size: 48px; margin-bottom: 15px;">
            <i class="fab fa-x-twitter" style="color: #000;"></i>
        </div>
        <h3 style="color: #333; margin-bottom: 10px; font-size: 24px;">Contact via Email</h3>
        <p style="color: #666; margin-bottom: 20px;">Reach out to me at:</p>
        <div style="background: #f5f5f5; padding: 15px; border-radius: 8px; margin-bottom: 20px;">
            <p style="color: #333; font-size: 18px; font-weight: bold; margin: 0; word-break: break-all;">
                ${gmail}
            </p>
        </div>
        <div style="display: flex; gap: 10px; justify-content: center;">
            <button onclick="copyGmail('${gmail}')" style="
                background: #4caf50;
                color: white;
                border: none;
                padding: 12px 24px;
                border-radius: 8px;
                cursor: pointer;
                font-size: 16px;
                font-weight: bold;
                transition: background 0.3s;
            " onmouseover="this.style.background='#45a049'" onmouseout="this.style.background='#4caf50'">
                📋 Copy Email
            </button>
            <button onclick="this.closest('.gmail-popup-overlay').remove()" style="
                background: #666;
                color: white;
                border: none;
                padding: 12px 24px;
                border-radius: 8px;
                cursor: pointer;
                font-size: 16px;
                font-weight: bold;
                transition: background 0.3s;
            " onmouseover="this.style.background='#555'" onmouseout="this.style.background='#666'">
                Close
            </button>
        </div>
    `;
    
    overlay.appendChild(popup);
    overlay.className = 'gmail-popup-overlay';
    
    // Close on overlay click
    overlay.addEventListener('click', function(e) {
        if (e.target === overlay) {
            overlay.remove();
        }
    });
    
    document.body.appendChild(overlay);
}

// Copy Gmail to Clipboard
function copyGmail(email) {
    navigator.clipboard.writeText(email).then(() => {
        // Show success message
        const btn = event.target;
        const originalText = btn.innerHTML;
        btn.innerHTML = '✓ Copied!';
        btn.style.background = '#2196F3';
        
        setTimeout(() => {
            btn.innerHTML = originalText;
            btn.style.background = '#4caf50';
        }, 2000);
    }).catch(err => {
        alert('Failed to copy email. Please copy manually: ' + email);
    });
}

// Add CSS animations
const style = document.createElement('style');
style.textContent = `
    @keyframes fadeIn {
        from { opacity: 0; }
        to { opacity: 1; }
    }
    
    @keyframes slideUp {
        from { 
            transform: translateY(50px);
            opacity: 0;
        }
        to { 
            transform: translateY(0);
            opacity: 1;
        }
    }
`;
document.head.appendChild(style);
