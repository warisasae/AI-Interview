// 1. ดึงข้อมูล User จาก Request (ที่ authMiddleware ส่งมา)
// 2. ตรวจสอบว่ามี role 'admin' หรือไม่
// 3. ถ้าใช่ ให้ไปต่อ / ถ้าไม่ใช่ ให้ส่ง 403 Forbidden

const adminMiddleware = (req, res, next) => {
    try {
        if (!req.user) {
            console.log("Authentication failed: User is not available"); // ⭐️ (ย้ายมา)
            return res.status(401).json({ message: "Authentication required" });
        }

        if (req.user.role !== 'admin') {
            return res.status(403).json({ message: "Access forbidden: Admins only" });
        }

        // 👇 เพิ่มบรรทัดนี้ 👇
        console.log(`✅ Admin Middleware Passed for: ${req.method} ${req.originalUrl}`); 

        next(); // ถ้าเป็น Admin ให้ไปต่อ

    } catch (error) {
        res.status(500).json({ message: "Error in admin middleware", error: error.message });
    }
};

module.exports = adminMiddleware;

