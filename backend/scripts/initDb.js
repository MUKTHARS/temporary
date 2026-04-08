const bcrypt = require('bcryptjs');
const pool = require('../src/config/db');

async function initDatabase() {
    try {
        // Create tables
        await pool.query(`
            CREATE TABLE IF NOT EXISTS users (
                id SERIAL PRIMARY KEY,
                username VARCHAR(100) UNIQUE NOT NULL,
                email VARCHAR(255) UNIQUE NOT NULL,
                password_hash VARCHAR(255) NOT NULL,
                role VARCHAR(20) DEFAULT 'user' CHECK (role IN ('admin', 'user')),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
            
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
            
            CREATE TABLE IF NOT EXISTS categories (
                id SERIAL PRIMARY KEY,
                name VARCHAR(100) UNIQUE NOT NULL,
                description TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
            
            CREATE TABLE IF NOT EXISTS orders (
                id SERIAL PRIMARY KEY,
                user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
                total_amount DECIMAL(10, 2) NOT NULL,
                status VARCHAR(50) DEFAULT 'pending',
                shipping_address TEXT,
                payment_method VARCHAR(100),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
            
            CREATE TABLE IF NOT EXISTS order_items (
                id SERIAL PRIMARY KEY,
                order_id INTEGER REFERENCES orders(id) ON DELETE CASCADE,
                product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
                quantity INTEGER NOT NULL,
                price_at_time DECIMAL(10, 2) NOT NULL
            );
        `);

        // Check if admin exists
        const adminCheck = await pool.query('SELECT * FROM users WHERE email = $1', ['admin@tfm.com']);
        
        if (adminCheck.rows.length === 0) {
            // Create admin user (password: Admin@123)
            const hashedPassword = await bcrypt.hash('Admin@123', 10);
            await pool.query(
                'INSERT INTO users (username, email, password_hash, role) VALUES ($1, $2, $3, $4)',
                ['admin', 'admin@tfm.com', hashedPassword, 'admin']
            );
            console.log('Admin user created successfully');
        }

        // Insert categories if empty
        const categoriesCheck = await pool.query('SELECT * FROM categories');
        if (categoriesCheck.rows.length === 0) {
            await pool.query(`
                INSERT INTO categories (name, description) VALUES
                ('Action Figures', 'Articulated action figures and superheroes'),
                ('Educational Toys', 'Learning and development toys'),
                ('Soft Toys', 'Plush and stuffed animals'),
                ('Building Sets', 'Construction and building blocks'),
                ('Board Games', 'Family and strategy board games')
            `);
            console.log('Categories inserted successfully');
        }

        // Insert sample products if empty
        const productsCheck = await pool.query('SELECT * FROM products');
        if (productsCheck.rows.length === 0) {
            await pool.query(`
                INSERT INTO products (name, description, price, category, age_range, stock_quantity, image_url, featured) VALUES
                ('Super Hero Action Figure', '12" articulated superhero figure with accessories', 29.99, 'Action Figures', '3+', 50, 'https://images.unsplash.com/photo-1608889335941-32ac5f2041b9?w=500', true),
                ('Wooden Building Blocks', '100 piece natural wooden blocks set', 39.99, 'Building Sets', '2+', 30, 'https://images.unsplash.com/photo-1596461404969-9ae70f2830c1?w=500', true),
                ('Teddy Bear', 'Soft plush bear, 12 inches', 24.99, 'Soft Toys', '0+', 100, 'https://images.unsplash.com/photo-1563227812-0ea4c22e6cc8?w=500', true),
                ('Math Learning Kit', 'Interactive math learning set', 34.99, 'Educational Toys', '5+', 45, 'https://images.unsplash.com/photo-1594322436404-5a0526db4d13?w=500', false),
                ('Chess Set', 'Classic wooden chess board game', 49.99, 'Board Games', '8+', 25, 'https://images.unsplash.com/photo-1586165368502-1bad197a6461?w=500', true)
            `);
            console.log('Sample products inserted successfully');
        }

        console.log('Database initialization completed successfully');
        process.exit(0);
    } catch (error) {
        console.error('Error initializing database:', error);
        process.exit(1);
    }
}

initDatabase();