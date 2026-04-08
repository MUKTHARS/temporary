const bcrypt = require('bcryptjs');
const { Pool } = require('pg');
require('dotenv').config({ path: '../.env' });

// Database configuration
const pool = new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'your_password',
    database: process.env.DB_NAME || 'tfm_ecommerce',
});

async function setupDatabase() {
    try {
        console.log('🟡 Starting database setup...');
        
        // Create tables
        console.log('📋 Creating tables...');
        
        await pool.query(`
            -- Users table
            CREATE TABLE IF NOT EXISTS users (
                id SERIAL PRIMARY KEY,
                username VARCHAR(100) UNIQUE NOT NULL,
                email VARCHAR(255) UNIQUE NOT NULL,
                password_hash VARCHAR(255) NOT NULL,
                role VARCHAR(20) DEFAULT 'user' CHECK (role IN ('admin', 'user')),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);
        console.log('✅ Users table created');
        
        await pool.query(`
            -- Products table
            CREATE TABLE IF NOT EXISTS products (
                id SERIAL PRIMARY KEY,
                name VARCHAR(255) NOT NULL,
                description TEXT,
                price DECIMAL(10, 2) NOT NULL,
                category VARCHAR(100),
                age_range VARCHAR(50),
                stock_quantity INTEGER DEFAULT 0,
                image_url TEXT,
                featured BOOLEAN DEFAULT FALSE,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);
        console.log('✅ Products table created');
        
        await pool.query(`
            -- Categories table
            CREATE TABLE IF NOT EXISTS categories (
                id SERIAL PRIMARY KEY,
                name VARCHAR(100) UNIQUE NOT NULL,
                description TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);
        console.log('✅ Categories table created');
        
        await pool.query(`
            -- Orders table
            CREATE TABLE IF NOT EXISTS orders (
                id SERIAL PRIMARY KEY,
                user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
                total_amount DECIMAL(10, 2) NOT NULL,
                status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'shipped', 'delivered', 'cancelled')),
                shipping_address TEXT,
                payment_method VARCHAR(100),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);
        console.log('✅ Orders table created');
        
        await pool.query(`
            -- Order items table
            CREATE TABLE IF NOT EXISTS order_items (
                id SERIAL PRIMARY KEY,
                order_id INTEGER REFERENCES orders(id) ON DELETE CASCADE,
                product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
                quantity INTEGER NOT NULL,
                price_at_time DECIMAL(10, 2) NOT NULL
            );
        `);
        console.log('✅ Order items table created');
        
        // Create indexes
        console.log('📊 Creating indexes...');
        await pool.query(`
            CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
            CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders(user_id);
            CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);
            CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
        `);
        console.log('✅ Indexes created');
        
        // Insert admin user
        console.log('👤 Creating admin user...');
        const hashedPassword = await bcrypt.hash('Admin@123', 10);
        
        await pool.query(`
            INSERT INTO users (username, email, password_hash, role) 
            VALUES ($1, $2, $3, $4)
            ON CONFLICT (email) DO UPDATE SET 
                password_hash = $3,
                role = $4
        `, ['admin', 'admin@tfm.com', hashedPassword, 'admin']);
        console.log('✅ Admin user created (Email: admin@tfm.com, Password: Admin@123)');
        
        // Insert categories
        console.log('📦 Inserting categories...');
        await pool.query(`
            INSERT INTO categories (name, description) VALUES
            ('Action Figures', 'Articulated action figures and superheroes'),
            ('Educational Toys', 'Learning and development toys'),
            ('Soft Toys', 'Plush and stuffed animals'),
            ('Building Sets', 'Construction and building blocks'),
            ('Board Games', 'Family and strategy board games')
            ON CONFLICT (name) DO NOTHING;
        `);
        console.log('✅ Categories inserted');
        
        // Insert sample products
        console.log('🎁 Inserting sample products...');
        await pool.query(`
            INSERT INTO products (name, description, price, category, age_range, stock_quantity, image_url, featured) VALUES
            ('Super Hero Action Figure', '12" articulated superhero figure with accessories', 29.99, 'Action Figures', '3+', 50, 'https://images.unsplash.com/photo-1608889335941-32ac5f2041b9?w=500', true),
            ('Wooden Building Blocks', '100 piece natural wooden blocks set', 39.99, 'Building Sets', '2+', 30, 'https://images.unsplash.com/photo-1596461404969-9ae70f2830c1?w=500', true),
            ('Teddy Bear', 'Soft plush bear, 12 inches', 24.99, 'Soft Toys', '0+', 100, 'https://images.unsplash.com/photo-1563227812-0ea4c22e6cc8?w=500', true),
            ('Math Learning Kit', 'Interactive math learning set', 34.99, 'Educational Toys', '5+', 45, 'https://images.unsplash.com/photo-1594322436404-5a0526db4d13?w=500', false),
            ('Chess Set', 'Classic wooden chess board game', 49.99, 'Board Games', '8+', 25, 'https://images.unsplash.com/photo-1586165368502-1bad197a6461?w=500', true),
            ('Dinosaur Toy Set', 'Set of 12 realistic dinosaur figures', 19.99, 'Action Figures', '3+', 75, 'https://images.unsplash.com/photo-1596461404969-9ae70f2830c1?w=500', false),
            ('Art & Craft Kit', 'Complete art supplies for kids', 44.99, 'Educational Toys', '4+', 60, 'https://images.unsplash.com/photo-1594322436404-5a0526db4d13?w=500', true),
            ('Puzzle Game', '100 piece jigsaw puzzle', 14.99, 'Board Games', '6+', 120, 'https://images.unsplash.com/photo-1586165368502-1bad197a6461?w=500', false)
            ON CONFLICT (id) DO NOTHING;
        `);
        console.log('✅ Sample products inserted');
        
        console.log('\n🎉 Database setup completed successfully!');
        console.log('\n📝 Login Credentials:');
        console.log('   Email: admin@tfm.com');
        console.log('   Password: Admin@123');
        console.log('\n🚀 You can now start your backend server:');
        console.log('   cd C:\\src\\toys\\backend');
        console.log('   npm run dev');
        
        process.exit(0);
    } catch (error) {
        console.error('❌ Error setting up database:', error);
        process.exit(1);
    }
}

setupDatabase();