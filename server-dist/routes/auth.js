import { Router } from 'express';
import { generateToken, verifyToken, validateUser, changePassword, invalidateToken, isLocked, getLockRemaining, registerUser } from '../middleware/auth.js';
import { log } from '../services/logger.js';
const router = Router();
// POST /api/auth/register
router.post('/register', (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) {
        return res.status(400).json({ error: '请输入用户名和密码' });
    }
    const result = registerUser(username, password);
    if (!result.success) {
        return res.status(400).json({ error: result.error });
    }
    const token = generateToken(username);
    log('system', `新用户注册: ${username}`);
    res.json({ token, username });
});
// POST /api/auth/login
router.post('/login', (req, res) => {
    if (isLocked()) {
        const remaining = getLockRemaining();
        return res.status(429).json({ error: `登录失败次数过多，请 ${remaining} 秒后再试` });
    }
    const { username, password } = req.body;
    if (!username || !password) {
        return res.status(400).json({ error: '请输入用户名和密码' });
    }
    if (!validateUser(username, password)) {
        log('error', `登录失败: ${username}`);
        if (isLocked()) {
            return res.status(429).json({ error: `登录失败次数过多，请 ${getLockRemaining()} 秒后再试` });
        }
        return res.status(401).json({ error: '用户名或密码错误' });
    }
    const token = generateToken(username);
    log('system', `用户登录: ${username}`);
    res.json({ token, username });
});
// POST /api/auth/logout
router.post('/logout', (req, res) => {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;
    if (token)
        invalidateToken(token);
    log('system', '用户登出');
    res.json({ success: true });
});
// GET /api/auth/me
router.get('/me', (req, res) => {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;
    if (!token)
        return res.status(401).json({ error: '未登录' });
    const user = verifyToken(token);
    if (!user)
        return res.status(401).json({ error: '未登录' });
    res.json({ username: user.username });
});
// POST /api/auth/change-password
router.post('/change-password', (req, res) => {
    const { username, oldPassword, newPassword } = req.body;
    if (!username || !oldPassword || !newPassword) {
        return res.status(400).json({ error: '请填写完整' });
    }
    if (changePassword(username, oldPassword, newPassword)) {
        log('system', `密码已修改: ${username}`);
        res.json({ success: true });
    }
    else {
        res.status(400).json({ error: '原密码错误' });
    }
});
export default router;
