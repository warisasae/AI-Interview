const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const { User } = require('../models');

passport.serializeUser((user, done) => {
    done(null, user.id);
});

passport.deserializeUser(async (id, done) => {
    try {
        const user = await User.findByPk(id);
        done(null, user);
    } catch (err) {
        done(err, null);
    }
});

passport.use(
  new GoogleStrategy(
    {
        clientID: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        callbackURL: '/api/auth/google/callback',
        // ⭐️ แก้ไข: ตั้งค่า proxy เป็น false สำหรับการพัฒนาบน local (http)
        // นี่มักจะเป็นสาเหตุของความล้มเหลวในการ redirect แบบเงียบๆ
        proxy: process.env.NODE_ENV === 'production' // จะเป็น true ก็ต่อเมื่อ deploy แล้วเท่านั้น
    },
    async (accessToken, refreshToken, profile, done) => {
        try {
            const email = profile.emails?.[0]?.value;
            if (!email) { throw new Error("Google profile did not return an email."); }

            const [user, created] = await User.findOrCreate({
                where: { email: email },
                defaults: {
                    // ⭐️ แก้ไข: บันทึกข้อมูลลงฟิลด์ใหม่ให้ถูกต้อง ⭐️
                    firstName: profile._json.given_name || 'User',
                    lastName: profile._json.family_name || '',
                    password: 'provided_by_google',
                    profilePictureUrl: profile.photos?.[0]?.value || null
                }
            });
            const plainUser = user.get({ plain: true });
            if (created) { plainUser.isNewUser = true; }
            return done(null, plainUser);
        } catch (err) {
            console.error("PASSPORT STRATEGY ERROR:", err);
            return done(err, false);
        }
    }
  )
);