// controllers/emailController.js
const nodemailer = require('nodemailer');
const dotenv = require('dotenv');
dotenv.config();

const transporter = nodemailer.createTransport({
    service: 'gmail', // หรือ SMTP อื่นๆ
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS // ต้องใช้ App Password สำหรับ Gmail
    }
});

const sendWelcomeEmail = async (toEmail, userName) => {
    const mailOptions = {
        from: process.env.EMAIL_USER,
        to: toEmail,
        subject: 'ยินดีต้อนรับสู่ AI Mock Interview!',
        html: `
            <h1>สวัสดีคุณ ${userName},</h1>
            <p>ยินดีต้อนรับสู่แพลตฟอร์มจำลองบทสัมภาษณ์ด้วย AI ของเรา! คุณสามารถเริ่มฝึกซ้อมได้ทันที</p>
            <p>ขอให้โชคดีในการสัมภาษณ์ครั้งต่อไป!</p>
        `
    };

    try {
        await transporter.sendMail(mailOptions);
        console.log('Welcome Email sent successfully');
    } catch (error) {
        console.error('Error sending welcome email:', error);
    }
};

module.exports = { sendWelcomeEmail };