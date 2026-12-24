const express = require('express');
const router = express.Router();
const UserController = require('../Controllers/user');
const { requireAuth, verifyIdentity } = require('../middleware/auth');
const { requireAdmin } = require('../middleware/adminOnly');

router.post('/register', verifyIdentity, UserController.register);
router.post('/', verifyIdentity, UserController.register);
router.get('/', requireAuth, requireAdmin, UserController.getUsers);

module.exports = router;
