// middlewares/authMiddleware.js
const jwt = require('jsonwebtoken');
const { User } = require('../models');

// Rename the function back to authMiddleware for clarity
const authMiddleware = async (req, res, next) => {
    // 👇 ADD THIS LINE 👇
    console.log(`🛡️ --- authMiddleware started for: ${req.method} ${req.originalUrl} ---`); 
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        try {
            token = req.headers.authorization.split(' ')[1];
            // console.log('Auth Middleware: Found Token:', token); // Optional debug

            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            // console.log('Auth Middleware: Decoded:', decoded); // Optional debug

            // ⭐️ Make sure decoded.userId matches your JWT payload key ⭐️
            const user = await User.findByPk(decoded.userId, {
                attributes: ['id', 'role', 'firstName', 'lastName', 'email', 'profilePictureUrl'] 
            });

            if (!user) {
                console.error('Auth Middleware Error: User not found for this token.'); 
                return res.status(401).json({ message: 'Unauthorized: User not found' });
            }
            
            req.user = user; // Attach user to request
            // console.log('Auth Middleware: User Found:', req.user.email); // Optional debug
            
            // 👇 ADD THIS LINE 👇
            console.log(`🛡️ --- authMiddleware PASSED! Calling next() ---`); 
            
            next(); // Proceed to the next middleware (adminMiddleware)

        } catch (error) {
            console.error('Auth Middleware Error (Token Verify Failed):', error.message); 
            return res.status(401).json({ message: 'Unauthorized: Token failed.' });
        }
    }

    if (!token) {
        console.error('Auth Middleware Error: No token provided.'); 
        return res.status(401).json({ message: 'Unauthorized: No token.' });
    }
};

// Export using the correct name
module.exports = { authMiddleware };