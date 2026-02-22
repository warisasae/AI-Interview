// 💡 1. ย้ายสองบรรทัดนี้มาไว้บนสุดสุดของไฟล์
const path = require('path');
const dotenv = require('dotenv');
dotenv.config();

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const passport = require('passport');
const session = require('express-session');
const cookieParser = require('cookie-parser');

const db = require('./models');

// 💡 2. บรรทัดนี้ต้องอยู่ "หลัง" dotenv.config()
require('./config/passport');

const app = express();
const PORT = process.env.PORT || 5000;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';
const isProduction = process.env.NODE_ENV === 'production';

// ====================================================
// Middleware
// ====================================================
app.use(cors({
    origin: FRONTEND_URL,
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
    credentials: true,
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.use(session({
    secret: process.env.SESSION_SECRET || 'a_fallback_secret_key',
    resave: false,
    saveUninitialized: false,
    cookie: {
        maxAge: 24 * 60 * 60 * 1000,
        secure: isProduction,
        httpOnly: true,
        sameSite: isProduction ? 'none' : 'lax'
    }
}));

app.use(passport.initialize());
app.use(passport.session());

// ====================================================
// Routes
// ====================================================
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/user');
const interviewRoutes = require('./routes/interview');
const categoryRoutes = require('./routes/category');
const jobPositionRoutes = require('./routes/jobPosition');
const questionRoutes = require('./routes/question');
const historyRoutes = require('./routes/history'); // 💡 1. Import Route ใหม่
const analysisRoutes = require('./routes/analysis');
const adminRoutes = require('./routes/admin');


const { authMiddleware } = require('./middlewares/authMiddleware');
const  adminMiddleware  = require('./middlewares/adminMiddleware');

app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/api/auth', authRoutes);
app.use('/api/user', userRoutes);
app.use('/api/interview', interviewRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/positions', jobPositionRoutes);
app.use('/api/questions', questionRoutes);
// 💡 2. กำหนดการใช้งาน Route ประวัติ
app.use('/api/history', historyRoutes);
app.use('/api/analysis', analysisRoutes);

app.use('/api/admin', authMiddleware, adminMiddleware, adminRoutes);


// ====================================================
// WebSocket Server (Socket.IO)
// ====================================================
const httpServer = http.createServer(app);
const io = new Server(httpServer, {
    cors: {
        origin: FRONTEND_URL,
        methods: ["GET", "POST"],
        credentials: true
    }
});

io.use((socket, next) => {
    const sessionId = socket.handshake.query.sessionId;
    if (sessionId) {
        socket.sessionId = sessionId;
    }
    next();
});

io.on('connection', (socket) => {
    console.log(`WebSocket: User connected with Session ID: ${socket.sessionId || 'N/A'}`);

    socket.on('disconnect', () => {
        console.log(`WebSocket: User disconnected from Session ID: ${socket.sessionId || 'N/A'}`);
    });
});

module.exports.io = io;

// ====================================================
// Database Sync and Start Server
// ====================================================
//เปลี่ยน db.sequelize.sync({ alter: true }) ไปเป็น db.sequelize.sync({ force: true }) ชั่วคราว
db.sequelize.sync({ alter: true  }).then(() => {
    console.log('✅ Database altered/synced successfully.');
    httpServer.listen(PORT, () => console.log(`Server is running on port ${PORT}`));
}).catch(err => {
    console.error('Error starting server or syncing database:', err);
});