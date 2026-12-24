const UserModel = require('../Models/user');
const { initializeApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const app = initializeApp({ projectId: process.env.FIREBASE_PROJECT_ID || 'ai-resume-mern' });

async function verifyIdentity(req, res, next) {
    const token = req.headers.authorization?.match(/^Bearer (\S+)$/i)?.[1];
    if (!token) return res.status(401).json({ error: 'Please sign in.' });
    if (process.env.ENABLE_DEMO === 'true' && process.env.NODE_ENV !== 'production'
        && ['demo-user', 'demo-admin'].includes(token)) {
        req.identity = { email: token + '@example.invalid', demo: true };
        return next();
    }
    try {
        const claims = await getAuth(app).verifyIdToken(token);
        if (!claims.email_verified || !claims.email) throw new Error('Unverified email');
        req.identity = { email: claims.email.toLowerCase() };
    } catch {
        return res.status(401).json({ error: 'Please sign in again.' });
    }
    next();
}

const requireAuth = [verifyIdentity, async (req, res, next) => {
    req.user = await UserModel.findOne({ email: req.identity.email });
    if (!req.user) return res.status(401).json({ error: 'Please sign in again.' });
    next();
}];

module.exports = { requireAuth, verifyIdentity };
