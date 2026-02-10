// ========== API BASE URL ==========
const API_BASE = '/api';

// ========== VEHICLE DATA ==========
const VEHICLES = [
    { id: 1, name: 'Toyota Innova', type: 'MPV', price: 2400, year: 2023, seats: 7, transmission: 'Automatic', fuel: 'Diesel' },
    { id: 2, name: 'Mitsubishi Mirage G4', type: 'Sedan', price: 1500, year: 2022, seats: 5, transmission: 'Automatic', fuel: 'Petrol' },
    { id: 3, name: 'Mitsubishi Xpander', type: 'MPV', price: 2500, year: 2023, seats: 7, transmission: 'Automatic', fuel: 'Petrol' },
    { id: 4, name: 'Toyota Vios', type: 'Sedan', price: 1500, year: 2022, seats: 5, transmission: 'Automatic', fuel: 'Petrol' },
    { id: 5, name: 'Toyota Fortuner', type: 'SUV', price: 3500, year: 2023, seats: 7, transmission: 'Automatic', fuel: 'Diesel' },
    { id: 6, name: 'Nissan Urvan', type: 'Van', price: 5000, year: 2021, seats: 12, transmission: 'Manual', fuel: 'Diesel' }
];

// ========== DEMO ACCOUNTS ==========
const DEMO_ACCOUNTS = {
    'admin@yenz.com': { email: 'admin@yenz.com', password: 'admin123', name: 'Admin User', role: 'admin' },
    'staff@yenz.com': { email: 'staff@yenz.com', password: 'staff123', name: 'Staff User', role: 'staff' }
};

// ========== CORE STATE MANAGEMENT ==========
let bookings = [];

function loadCurrentUser() {
    const stored = localStorage.getItem('currentUser');
    return stored ? JSON.parse(stored) : null;
}

function getCurrentUser() {
    return loadCurrentUser();
}

function isAuthenticated() {
    return loadCurrentUser() !== null;
}

function getUserRole() {
    return currentUser ? currentUser.role : null;
}

function getVehicleById(vehicleId) {
    return VEHICLES.find(v => v.id === vehicleId);
}

function getSelectedCar() {
    const car = sessionStorage.getItem('selectedCar');
    return car ? JSON.parse(car) : null;
}

function setSelectedCar(carData) {
    sessionStorage.setItem('selectedCar', JSON.stringify(carData));
}

// ========== AUTHENTICATION ==========
function handleLogin(form) {
    const email = document.getElementById('email')?.value.trim();
    const password = document.getElementById('password')?.value;

    if (!email || !password) {
        alert('Please enter both email and password.');
        return false;
    }

    // Check demo accounts
    if (DEMO_ACCOUNTS[email]) {
        const account = DEMO_ACCOUNTS[email];
        if (account.password !== password) {
            alert('Invalid email or password.');
            return false;
        }
        localStorage.setItem('currentUser', JSON.stringify({
            email: account.email,
            name: account.name,
            role: account.role
        }));
        alert(`Welcome ${account.name}! Logging in as ${account.role}...`);
        setTimeout(() => {
            window.location.href = account.role === 'customer' ? 'customer.html' : 'admin.html';
        }, 500);
        return false;
    }

    // Allow any customer login
    localStorage.setItem('currentUser', JSON.stringify({
        email: email,
        name: email.split('@')[0],
        role: 'customer'
    }));
    alert('Welcome! Logging in as customer...');
    setTimeout(() => {
        window.location.href = 'customer.html';
    }, 500);
    return false;
}

function handleSignup(form) {
    const firstName = document.getElementById('firstName')?.value.trim();
    const lastName = document.getElementById('lastName')?.value.trim();
    const email = document.getElementById('signupEmail')?.value.trim();
    const phone = document.getElementById('signupPhone')?.value.trim();
    const password = document.getElementById('signupPassword')?.value;
    const confirmPassword = document.getElementById('confirmPassword')?.value;

    if (!firstName || !lastName || !email || !phone || !password) {
        alert('Please fill in all required fields.');
        return false;
    }

    if (password !== confirmPassword) {
        alert('Passwords do not match.');
        return false;
    }

    if (password.length < 6) {
        alert('Password must be at least 6 characters.');
        return false;
    }

    // Store customer in localStorage
    localStorage.setItem('currentUser', JSON.stringify({
        email: email,
        name: firstName + ' ' + lastName,
        phone: phone,
        role: 'customer'
    }));

    alert('Account created successfully! Logging in...');
    setTimeout(() => {
        window.location.href = 'customer.html';
    }, 500);
    return false;
}

function handleLogout() {
    if (confirm('Are you sure you want to logout?')) {
        localStorage.removeItem('currentUser');
        sessionStorage.removeItem('selectedCar');
        alert('Logged out successfully.');
        window.location.href = 'index.html';
    }
}

// ========== BOOKING MANAGEMENT ==========
function loadAllBookings() {
    const stored = localStorage.getItem('bookings');
    bookings = stored ? JSON.parse(stored) : [];
    return bookings;
}

function handleBookingSubmit(form) {
    if (!isAuthenticated()) {
        alert('Please login to complete a booking.');
        window.location.href = 'login.html';
        return false;
    }

    const fullName = document.getElementById('fullName')?.value.trim();
    const email = document.getElementById('email')?.value.trim();
    const phone = document.getElementById('phone')?.value.trim();
    const vehicleId = document.getElementById('vehicle')?.value;
    const pickupDate = document.getElementById('pickup')?.value;
    const returnDate = document.getElementById('return')?.value;
    const notes = document.getElementById('additionalNotes')?.value.trim();

    if (!fullName || !email || !phone || !vehicleId || !pickupDate || !returnDate) {
        alert('Please fill in all required fields.');
        return false;
    }

    const vehicle = getVehicleById(parseInt(vehicleId));
    if (!vehicle) {
        alert('Invalid vehicle selected.');
        return false;
    }

    const pickup = new Date(pickupDate);
    const returnD = new Date(returnDate);
    if (returnD <= pickup) {
        alert('Return date must be after pickup date.');
        return false;
    }

    const totalDays = Math.ceil((returnD - pickup) / (1000 * 60 * 60 * 24)) + 1;
    const totalCost = totalDays * vehicle.price;

    const booking = {
        id: 'booking_' + Date.now(),
        customerEmail: email,
        vehicle: vehicle.name,
        pickupDate: pickupDate,
        returnDate: returnDate,
        totalDays: totalDays,
        totalCost: totalCost,
        status: 'confirmed',
        notes: notes
    };

    loadAllBookings();
    bookings.push(booking);
    localStorage.setItem('bookings', JSON.stringify(bookings));

    alert(`Booking confirmed!\n\nBooking ID: #${booking.id}\nVehicle: ${booking.vehicle}\nTotal Cost: ₱${totalCost.toLocaleString()}\n\nThank you for choosing Yenz Car Rentals.`);
    
    form.reset();
    
    setTimeout(() => {
        window.location.href = 'customer.html';
    }, 1500);

    return false;
}

function updateBookingStatus(bookingId, newStatus) {
    loadAllBookings();
    const booking = bookings.find(b => b.id === bookingId);
    if (booking) {
        booking.status = newStatus;
        localStorage.setItem('bookings', JSON.stringify(bookings));
        return true;
    }
    return false;
}

function deleteBooking(bookingId) {
    if (!confirm('Are you sure you want to delete this booking?')) {
        return false;
    }

    loadAllBookings();
    bookings = bookings.filter(b => b.id !== bookingId);
    localStorage.setItem('bookings', JSON.stringify(bookings));
    alert('Booking deleted successfully.');
    return true;
}

function getBookingById(bookingId) {
    return bookings.find(b => b.id === bookingId);
}

function getUserBookings(userEmail) {
    return bookings.filter(b => b.customer_email === userEmail);
}

function getAllPendingBookings() {
    return bookings.filter(b => b.status === 'pending');
}

// ========== BROWSE PAGE ==========
function handleBookNow(button) {
    if (!isAuthenticated()) {
        alert('Please login to complete a booking.');
        window.location.href = 'login.html';
        return;
    }

    const carCard = button.closest('.car-card');
    const carName = carCard.querySelector('h3')?.textContent.trim();
    const carPrice = carCard.querySelector('.price')?.textContent.trim();
    const carSpecs = carCard.querySelector('.specs')?.textContent.trim();

    const carData = {
        name: carName,
        price: carPrice,
        specs: carSpecs
    };

    setSelectedCar(carData);
    window.location.href = 'booking.html';
}

function displayVehicles() {
    const vehicleGrid = document.querySelector('.vehicle-grid');
    if (!vehicleGrid) return;

    vehicleGrid.innerHTML = VEHICLES.map(car => `
        <div class="car-card">
            <div class="car-img">
                <img src="assets/placeholder.jpg" alt="${car.name}" style="width: 100%; height: 200px; object-fit: cover; border-radius: 8px 8px 0 0;">
            </div>
            <div class="car-info">
                <h3>${car.name}</h3>
                <p class="tag">${car.type}</p>
                <p class="specs">${car.year} • ${car.seats} seats • ${car.transmission} • ${car.fuel}</p>
                <p class="price">₱${car.price.toLocaleString()}<span>/day</span></p>
                <button class="book-btn" onclick="handleBookNow(this)">Book Now</button>
            </div>
        </div>
    `).join('');
}

function updateBookingCount() {
    const counterDisplay = document.querySelector('.booking-count');
    if (counterDisplay && isAuthenticated()) {
        const user = getCurrentUser();
        const userBookings = getUserBookings(user.email);
        counterDisplay.textContent = `My Bookings (${userBookings.length})`;
    }
}

function handleFilter() {
    const carType = document.querySelector('.filter-group select')?.value;
    
    if (!carType || carType === 'All Types') {
        alert('Please select a car type to filter.');
        return;
    }

    const vehicles = document.querySelectorAll('.car-card');
    let visibleCount = 0;

    vehicles.forEach(vehicle => {
        const typeTag = vehicle.querySelector('.tag')?.textContent.trim();
        if (carType === 'All Types' || typeTag === carType) {
            vehicle.style.display = 'block';
            visibleCount++;
        } else {
            vehicle.style.display = 'none';
        }
    });

    if (visibleCount === 0) {
        alert('No vehicles match your filters.');
    }
}

// ========== BOOKING HISTORY ==========
function displayBookingHistory() {
    const bookingsList = document.querySelector('#bookings-list-container') || 
                         document.querySelector('#bookingList') ||
                         document.querySelector('.history-list');

    if (!bookingsList) return;

    const user = getCurrentUser();
    if (!user) {
        bookingsList.innerHTML = '<p style="padding: 20px; text-align: center; color: #999;">Please login to view bookings.</p>';
        return;
    }

    const userBookings = getUserBookings(user.email);

    if (userBookings.length === 0) {
        bookingsList.innerHTML = `
            <div style="padding: 40px; text-align: center;">
                <p style="color: #999; margin-bottom: 20px;">No bookings yet.</p>
                <a href="browse.html" style="color: #007bff; text-decoration: underline; font-weight: bold;">Start booking now!</a>
            </div>
        `;
        return;
    }

    bookingsList.innerHTML = userBookings.map(booking => `
        <div class="booking-item" style="padding: 15px; margin-bottom: 10px; border-radius: 6px; background: #f8f8f8; border-left: 4px solid #000; display: flex; justify-content: space-between; align-items: center;">
            <div class="booking-info">
                <h4 style="margin: 0 0 8px 0; color: #000; font-weight: 600;">${booking.vehicle}</h4>
                <p style="margin: 3px 0; font-size: 0.9rem; color: #333;"><i class="fas fa-calendar"></i> ${booking.pickup_date} → ${booking.return_date}</p>
                <p style="margin: 3px 0; font-size: 0.9rem; color: #333;"><i class="fas fa-phone"></i> ${booking.phone}</p>
                <p style="margin: 3px 0; font-size: 0.85rem; color: #999;">ID: ${booking.id}</p>
                <p style="margin: 5px 0 0 0; font-size: 0.9rem; color: #000; font-weight: 600;">₱${booking.total_cost.toLocaleString()}</p>
            </div>
            <div class="booking-status">
                <span style="padding: 8px 12px; border-radius: 6px; font-weight: 600; font-size: 0.85rem; white-space: nowrap; background: ${getStatusColor(booking.status).bg}; color: ${getStatusColor(booking.status).text};">
                    ${booking.status.charAt(0).toUpperCase() + booking.status.slice(1)}
                </span>
            </div>
        </div>
    `).join('');
}

function getStatusColor(status) {
    const colors = {
        'pending': { bg: '#fff3cd', text: '#856404' },
        'confirmed': { bg: '#d4edda', text: '#155724' },
        'active': { bg: '#d4edda', text: '#155724' },
        'completed': { bg: '#d1ecf1', text: '#0c5460' },
        'rejected': { bg: '#f8d7da', text: '#721c24' },
        'cancelled': { bg: '#f8d7da', text: '#721c24' }
    };
    return colors[status] || colors['pending'];
}

// ========== ADMIN DASHBOARD ==========
function loadAdminDashboard() {
    const totalBookings = bookings.length;
    const activeBookings = bookings.filter(b => b.status === 'confirmed' || b.status === 'active').length;
    const totalRevenue = bookings.filter(b => b.status === 'completed').reduce((sum, b) => sum + b.total_cost, 0);

    const statCards = document.querySelectorAll('.stat-card');
    if (statCards.length > 0) {
        statCards[0].querySelector('h2').textContent = totalBookings;
        if (statCards[1]) statCards[1].querySelector('h2').textContent = activeBookings;
        if (statCards[2]) statCards[2].querySelector('h2').textContent = '₱' + totalRevenue.toLocaleString();
    }

    const tableBody = document.querySelector('.admin-table tbody');
    if (tableBody) {
        tableBody.innerHTML = bookings.slice(-5).reverse().map(booking => `
            <tr>
                <td>${booking.id}</td>
                <td>${booking.customer_name}</td>
                <td><span class="status-badge ${getStatusBadgeClass(booking.status)}">${booking.status.toUpperCase()}</span></td>
                <td>₱${booking.total_cost.toLocaleString()}</td>
            </tr>
        `).join('');
    }
}

function getStatusBadgeClass(status) {
    const classes = {
        'pending': 'status-pending',
        'confirmed': 'status-active',
        'active': 'status-active',
        'completed': 'status-active',
        'rejected': 'status-inactive',
        'cancelled': 'status-inactive'
    };
    return classes[status] || 'status-pending';
}

function displayPendingBookings() {
    const container = document.querySelector('[data-pending-bookings]');
    if (!container) return;

    const pending = getAllPendingBookings();

    if (pending.length === 0) {
        container.innerHTML = '<p style="text-align: center; color: #999; padding: 20px;">No pending bookings</p>';
        return;
    }

    container.innerHTML = pending.map(booking => `
        <div class="booking-card" style="border: 1px solid #ddd; padding: 15px; margin-bottom: 10px; border-radius: 6px;">
            <div style="display: grid; grid-template-columns: 1fr auto; gap: 15px;">
                <div>
                    <h4>${booking.id} - ${booking.vehicle}</h4>
                    <p><strong>Customer:</strong> ${booking.customer_name} (${booking.customer_email})</p>
                    <p><strong>Dates:</strong> ${booking.pickup_date} → ${booking.return_date}</p>
                    <p><strong>Cost:</strong> ₱${booking.total_cost.toLocaleString()} | <strong>Days:</strong> ${booking.total_days}</p>
                </div>
                <div style="display: flex; flex-direction: column; gap: 8px;">
                    <button onclick="acceptBooking(${booking.id})" style="padding: 8px 12px; background: #28a745; color: white; border: none; border-radius: 4px; cursor: pointer;">Accept</button>
                    <button onclick="rejectBooking(${booking.id})" style="padding: 8px 12px; background: #dc3545; color: white; border: none; border-radius: 4px; cursor: pointer;">Reject</button>
                </div>
            </div>
        </div>
    `).join('');
}

function acceptBooking(bookingId) {
    if (updateBookingStatus(bookingId, 'confirmed')) {
        alert('Booking confirmed!');
        displayPendingBookings();
        loadAdminDashboard();
    }
}

function rejectBooking(bookingId) {
    if (updateBookingStatus(bookingId, 'rejected')) {
        alert('Booking rejected.');
        displayPendingBookings();
        loadAdminDashboard();
    }
}

// ========== NAVBAR AUTHENTICATION STATE ==========
function updateNavbarAuthState() {
    const authContainer = document.querySelector('.navbar-auth');
    if (!authContainer) return;

    const user = getCurrentUser();

    if (user) {
        const roleColor = user.role === 'admin' || user.role === 'staff' ? '#d946ef' : '#3b82f6';
        authContainer.innerHTML = `
            <span style="color: #333; font-size: 0.9rem; margin-right: 15px;">
                Welcome, <strong>${user.name}</strong>
                <span style="background: ${roleColor}; color: white; padding: 2px 8px; border-radius: 4px; font-size: 0.75rem; margin-left: 8px;">${user.role.toUpperCase()}</span>
            </span>
            <a href="${user.role === 'admin' || user.role === 'staff' ? 'admin.html' : 'customer.html'}" style="padding: 8px 16px; background: #e7f1ff; color: black; border-radius: 5px; text-decoration: none; font-weight: 500; margin-right: 10px;">Dashboard</a>
            <button onclick="handleLogout()" style="padding: 8px 16px; background: black; color: white; border: none; border-radius: 5px; cursor: pointer; font-weight: 500;">Logout</button>
        `;
    } else {
        authContainer.innerHTML = `
            <a href="login.html" style="padding: 8px 16px; background: black; color: white; border-radius: 5px; text-decoration: none; font-weight: 500; margin-right: 10px;">Login</a>
            <a href="signup.html" style="padding: 8px 16px; background: #e7f1ff; color: black; border-radius: 5px; text-decoration: none; font-weight: 500;">Sign Up</a>
        `;
    }
}

// ========== DOM INITIALIZATION ==========
document.addEventListener('DOMContentLoaded', async () => {
    // Load user session
    await loadCurrentUser();
    updateNavbarAuthState();

    // Load bookings
    await loadAllBookings();
    displayVehicles();
    updateBookingCount();
    displayBookingHistory();
    loadAdminDashboard();

    // Booking page initialization
    const bookingForm = document.getElementById('bookingForm');
    if (bookingForm) {
        if (!isAuthenticated()) {
            alert('Please login to complete a booking.');
            window.location.href = 'login.html';
            return;
        }

        bookingForm.addEventListener('submit', (e) => {
            e.preventDefault();
            handleBookingSubmit(bookingForm);
        });

        const user = getCurrentUser();
        if (user) {
            const emailInput = document.getElementById('email');
            if (emailInput) emailInput.value = user.email;

            const nameInput = document.getElementById('fullName');
            if (nameInput) nameInput.value = user.name;

            const phoneInput = document.getElementById('phone');
            if (phoneInput && user.phone) phoneInput.value = user.phone;
        }

        const selectedCar = getSelectedCar();
        if (selectedCar) {
            const vehicleSelect = document.getElementById('vehicle');
            if (vehicleSelect) {
                const vehicle = VEHICLES.find(v => v.name === selectedCar.name);
                if (vehicle) vehicleSelect.value = vehicle.id;
            }
        }
    }

    // Browse page filters
    const filterBtn = document.querySelector('.filter-btn');
    if (filterBtn) {
        filterBtn.addEventListener('click', handleFilter);
    }

    // Book now buttons
    const bookButtons = document.querySelectorAll('.book-btn');
    bookButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            handleBookNow(btn);
        });
    });

    console.log('✅ Application initialized with database backend');
});