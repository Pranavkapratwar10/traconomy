// Password validation and strength checker
function checkPasswordStrength(password) {
    const requirements = {
        length: password.length >= 8,
        uppercase: /[A-Z]/.test(password),
        special: /[!@#$%^&*(),.?":{}|<>]/.test(password)
    };
    
    // Update requirement indicators
    document.getElementById('length').classList.toggle('valid', requirements.length);
    document.getElementById('uppercase').classList.toggle('valid', requirements.uppercase);
    document.getElementById('special').classList.toggle('valid', requirements.special);
    
    // Calculate strength
    const validCount = Object.values(requirements).filter(Boolean).length;
    const strengthElement = document.getElementById('passwordStrength');
    
    if (password.length === 0) {
        strengthElement.textContent = '';
        strengthElement.className = 'password-strength';
        return false;
    }
    
    if (validCount === 3) {
        strengthElement.textContent = 'Strong Password';
        strengthElement.className = 'password-strength strength-strong';
        return true;
    } else if (validCount === 2) {
        strengthElement.textContent = 'Medium Password';
        strengthElement.className = 'password-strength strength-medium';
        return false;
    } else {
        strengthElement.textContent = 'Weak Password';
        strengthElement.className = 'password-strength strength-weak';
        return false;
    }
}

// Validate email format
function validateEmail(email) {
    const emailRegex = /^[^\s@]+@gmail\.com$/;
    return emailRegex.test(email);
}

// Validate mobile number
function validateMobile(mobile) {
    const mobileRegex = /^[0-9]{10}$/;
    return mobileRegex.test(mobile);
}

// Show message to user
function showMessage(text, type, elementId = 'message') {
    const messageElement = document.getElementById(elementId);
    messageElement.textContent = text;
    messageElement.className = `message ${type}`;
    
    // Auto hide after 5 seconds
    setTimeout(() => {
        messageElement.textContent = '';
        messageElement.className = 'message';
    }, 5000);
}

// Sign in function
async function signIn(email, password) {
    try {
        console.log('Attempting sign in for:', email);
        
        const response = await fetch('/api/signin', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email, password })
        });
        
        console.log('Sign in response status:', response.status);
        
        const result = await response.json();
        console.log('Sign in result:', result);
        
        if (response.ok) {
            showMessage('Sign in successful! Redirecting...', 'success', 'signInMessage');
            
            // Check if admin login
            if (result.isAdmin) {
                sessionStorage.setItem('adminAuth', 'true');
                setTimeout(() => {
                    document.getElementById('signInModal').style.display = 'none';
                    window.location.href = '/admin';
                }, 1500);
            } else {
                console.log('Redirecting to welcome page with userId:', result.user.id);
                
                // Close modal and redirect to welcome page
                setTimeout(() => {
                    document.getElementById('signInModal').style.display = 'none';
                    const redirectUrl = `/welcome?userId=${result.user.id}`;
                    console.log('Redirect URL:', redirectUrl);
                    window.location.href = redirectUrl;
                }, 1500);
            }
        } else {
            console.error('Sign in failed:', result);
            showMessage(result.error || 'Sign in failed', 'error', 'signInMessage');
        }
    } catch (error) {
        console.error('Sign in error:', error);
        showMessage('Network error. Please try again.', 'error', 'signInMessage');
    }
}

// Initialize database and create table
async function initializeDatabase() {
    try {
        const response = await fetch('/api/init-db', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            }
        });
        
        if (!response.ok) {
            throw new Error('Failed to initialize database');
        }
        
        console.log('Database initialized successfully');
    } catch (error) {
        console.error('Database initialization error:', error);
    }
}

// Submit form data
async function submitForm(formData) {
    try {
        console.log('Submitting form data:', formData);
        
        const response = await fetch('/api/register', {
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
            showMessage('Registration successful! Redirecting...', 'success');
            document.getElementById('registrationForm').reset();
            document.getElementById('passwordStrength').textContent = '';
            document.getElementById('passwordStrength').className = 'password-strength';
            
            // Reset password requirements
            document.querySelectorAll('.password-requirements li').forEach(li => {
                li.classList.remove('valid');
            });
            
            // Redirect to welcome page after 2 seconds
            setTimeout(() => {
                window.location.href = `/welcome?userId=${result.userId}`;
            }, 2000);
        } else {
            showMessage(result.error || 'Registration failed', 'error');
        }
    } catch (error) {
        console.error('Registration error:', error);
        showMessage('Network error. Please try again. Make sure you are accessing via http://localhost:3000', 'error');
    }
}

// Event listeners
document.addEventListener('DOMContentLoaded', function() {
    // Check if page is accessed via server
    if (window.location.protocol === 'file:') {
        showMessage('Please access this page via http://localhost:3000 instead of opening the file directly', 'error');
        return;
    }
    
    // Initialize database on page load
    initializeDatabase();
    
    const passwordInput = document.getElementById('password');
    const form = document.getElementById('registrationForm');
    const submitBtn = document.getElementById('submitBtn');
    
    // Only add event listeners if elements exist (for landing page)
    if (passwordInput && form && submitBtn) {
        // Password strength checking
        passwordInput.addEventListener('input', function() {
            const isStrong = checkPasswordStrength(this.value);
            submitBtn.disabled = !isStrong;
        });
        
        // Form submission
        form.addEventListener('submit', function(e) {
            e.preventDefault();
        
        const formData = {
            fullname: document.getElementById('fullname').value.trim(),
            email: document.getElementById('email').value.trim(),
            password: document.getElementById('password').value,
            mobile: document.getElementById('mobile').value.trim()
        };
        
        // Validation
        if (!formData.fullname) {
            showMessage('Please enter your full name', 'error');
            return;
        }
        
        if (!validateEmail(formData.email)) {
            showMessage('Please enter a valid Gmail address', 'error');
            return;
        }
        
        if (!checkPasswordStrength(formData.password)) {
            showMessage('Password must meet all requirements', 'error');
            return;
        }
        
        if (!validateMobile(formData.mobile)) {
            showMessage('Please enter a valid 10-digit mobile number', 'error');
            return;
        }
        
        submitForm(formData);
    });
    
    // Real-time email validation
    document.getElementById('email').addEventListener('blur', function() {
        if (this.value && !validateEmail(this.value)) {
            showMessage('Please enter a valid Gmail address', 'error');
        }
    });
    
    // Real-time mobile validation
    document.getElementById('mobile').addEventListener('blur', function() {
        if (this.value && !validateMobile(this.value)) {
            showMessage('Please enter a valid 10-digit mobile number', 'error');
        }
    });
    }
    
    // Sign In Modal functionality
    const signInBtn = document.getElementById('signInBtn');
    const signInModal = document.getElementById('signInModal');
    const closeModal = document.getElementById('closeModal');
    const signInForm = document.getElementById('signInForm');
    
    // Only add sign in modal listeners if elements exist
    if (signInBtn && signInModal && closeModal && signInForm) {
    // Open sign in modal
    signInBtn.addEventListener('click', function() {
        signInModal.style.display = 'block';
        document.getElementById('signInEmail').focus();
    });
    
    // Close modal when clicking X
    closeModal.addEventListener('click', function() {
        signInModal.style.display = 'none';
        signInForm.reset();
        document.getElementById('signInMessage').textContent = '';
        document.getElementById('signInMessage').className = 'message';
    });
    
    // Close modal when clicking outside
    window.addEventListener('click', function(event) {
        if (event.target === signInModal) {
            signInModal.style.display = 'none';
            signInForm.reset();
            document.getElementById('signInMessage').textContent = '';
            document.getElementById('signInMessage').className = 'message';
        }
    });
    
    // Handle sign in form submission
    signInForm.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const email = document.getElementById('signInEmail').value.trim();
        const password = document.getElementById('signInPassword').value;
        
        // Basic validation
        if (!email || !password) {
            showMessage('Please enter both email and password', 'error', 'signInMessage');
            return;
        }
        
        if (!validateEmail(email)) {
            showMessage('Please enter a valid Gmail address', 'error', 'signInMessage');
            return;
        }
        
        // Call sign in function
        signIn(email, password);
    });
    
    // Close modal with Escape key
    document.addEventListener('keydown', function(event) {
        if (event.key === 'Escape' && signInModal.style.display === 'block') {
            signInModal.style.display = 'none';
            signInForm.reset();
            document.getElementById('signInMessage').textContent = '';
            document.getElementById('signInMessage').className = 'message';
        }
    });
    }
});