const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const fs = require('fs');
const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

/**
 * Requirement 8: Load RSA Keys for Asymmetric Signing/Verification.
 * Ensure your .env uses absolute container paths like /app/keys/private.pem
 */
const privateKey = fs.readFileSync(process.env.JWT_PRIVATE_KEY_PATH, 'utf8');
const publicKey = fs.readFileSync(process.env.JWT_PUBLIC_KEY_PATH, 'utf8');

/**
 * 1. Register: Standard user creation with bcrypt hashing (10 rounds).
 */
const register = async (req, res) => {
    const { username, email, password } = req.body;
    const passwordRegex = /^(?=.*[0-9])(?=.*[!@#$%^&*])[a-zA-Z0-9!@#$%^&*]{8,}$/;

    if (!username || !email || !password || !passwordRegex.test(password)) {
        return res.status(400).json({ 
            error: "invalid_input", 
            message: "Invalid input (weak password or missing fields)." 
        });
    }

    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        const result = await pool.query(
            'INSERT INTO users (username, email, password_hash) VALUES ($1, $2, $3) RETURNING id, username',
            [username, email, hashedPassword]
        );
        res.status(201).json({ 
            id: result.rows[0].id, 
            username: result.rows[0].username, 
            message: "User registered successfully" 
        });
    } catch (err) {
        if (err.code === '23505') return res.status(409).json({ error: "conflict", message: "User exists." });
        res.status(500).json({ error: "server_error", message: err.message });
    }
};

/**
 * 2. Login (Requirement 7 & 8): Issues RS256 Tokens.
 */
const login = async (req, res) => {
    const { username, password } = req.body;
    try {
        const userRes = await pool.query('SELECT * FROM users WHERE username = $1', [username]);
        const user = userRes.rows[0];

        if (!user || !(await bcrypt.compare(password, user.password_hash))) {
            return res.status(401).json({ error: "unauthorized", message: "Invalid username or password." });
        }

        const now = Math.floor(Date.now() / 1000);

        // Requirement 8: Access Token Structure
        const access_token = jwt.sign(
            { 
                iss: "secure-auth-service", 
                sub: user.username, 
                iat: now, 
                exp: now + 900, // Exactly 15 minutes after iat
                roles: ["user"] 
            },
            privateKey, 
            { algorithm: 'RS256' }
        );

        // Requirement 9: Refresh Token (7 days)
        const refresh_token = jwt.sign({ id: user.id }, privateKey, { algorithm: 'RS256', expiresIn: '7d' });
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 7);
        
        await pool.query(
            'INSERT INTO refresh_tokens (user_id, token, expires_at) VALUES ($1, $2, $3)', 
            [user.id, refresh_token, expiresAt]
        );

        res.status(200).json({ 
            token_type: "Bearer", 
            access_token, 
            expires_in: 900, 
            refresh_token 
        });
    } catch (err) {
        res.status(500).json({ error: "server_error", message: err.message });
    }
};

/**
 * 3. Refresh (Requirement 9): Token Rotation logic.
 */
const refresh = async (req, res) => {
    if (!req.body || !req.body.refresh_token) {
        return res.status(401).json({ error: "unauthorized", message: "Refresh token is required." });
    }
    const { refresh_token } = req.body;

    try {
        const tokenRes = await pool.query(
            'SELECT * FROM refresh_tokens WHERE token = $1 AND expires_at > NOW()', 
            [refresh_token]
        );
        if (tokenRes.rows.length === 0) {
            return res.status(401).json({ 
                error: "unauthorized", 
                message: "Refresh token is invalid, expired, or revoked." 
            });
        }

        const userRes = await pool.query('SELECT username FROM users WHERE id = $1', [tokenRes.rows[0].user_id]);
        const user = userRes.rows[0];

        const now = Math.floor(Date.now() / 1000);
        const new_access_token = jwt.sign(
            { 
                iss: "secure-auth-service", 
                sub: user.username, 
                iat: now, 
                exp: now + 900, 
                roles: ["user"] 
            },
            privateKey, 
            { algorithm: 'RS256' }
        );

        res.status(200).json({ token_type: "Bearer", access_token: new_access_token, expires_in: 900 });
    } catch (err) {
        res.status(500).json({ error: "server_error", message: err.message });
    }
};

/**
 * 4. Profile (Requirement 10): Protected Endpoint.
 */
const getProfile = async (req, res) => {
    try {
        // req.user is populated by the authenticateToken middleware
        const userRes = await pool.query(
            'SELECT id, username, email FROM users WHERE username = $1', 
            [req.user.sub]
        );
        if (userRes.rows.length === 0) return res.status(404).json({ error: "not_found", message: "User not found." });

        res.status(200).json({ 
            id: userRes.rows[0].id,
            username: userRes.rows[0].username,
            email: userRes.rows[0].email,
            roles: ["user"] 
        });
    } catch (err) {
        res.status(500).json({ error: "server_error", message: err.message });
    }
};

/**
 * 5. Logout (Requirement 9): Revocation.
 */
const logout = async (req, res) => {
    if (!req.body || !req.body.refresh_token) {
        return res.status(400).json({ 
            error: "invalid_request", 
            message: "Refresh token is required in the request body." 
        });
    }

    const { refresh_token } = req.body;

    try {
        // Delete from DB so the token can never be refreshed again
        await pool.query('DELETE FROM refresh_tokens WHERE token = $1', [refresh_token]);
        res.status(204).send(); 
    } catch (err) {
        res.status(500).json({ error: "server_error", message: err.message });
    }
};

/**
 * 6. Verify Token (Requirement 11): Public Verification.
 */
const verifyToken = async (req, res) => {
    const token = req.query.token;

    if (!token) {
        return res.status(200).json({ valid: false, reason: "No token provided" });
    }

    jwt.verify(token, publicKey, { algorithms: ['RS256'] }, (err, decoded) => {
        if (err) {
            let reason = "Invalid token";
            if (err.name === 'TokenExpiredError') reason = "Token has expired";
            if (err.name === 'JsonWebTokenError') reason = "Malformed token or bad signature";

            return res.status(200).json({ valid: false, reason: reason });
        }

        res.status(200).json({
            valid: true,
            claims: {
                iss: decoded.iss,
                sub: decoded.sub,
                exp: decoded.exp,
                roles: decoded.roles
            }
        });
    });
};

module.exports = { register, login, refresh, getProfile, logout, verifyToken };