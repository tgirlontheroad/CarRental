from flask import Flask, send_from_directory, jsonify, request
from flask_login import LoginManager, login_user, logout_user, login_required, current_user
from models import db, User, Vehicle, Booking, MaintenanceLog, Payment
from datetime import datetime
import os

app = Flask(__name__)

# ============ CONFIGURATION ============
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///yenz_car_rentals.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['SECRET_KEY'] = 'yenz-car-rental-secret-key-2024'

# Initialize Database & Login Manager
db.init_app(app)
login_manager = LoginManager()
login_manager.init_app(app)
login_manager.login_view = 'login'

@login_manager.user_loader
def load_user(user_id):
    return User.query.get(int(user_id))

# ============ CREATE TABLES & SEED DATA ============
def init_database():
    with app.app_context():
        db.create_all()
        
        # Check if demo data already exists
        if User.query.filter_by(email='admin@yenz.com').first():
            print("✅ Database already initialized with demo data")
            return
        
        print("🔄 Initializing database with demo data...")
        
        # Create admin user
        admin = User(
            email='admin@yenz.com',
            name='Admin User',
            phone='09501234567',
            address='Admin Office, Makati City',
            role='admin'
        )
        admin.set_password('admin123')
        
        # Create staff user
        staff = User(
            email='staff@yenz.com',
            name='Staff User',
            phone='09509876543',
            address='Staff Office, Quezon City',
            role='staff'
        )
        staff.set_password('staff123')
        
        # Create demo customer
        customer = User(
            email='customer@example.com',
            name='John Doe',
            phone='09501111111',
            address='123 Main St, Manila',
            role='customer'
        )
        customer.set_password('customer123')
        
        db.session.add(admin)
        db.session.add(staff)
        db.session.add(customer)
        db.session.commit()
        
        # Create vehicles
        vehicles_data = [
            ('Toyota Innova', 2023, 'ABC-1234', 'MPV', 2400, 'available'),
            ('Mitsubishi Mirage G4', 2022, 'DEF-5678', 'Sedan', 1500, 'available'),
            ('Mitsubishi Xpander', 2023, 'GHI-9012', 'MPV', 2500, 'available'),
            ('Toyota Vios', 2022, 'JKL-3456', 'Sedan', 1500, 'maintenance'),
            ('Toyota Fortuner', 2023, 'MNO-7890', 'SUV', 3500, 'available'),
            ('Nissan Urvan', 2021, 'PQR-2345', 'Van', 5000, 'available'),
        ]
        
        for model, year, plate, vtype, rate, status in vehicles_data:
            vehicle = Vehicle(
                model=model,
                year=year,
                license_plate=plate,
                vehicle_type=vtype,
                daily_rate=rate,
                status=status,
                mileage=0
            )
            db.session.add(vehicle)
        
        db.session.commit()
        
        # Create sample maintenance logs
        vios = Vehicle.query.filter_by(license_plate='JKL-3456').first()
        if vios:
            maintenance = MaintenanceLog(
                vehicle_id=vios.id,
                service_type='Oil Change & Filter',
                description='Scheduled oil change and filter replacement',
                service_date=datetime(2026, 2, 3),
                next_service_date=datetime(2026, 5, 3),
                cost=1500,
                status='in_progress'
            )
            db.session.add(maintenance)
        
        db.session.commit()
        print("✅ Database initialized successfully!")

# ============ API ROUTES - AUTHENTICATION ============

@app.route('/api/auth/login', methods=['POST'])
def api_login():
    data = request.get_json()
    email = data.get('email')
    password = data.get('password')
    
    if not email or not password:
        return jsonify({'error': 'Email and password required'}), 400
    
    user = User.query.filter_by(email=email).first()
    
    if not user or not user.check_password(password):
        return jsonify({'error': 'Invalid email or password'}), 401
    
    login_user(user)
    return jsonify({
        'message': 'Login successful',
        'user': user.to_dict()
    }), 200

@app.route('/api/auth/register', methods=['POST'])
def api_register():
    data = request.get_json()
    email = data.get('email')
    name = data.get('name')
    phone = data.get('phone', '')
    password = data.get('password')
    
    if not email or not name or not password:
        return jsonify({'error': 'Email, name, and password required'}), 400
    
    if User.query.filter_by(email=email).first():
        return jsonify({'error': 'Email already registered'}), 400
    
    user = User(
        email=email,
        name=name,
        phone=phone,
        role='customer'
    )
    user.set_password(password)
    
    db.session.add(user)
    db.session.commit()
    
    return jsonify({
        'message': 'Account created successfully',
        'user': user.to_dict()
    }), 201

@app.route('/api/auth/logout', methods=['POST'])
@login_required
def api_logout():
    logout_user()
    return jsonify({'message': 'Logged out successfully'}), 200

@app.route('/api/auth/current-user', methods=['GET'])
def api_current_user():
    if current_user.is_authenticated:
        return jsonify(current_user.to_dict()), 200
    return jsonify({'error': 'Not authenticated'}), 401

# ============ API ROUTES - VEHICLES ============

@app.route('/api/vehicles', methods=['GET'])
def api_get_vehicles():
    vehicles = Vehicle.query.all()
    return jsonify([vehicle.to_dict() for vehicle in vehicles]), 200

@app.route('/api/vehicles/<int:vehicle_id>', methods=['GET'])
def api_get_vehicle(vehicle_id):
    vehicle = Vehicle.query.get_or_404(vehicle_id)
    return jsonify(vehicle.to_dict()), 200

@app.route('/api/vehicles', methods=['POST'])
@login_required
def api_create_vehicle():
    if current_user.role not in ['admin', 'staff']:
        return jsonify({'error': 'Unauthorized'}), 403
    
    data = request.get_json()
    
    vehicle = Vehicle(
        model=data.get('model'),
        year=data.get('year'),
        license_plate=data.get('license_plate'),
        vehicle_type=data.get('vehicle_type'),
        daily_rate=data.get('daily_rate'),
        status='available'
    )
    
    db.session.add(vehicle)
    db.session.commit()
    
    return jsonify({
        'message': 'Vehicle created',
        'vehicle': vehicle.to_dict()
    }), 201

@app.route('/api/vehicles/<int:vehicle_id>', methods=['PUT'])
@login_required
def api_update_vehicle(vehicle_id):
    if current_user.role not in ['admin', 'staff']:
        return jsonify({'error': 'Unauthorized'}), 403
    
    vehicle = Vehicle.query.get_or_404(vehicle_id)
    data = request.get_json()
    
    vehicle.status = data.get('status', vehicle.status)
    vehicle.mileage = data.get('mileage', vehicle.mileage)
    
    db.session.commit()
    
    return jsonify({
        'message': 'Vehicle updated',
        'vehicle': vehicle.to_dict()
    }), 200

# ============ API ROUTES - BOOKINGS ============

@app.route('/api/bookings', methods=['GET'])
@login_required
def api_get_bookings():
    if current_user.role == 'customer':
        bookings = Booking.query.filter_by(customer_id=current_user.id).all()
    else:
        bookings = Booking.query.all()
    
    return jsonify([booking.to_dict() for booking in bookings]), 200

@app.route('/api/bookings', methods=['POST'])
@login_required
def api_create_booking():
    data = request.get_json()
    
    pickup_date = datetime.fromisoformat(data.get('pickup_date'))
    return_date = datetime.fromisoformat(data.get('return_date'))
    total_days = data.get('total_days', 1)
    total_cost = data.get('total_cost', 0)
    
    booking = Booking(
        customer_id=current_user.id,
        vehicle_id=data.get('vehicle_id'),
        pickup_date=pickup_date,
        return_date=return_date,
        total_days=total_days,
        total_cost=total_cost,
        status='pending',
        notes=data.get('notes', '')
    )
    
    db.session.add(booking)
    db.session.commit()
    
    return jsonify({
        'message': 'Booking created',
        'booking': booking.to_dict()
    }), 201

@app.route('/api/bookings/<int:booking_id>', methods=['GET'])
@login_required
def api_get_booking(booking_id):
    booking = Booking.query.get_or_404(booking_id)
    
    if current_user.role == 'customer' and booking.customer_id != current_user.id:
        return jsonify({'error': 'Unauthorized'}), 403
    
    return jsonify(booking.to_dict()), 200

@app.route('/api/bookings/<int:booking_id>', methods=['PUT'])
@login_required
def api_update_booking(booking_id):
    booking = Booking.query.get_or_404(booking_id)
    
    if current_user.role == 'customer' and booking.customer_id != current_user.id:
        return jsonify({'error': 'Unauthorized'}), 403
    
    data = request.get_json()
    booking.status = data.get('status', booking.status)
    
    db.session.commit()
    
    return jsonify({
        'message': 'Booking updated',
        'booking': booking.to_dict()
    }), 200

@app.route('/api/bookings/<int:booking_id>', methods=['DELETE'])
@login_required
def api_delete_booking(booking_id):
    booking = Booking.query.get_or_404(booking_id)
    
    if current_user.role == 'customer' and booking.customer_id != current_user.id:
        return jsonify({'error': 'Unauthorized'}), 403
    
    db.session.delete(booking)
    db.session.commit()
    
    return jsonify({'message': 'Booking deleted'}), 200

# ============ API ROUTES - MAINTENANCE ============

@app.route('/api/maintenance', methods=['GET'])
@login_required
def api_get_maintenance():
    if current_user.role not in ['admin', 'staff']:
        return jsonify({'error': 'Unauthorized'}), 403
    
    logs = MaintenanceLog.query.all()
    return jsonify([log.to_dict() for log in logs]), 200

@app.route('/api/maintenance/<int:log_id>', methods=['GET'])
@login_required
def api_get_maintenance_log(log_id):
    if current_user.role not in ['admin', 'staff']:
        return jsonify({'error': 'Unauthorized'}), 403
    
    log = MaintenanceLog.query.get_or_404(log_id)
    return jsonify(log.to_dict()), 200

@app.route('/api/maintenance', methods=['POST'])
@login_required
def api_create_maintenance():
    if current_user.role not in ['admin', 'staff']:
        return jsonify({'error': 'Unauthorized'}), 403
    
    data = request.get_json()
    
    log = MaintenanceLog(
        vehicle_id=data.get('vehicle_id'),
        service_type=data.get('service_type'),
        description=data.get('description', ''),
        service_date=datetime.fromisoformat(data.get('service_date')),
        next_service_date=datetime.fromisoformat(data['next_service_date']) if data.get('next_service_date') else None,
        cost=data.get('cost', 0),
        status='scheduled'
    )
    
    db.session.add(log)
    db.session.commit()
    
    return jsonify({
        'message': 'Maintenance log created',
        'log': log.to_dict()
    }), 201

@app.route('/api/maintenance/<int:log_id>', methods=['PUT'])
@login_required
def api_update_maintenance(log_id):
    if current_user.role not in ['admin', 'staff']:
        return jsonify({'error': 'Unauthorized'}), 403
    
    log = MaintenanceLog.query.get_or_404(log_id)
    data = request.get_json()
    
    log.status = data.get('status', log.status)
    log.cost = data.get('cost', log.cost)
    
    db.session.commit()
    
    return jsonify({
        'message': 'Maintenance log updated',
        'log': log.to_dict()
    }), 200

# ============ API ROUTES - PAYMENTS ============

@app.route('/api/payments', methods=['GET'])
@login_required
def api_get_payments():
    if current_user.role == 'customer':
        payments = Payment.query.filter_by(customer_id=current_user.id).all()
    else:
        payments = Payment.query.all()
    
    return jsonify([payment.to_dict() for payment in payments]), 200

@app.route('/api/payments', methods=['POST'])
@login_required
def api_create_payment():
    data = request.get_json()
    
    payment = Payment(
        booking_id=data.get('booking_id'),
        customer_id=current_user.id,
        amount=data.get('amount'),
        payment_method=data.get('payment_method', 'cash'),
        status='completed'
    )
    
    db.session.add(payment)
    db.session.commit()
    
    return jsonify({
        'message': 'Payment recorded',
        'payment': payment.to_dict()
    }), 201

# ============ STATISTICS API ============

@app.route('/api/stats/dashboard', methods=['GET'])
@login_required
def api_dashboard_stats():
    if current_user.role not in ['admin', 'staff']:
        return jsonify({'error': 'Unauthorized'}), 403
    
    total_vehicles = Vehicle.query.count()
    available_vehicles = Vehicle.query.filter_by(status='available').count()
    in_use_vehicles = Vehicle.query.filter_by(status='in_use').count()
    maintenance_vehicles = Vehicle.query.filter_by(status='maintenance').count()
    
    total_bookings = Booking.query.count()
    active_bookings = Booking.query.filter_by(status='active').count()
    pending_bookings = Booking.query.filter_by(status='pending').count()
    
    total_customers = User.query.filter_by(role='customer').count()
    
    total_revenue = db.session.query(db.func.sum(Payment.amount)).filter_by(status='completed').scalar() or 0
    
    return jsonify({
        'total_vehicles': total_vehicles,
        'available_vehicles': available_vehicles,
        'in_use_vehicles': in_use_vehicles,
        'maintenance_vehicles': maintenance_vehicles,
        'total_bookings': total_bookings,
        'active_bookings': active_bookings,
        'pending_bookings': pending_bookings,
        'total_customers': total_customers,
        'total_revenue': float(total_revenue)
    }), 200

# ============ STATIC FILE ROUTES ============

@app.route('/')
def index():
    return send_from_directory('.', 'index.html')

@app.route('/<path:filename>')
def serve_html(filename):
    if filename.endswith('.html'):
        return send_from_directory('.', filename)
    return send_from_directory('.', filename)

@app.route('/css/<path:filename>')
def serve_css(filename):
    return send_from_directory('./css', filename)

@app.route('/js/<path:filename>')
def serve_js(filename):
    return send_from_directory('./js', filename)

@app.route('/assets/<path:filename>')
def serve_assets(filename):
    return send_from_directory('./assets', filename)

# Staff page route (serves staff-only dashboard)
@app.route('/staff')
def staff_page():
    # Serve the staff dashboard HTML from the templates folder
    return send_from_directory('templates', 'staff.html')

# ============ ERROR HANDLERS ============

@app.errorhandler(404)
def not_found(error):
    return jsonify({'error': 'Resource not found'}), 404

@app.errorhandler(500)
def server_error(error):
    return jsonify({'error': 'Internal server error'}), 500

# ============ STARTUP ============

if __name__ == '__main__':
    init_database()
    
    print("\n" + "="*70)
    print("🚗 YENZ CAR RENTALS & MAINTENANCE SYSTEM")
    print("="*70)
    print("📍 Server: http://localhost:5000")
    print("🗄️  Database: SQLite (yenz_car_rentals.db)")
    print("👥 Demo Accounts:")
    print("   Admin: admin@yenz.com / admin123")
    print("   Staff: staff@yenz.com / staff123")
    print("   Customer: customer@example.com / customer123")
    print("="*70 + "\n")
    
    app.run(debug=True, host='localhost', port=5000)