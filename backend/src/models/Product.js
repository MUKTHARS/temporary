const pool = require('../config/db');

class Product {
    static async create({ name, description, price, category, age_range, stock_quantity, image_url, featured }) {
        const result = await pool.query(
            'INSERT INTO products (name, description, price, category, age_range, stock_quantity, image_url, featured) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *',
            [name, description, price, category, age_range, stock_quantity, image_url, featured || false]
        );
        return result.rows[0];
    }

    static async findAll(filters = {}) {
        let query = 'SELECT * FROM products WHERE 1=1';
        const values = [];
        let paramCount = 1;

        if (filters.category) {
            query += ` AND category = $${paramCount++}`;
            values.push(filters.category);
        }
        if (filters.featured) {
            query += ` AND featured = $${paramCount++}`;
            values.push(filters.featured);
        }
        if (filters.search) {
            query += ` AND (name ILIKE $${paramCount++} OR description ILIKE $${paramCount++})`;
            values.push(`%${filters.search}%`, `%${filters.search}%`);
        }

        query += ' ORDER BY created_at DESC';
        
        const result = await pool.query(query, values);
        return result.rows;
    }

    static async findById(id) {
        const result = await pool.query('SELECT * FROM products WHERE id = $1', [id]);
        return result.rows[0];
    }

    static async update(id, updates) {
        const allowedFields = ['name', 'description', 'price', 'category', 'age_range', 'stock_quantity', 'image_url', 'featured'];
        const setClause = [];
        const values = [];
        let paramCount = 1;

        for (const field of allowedFields) {
            if (updates[field] !== undefined) {
                setClause.push(`${field} = $${paramCount++}`);
                values.push(updates[field]);
            }
        }

        if (setClause.length === 0) return null;

        values.push(id);
        const query = `UPDATE products SET ${setClause.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = $${paramCount} RETURNING *`;
        
        const result = await pool.query(query, values);
        return result.rows[0];
    }

    static async delete(id) {
        const result = await pool.query('DELETE FROM products WHERE id = $1 RETURNING id', [id]);
        return result.rows[0];
    }
}

module.exports = Product;