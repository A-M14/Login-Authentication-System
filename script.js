// DOM Elements
const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
const logoutBtn = document.getElementById('logoutBtn');
const togglePasswordBtns = document.querySelectorAll('.toggle-password');
const alertBox = document.getElementById('alert');

// Check authentication status on page load
document.addEventListener('DOMContentLoaded', () => {
    checkAuthStatus();
    initializeEventListeners();
});

// Check if user is authenticated
function checkAuthStatus() {
    const currentUser = sessionStorage.getItem('currentUser');
    const currentPath = window.location.pathname.split('/').pop();
    
    // Redirect to dashboard if already logged in and trying to access auth pages
    if ((currentPath === 'index.html' || currentPath === 'register.html' || currentPath === '') && currentUser) {
        window.location.href = 'dashboard.html';
    }
    // Redirect to login if not authenticated and trying to access dashboard
    else if (currentPath === 'dashboard.html' && !currentUser) {
        window.location.href = 'index.html';
    }
    
    // If on dashboard, load user data
    if (currentPath === 'dashboard.html' && currentUser) {
        loadUserData(JSON.parse(currentUser));
    }
}

// Initialize event listeners
function initializeEventListeners() {
    // Toggle password visibility
    if (togglePasswordBtns.length > 0) {
        togglePasswordBtns.forEach(btn => {
            btn.addEventListener('click', togglePasswordVisibility);
        });
    }
    
    // Login form submission
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }
    
    // Register form submission
    if (registerForm) {
        registerForm.addEventListener('submit', handleRegister);
    }
    
    // Logout button
    if (logoutBtn) {
        logoutBtn.addEventListener('click', handleLogout);
    }
}

// Toggle password visibility
function togglePasswordVisibility(e) {
    const input = e.target.previousElementSibling;
    const type = input.getAttribute('type') === 'password' ? 'text' : 'password';
    input.setAttribute('type', type);
    e.target.classList.toggle('fa-eye');
    e.target.classList.toggle('fa-eye-slash');
}

// Handle login form submission
async function handleLogin(e) {
    e.preventDefault();
    
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    
    // Basic validation
    if (!email || !password) {
        showAlert('Please fill in all fields', 'error');
        return;
    }
    
    // Get users from localStorage
    const users = JSON.parse(localStorage.getItem('users') || '[]');
    const user = users.find(u => u.email === email);
    
    // Check if user exists
    if (!user) {
        showAlert('Invalid email or password', 'error');
        return;
    }
    
    // Verify password
    const isPasswordValid = await verifyPassword(password, user.passwordHash);
    
    if (!isPasswordValid) {
        showAlert('Invalid email or password', 'error');
        return;
    }
    
    // Login successful
    const userSession = { email: user.email, name: user.name };
    sessionStorage.setItem('currentUser', JSON.stringify(userSession));
    
    showAlert('Login successful! Redirecting...', 'success');
    
    // Redirect to dashboard after a short delay
    setTimeout(() => {
        window.location.href = 'dashboard.html';
    }, 1500);
}

// Handle registration form submission
async function handleRegister(e) {
    e.preventDefault();
    
    const fullName = document.getElementById('fullName').value.trim();
    const email = document.getElementById('regEmail').value.trim();
    const password = document.getElementById('regPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    
    // Basic validation
    if (!fullName || !email || !password || !confirmPassword) {
        showAlert('Please fill in all fields', 'error');
        return;
    }
    
    if (password !== confirmPassword) {
        showAlert('Passwords do not match', 'error');
        return;
    }
    
    if (password.length < 6) {
        showAlert('Password must be at least 6 characters long', 'error');
        return;
    }
    
    // Check if email already exists
    const users = JSON.parse(localStorage.getItem('users') || '[]');
    const userExists = users.some(user => user.email === email);
    
    if (userExists) {
        showAlert('Email already registered', 'error');
        return;
    }
    
    try {
        // Hash the password
        const passwordHash = await hashPassword(password);
        
        // Create new user object
        const newUser = {
            name: fullName,
            email,
            passwordHash,
            createdAt: new Date().toISOString()
        };
        
        // Save user to localStorage
        users.push(newUser);
        localStorage.setItem('users', JSON.stringify(users));
        
        // Show success message
        showAlert('Registration successful! Redirecting to login...', 'success');
        
        // Redirect to login after a short delay
        setTimeout(() => {
            window.location.href = 'index.html';
        }, 1500);
        
    } catch (error) {
        console.error('Registration error:', error);
        showAlert('An error occurred during registration', 'error');
    }
}

// Handle logout
function handleLogout() {
    sessionStorage.removeItem('currentUser');
    window.location.href = 'index.html';
}

// Load user data on dashboard
function loadUserData(user) {
    if (document.getElementById('userName')) {
        document.getElementById('userName').textContent = user.name;
    }
    if (document.getElementById('userEmail')) {
        document.getElementById('userEmail').textContent = user.email;
    }
}

// Show alert message
function showAlert(message, type) {
    if (!alertBox) return;
    
    alertBox.textContent = message;
    alertBox.className = 'alert';
    alertBox.classList.add(type, 'show');
    
    // Hide alert after 5 seconds
    setTimeout(() => {
        alertBox.classList.remove('show');
    }, 5000);
}

// Hash password using Web Crypto API
async function hashPassword(password) {
    // Encode the password as UTF-8
    const encoder = new TextEncoder();
    const data = encoder.encode(password);
    
    try {
        // Use the Web Crypto API to hash the password
        const hashBuffer = await crypto.subtle.digest('SHA-256', data);
        
        // Convert the hash to a hex string
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
        
        return hashHex;
    } catch (error) {
        console.error('Error hashing password:', error);
        // Fallback to a simple hash if Web Crypto API is not available
        return simpleHash(password);
    }
}

// Simple hash function as fallback
function simpleHash(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        const char = str.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash; // Convert to 32bit integer
    }
    return Math.abs(hash).toString(16);
}

// Verify password
async function verifyPassword(password, storedHash) {
    const hash = await hashPassword(password);
    return hash === storedHash;
}

// Add password strength indicator
const passwordInput = document.getElementById('regPassword');
if (passwordInput) {
    passwordInput.addEventListener('input', updatePasswordStrength);
}

function updatePasswordStrength() {
    const password = this.value;
    const strengthBar = document.querySelector('.strength-bar');
    
    if (!strengthBar) return;
    
    let strength = 0;
    let className = '';
    
    // Length check
    if (password.length >= 8) strength += 1;
    // Contains number
    if (/\d/.test(password)) strength += 1;
    // Contains letter
    if (/[a-zA-Z]/.test(password)) strength += 1;
    // Contains special char
    if (/[^A-Za-z0-9]/.test(password)) strength += 1;
    
    // Update strength bar
    const width = (strength / 4) * 100;
    strengthBar.style.width = `${width}%`;
    
    // Update class based on strength
    if (strength <= 1) {
        className = 'strength-weak';
    } else if (strength <= 3) {
        className = 'strength-medium';
    } else {
        className = 'strength-strong';
    }
    
    // Remove all classes and add the appropriate one
    strengthBar.className = 'strength-bar ' + className;
}
