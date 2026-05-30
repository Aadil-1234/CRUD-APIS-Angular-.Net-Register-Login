const express = require('express');
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');
require('dotenv').config();

const app = express();

// 1. FIXED CORS ARRANGEMENT: Explicitly allow your Angular instance
app.use(cors({
    origin: 'http://localhost:4200',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json());

// Hardcoded Pool configurations matching your verified database local setup
const pool = new Pool({
    user: 'postgres',
    password: 'adeel123', 
    host: 'localhost',
    port: 5432,
    database: 'LibraryDB'
});

// Test DB Connection on Startup
pool.connect((err, client, release) => {
    if (err) {
        return console.error('❌ Database connection failed:', err.stack);
    }
    console.log('✅ Connected to PostgreSQL successfully!');
    release();
});

// ROUTE 1: User Registration
app.post('/api/auth/register', async (req, res) => {
    const { username, email, password } = req.body;
    if (!username || !email || !password) {
        return res.status(400).json({ error: "All fields are required" });
    }
    try {
        const userExists = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
        if (userExists.rows.length > 0) {
            return res.status(400).json({ error: "Email is already registered" });
        }
        const salt = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash(password, salt);

        const newUser = await pool.query(
            'INSERT INTO users (username, email, password_hash) VALUES ($1, $2, $3) RETURNING id, username, email',
            [username, email, passwordHash]
        );
        res.status(201).json({ message: "Registration successful!", user: newUser.rows[0] });
    } catch (err) {
        console.error("❌ Registration Error:", err.message);
        res.status(500).json({ error: "Internal Server Error" });
    }
});

// ROUTE 2: User Login
app.post('/api/auth/login', async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
        return res.status(400).json({ error: "All fields are required" });
    }
    try {
        const userResult = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
        if (userResult.rows.length === 0) {
            return res.status(400).json({ error: "Invalid credentials" });
        }
        const user = userResult.rows[0];
        const isMatch = await bcrypt.compare(password, user.password_hash);
        if (!isMatch) {
            return res.status(400).json({ error: "Invalid credentials" });
        }
        
        // 2. FIXED JWT SECRET KEYFALLBACK: Safe hardcoded secret backup string 
        const secretKey = process.env.JWT_SECRET || 'MySuperSecretLibraryKey123!';
        
        const token = jwt.sign(
            { userId: user.id, username: user.username },
            secretKey,
            { expiresIn: '2h' }
        );
        
        res.json({
            message: "Login successful",
            token,
            user: { id: user.id, username: user.username, email: user.email }
        });
    } catch (err) {
        console.error("❌ Login Error:", err.message);
        res.status(500).json({ error: "Internal Server Error" });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`🚀 Auth Server operating on port ${PORT}`));