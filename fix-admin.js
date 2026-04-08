const { Pool } = require('pg');
const bcrypt = require('bcryptjs');

// Database configuration
const pool = new Pool({
    host: 'localhost',
    port: 5432,
    user: 'postgres',
    password: 'postgres', // Try this, or change to your password
    database: 'tfm_ecommerce',
});

async function fixAdmin() {
    console.log('🔧 Fixing admin password...\n');
    
    try {
        // Generate correct hash for 'Admin@123'
        const correctHash = await bcrypt.hash('Admin@123', 10);
        console.log('Generated hash:', correctHash);
        
        // Update or insert admin
        await pool.query(`
            INSERT INTO users (username, email, password_hash, role) 
            VALUES ($1, $2, $3, $4)
            ON CONFLICT (email) 
            DO UPDATE SET password_hash = $3, updated_at = CURRENT_TIMESTAMP
        `, ['admin', 'admin@tfm.com', correctHash, 'admin']);
        
        console.log('✅ Admin user updated!\n');
        
        // Verify by testing the password
        const result = await pool.query(
            'SELECT password_hash FROM users WHERE email = $1',
            ['admin@tfm.com']
        );
        
        if (result.rows.length > 0) {
            const isValid = await bcrypt.compare('Admin@123', result.rows[0].password_hash);
            console.log('Password test:', isValid ? '✅ SUCCESS! Login will work.' : '❌ FAILED!');
            
            if (isValid) {
                console.log('\n📝 Login credentials:');
                console.log('   Email: admin@tfm.com');
                console.log('   Password: Admin@123');
            }
        }
        
        await pool.end();
        
    } catch (error) {
        console.error('Error:', error.message);
        console.log('\n💡 Please check your database password in the connection settings');
    }
}

fixAdmin();