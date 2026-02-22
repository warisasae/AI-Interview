const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const nodemailer = require('nodemailer');
const { v4: uuidv4 } = require('uuid');
const { User } = require('../models');
const { Op } = require('sequelize');

// 💡 [Helper] ฟังก์ชันสำหรับสร้าง Token
const generateToken = (user) => {
    return jwt.sign({ userId: user.id, email: user.email, role: user.role }, process.env.JWT_SECRET, { expiresIn: '24h' });
};

// 💡 [Helper] ฟังก์ชันสำหรับจัด Format ข้อมูลผู้ใช้
const formatUserResponse = (user) => {
    return {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        name: `${user.firstName || ''} ${user.lastName || ''}`.trim(),
        email: user.email, // 🌟 [FIX] ต้องส่ง email กลับมาเสมอ
        profilePictureUrl: user.profilePictureUrl, // URL รูป Google (ถ้ามี) หรือ null
        bio: user.bio,
        role: user.role,
    };
};

/**
 * -------------------------------------------------
 * 1. ฟังก์ชันสำหรับการลงทะเบียน (Register)
 * -------------------------------------------------
 */
exports.register = async (req, res) => {
    try {
        // ... (Logic เดิม) ...
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({ message: "กรุณากรอกข้อมูลให้ครบถ้วน" });
        }

        const existingUser = await User.findOne({ where: { email: email } });
        if (existingUser) {
            return res.status(400).json({ message: "อีเมลนี้ถูกใช้งานแล้ว" });
        }

        const nameParts = name.trim().split(/\s+/);
        const firstName = nameParts[0]; 
        const lastName = nameParts.length > 1 ? nameParts.slice(1).join(' ') : null; 
        
        const hashedPassword = await bcrypt.hash(password, 12);

        const newUser = await User.create({
            firstName: firstName,
            lastName: lastName,
            email: email,
            password: hashedPassword,
            profilePictureUrl: null // 👈 [ถูกต้อง] 
        });

        const token = generateToken(newUser); // 💡 สร้าง token ให้ผู้ใช้ใหม่

        res.status(201).json({ 
            message: "สร้างบัญชีผู้ใช้สำเร็จ!", 
            token: token,
            user: formatUserResponse(newUser) 
        });

    } catch (error) {
        console.error("Register Error:", error); 
        res.status(500).json({ message: "เกิดข้อผิดพลาดจากเซิร์ฟเวอร์", error: error.message });
    }
};

/**
 * -------------------------------------------------
 * 2. ฟังก์ชันสำหรับการเข้าสู่ระบบ (Login)
 * -------------------------------------------------
 */
exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ message: "กรุณากรอกอีเมลและรหัสผ่าน" });
        }

        const user = await User.findOne({ where: { email: email } });
        if (!user) {
            return res.status(401).json({ message: "อีเมลหรือรหัสผ่านไม่ถูกต้อง" });
        }

        const isPasswordCorrect = await bcrypt.compare(password, user.password);
        if (!isPasswordCorrect) {
            return res.status(401).json({ message: "อีเมลหรือรหัสผ่านไม่ถูกต้อง" });
        }

        // 💡 [แก้ไข] ใช้ generateToken และ formatUserResponse
        const token = generateToken(user);
        
        res.status(200).json({
            message: "เข้าสู่ระบบสำเร็จ",
            token: token,
            user: formatUserResponse(user)
        });

    } catch (error) {
        console.error("Login Error:", error);
        res.status(500).json({ message: "เกิดข้อผิดพลาดจากเซิร์ฟเวอร์", error: error.message });
    }
};

/**
 * -------------------------------------------------
 * 3. ⭐️ ฟังก์ชันสำหรับ Google Login/Register ⭐️
 * (ต้องถูกเรียกใช้เมื่อ Google OAuth สำเร็จ)
 * -------------------------------------------------
 */
exports.googleLoginOrRegister = async (req, res) => {
    try {
        // 💡 ข้อมูล Google มาจาก Passport/OAuth
        const googleProfile = req.user; 
        
        if (!googleProfile || !googleProfile.email) {
            return res.status(400).json({ message: "ไม่พบข้อมูลโปรไฟล์ Google" });
        }

        const email = googleProfile.email;
        let user = await User.findOne({ where: { email: email } });
        
        // 1. จัดการชื่อ
        const nameParts = (googleProfile.displayName || '').trim().split(/\s+/);
        const firstName = nameParts[0] || 'User';
        const lastName = nameParts.length > 1 ? nameParts.slice(1).join(' ') : null;
        const profilePicUrl = googleProfile.picture; // 👈 [สำคัญ] ดึง URL รูปโปรไฟล์

        if (!user) {
            // 2. สร้างบัญชีใหม่ (ถ้าไม่เคยมี)
            user = await User.create({
                firstName: firstName,
                lastName: lastName,
                email: email,
                password: await bcrypt.hash(uuidv4(), 12), // 💡 สร้างรหัสผ่านปลอมจาก uuid
                profilePictureUrl: profilePicUrl, // 👈 [บันทึกรูปโปรไฟล์]
                role: 'user'
            });
        } else {
            // 3. อัปเดตข้อมูล (ถ้ามีรูปใหม่/ต้องการอัปเดตชื่อ)
            user.firstName = firstName;
            user.lastName = lastName;
            // ⭐️ [สำคัญ] อัปเดต URL รูปภาพ (ถ้ามีการเปลี่ยนแปลง)
            if (user.profilePictureUrl !== profilePicUrl) {
                user.profilePictureUrl = profilePicUrl; 
            }
            await user.save();
        }

        const token = generateToken(user);
        
        res.status(200).json({
            message: "เข้าสู่ระบบด้วย Google สำเร็จ",
            token: token,
            user: formatUserResponse(user)
        });

    } catch (error) {
        console.error("Google Login Error:", error);
        res.status(500).json({ message: "เกิดข้อผิดพลาดในการเข้าสู่ระบบด้วย Google" });
    }
};

/**
 * -------------------------------------------------
 * 3. ฟังก์ชันสำหรับขอรีเซ็ตรหัสผ่าน (Forgot Password)
 * (ส่วนนี้ถูกต้องแล้ว)
 * -------------------------------------------------
 */
exports.forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;
        const user = await User.findOne({ where: { email } });

        if (!user) {
            return res.status(200).json({ message: "หากมีบัญชีที่ใช้อีเมลนี้อยู่, ลิงก์สำหรับรีเซ็ตรหัสผ่านจะถูกส่งไปให้" });
        }

        const resetToken = crypto.randomBytes(32).toString('hex');
        user.passwordResetToken = crypto.createHash('sha256').update(resetToken).digest('hex');
        user.passwordResetExpires = Date.now() + 10 * 60 * 1000; 
        await user.save();

        const resetURL = `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;

        const transporter = nodemailer.createTransport({
            service: 'gmail', 
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASS, 
            },
        });

        await transporter.sendMail({
            to: user.email,
            from: 'Interviewly <no-reply@interviewly.com>',
            subject: 'คำขอรีเซ็ตรหัสผ่าน',
            text: `คุณได้รับอีเมลนี้เนื่องจากมีการขอรีเซ็ตรหัสผ่านสำหรับบัญชีของคุณ... ${resetURL} ...`,
        });

        res.status(200).json({ message: "ลิงก์สำหรับรีเซ็ตรหัสผ่านได้ถูกส่งไปยังอีเมลของคุณแล้ว" });

    } catch (error) {
        console.error("Forgot Password Error:", error);
        res.status(500).json({ message: "เกิดข้อผิดพลาดในการส่งอีเมล" });
    }
};

/**
 * -------------------------------------------------
 * 4. ฟังก์ชันสำหรับตั้งรหัสผ่านใหม่ (Reset Password)
 * (ส่วนนี้ถูกต้องแล้ว)
 * -------------------------------------------------
 */
exports.resetPassword = async (req, res) => {
    try {
        const hashedToken = crypto.createHash('sha256').update(req.params.token).digest('hex');

        const user = await User.findOne({
            where: {
                passwordResetToken: hashedToken,
                passwordResetExpires: { [Op.gt]: Date.now() }
            }
        });

        if (!user) {
            return res.status(400).json({ message: "Token ไม่ถูกต้องหรือหมดอายุแล้ว" });
        }

        const { password } = req.body;
        if (!password) {
            return res.status(400).json({ message: "กรุณากรอกรหัสผ่านใหม่" });
        }
        
        user.password = await bcrypt.hash(password, 12);
        user.passwordResetToken = null;
        user.passwordResetExpires = null;
        await user.save();

        res.status(200).json({ message: "เปลี่ยนรหัสผ่านสำเร็จ!" });

    } catch (error) {
        console.error("Reset Password Error:", error);
        res.status(500).json({ message: "เกิดข้อผิดพลาดในการรีเซ็ตรหัสผ่าน" });
    }
};

// ฟังก์ชันสำหรับจัดการ Logout แบบ API-Friendly
exports.logout = (req, res) => {
    req.logout(err => {
        if (err) {
            // จัดการกับข้อผิดพลาดถ้ามี
        }

        // 1. เคลียร์คุกกี้ Session ID (ชื่อที่พบใน Application Tab คือ 'sid')
        res.clearCookie('sid'); 
        
        // 2. เคลียร์คุกกี้ JWT (ชื่อที่พบใน Application Tab คือ 'your_generated_token_here')
        res.clearCookie('your_generated_token_here'); 

        // ส่งสถานะ 204 No Content กลับไป (API-Friendly)
        res.status(204).send(); 
    });
};