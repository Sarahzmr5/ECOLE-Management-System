const mysql = require('mysql2');
require('dotenv').config();

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'bdecole',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

const promisePool = pool.promise();

async function initDB() {
    try {
        // Create DB if not exists
        const connection = await mysql.createConnection({
            host: process.env.DB_HOST || 'localhost',
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASSWORD || ''
        }).promise();
        
        await connection.query(`CREATE DATABASE IF NOT EXISTS \`${process.env.DB_NAME || 'bdecole'}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
        await connection.end();

        // Create tables
        await promisePool.query(`
            CREATE TABLE IF NOT EXISTS students (
                id INT AUTO_INCREMENT PRIMARY KEY,
                last_name VARCHAR(100) NOT NULL,
                first_name VARCHAR(100) NOT NULL,
                dob_place VARCHAR(255) NOT NULL,
                address VARCHAR(255) NOT NULL,
                educational_level VARCHAR(100) NOT NULL,
                stream VARCHAR(100) NOT NULL,
                transfer_average DECIMAL(4,2),
                previous_institution VARCHAR(255),
                father_name VARCHAR(100) NOT NULL,
                father_profession VARCHAR(100),
                siblings_studying INT DEFAULT 0,
                mother_profession VARCHAR(100),
                personal_phone VARCHAR(20) NOT NULL,
                guardian_phone VARCHAR(20) NOT NULL,
                branch VARCHAR(50) NOT NULL,
                status VARCHAR(20) DEFAULT 'pending',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        await promisePool.query(`
            CREATE TABLE IF NOT EXISTS student_subjects (
                id INT AUTO_INCREMENT PRIMARY KEY,
                student_id INT NOT NULL,
                subject_name VARCHAR(100) NOT NULL,
                FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
            )
        `);

        await promisePool.query(`
            CREATE TABLE IF NOT EXISTS teachers (
                id INT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(100) NOT NULL,
                subject VARCHAR(100) NOT NULL,
                sessions TEXT,
                branch VARCHAR(50) NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // Ensure 'branch' column exists for existing tables
        try {
            await promisePool.query("ALTER TABLE students ADD COLUMN branch VARCHAR(50) NOT NULL DEFAULT 'بئر توتة' AFTER guardian_phone");
            console.log("Column 'branch' was missing and has been added.");
        } catch (err) {
            // Silence duplicate column error
            if (err.code !== 'ER_DUP_COLUMN_NAME') {
                console.error("Error checking/adding branch column:", err);
            }
        }

        console.log('--- Database initialized successfully ---');
    } catch (error) {
        if (error.code === 'ECONNREFUSED') {
            console.error('\x1b[31m%s\x1b[0m', 'CRITICAL ERROR: MySQL connection refused!');
            console.error('\x1b[33m%s\x1b[0m', 'Please make sure MySQL is running in XAMPP (Control Panel).');
        } else {
            console.error('Error initializing database:', error);
        }
    }
}

initDB();

module.exports = promisePool;
