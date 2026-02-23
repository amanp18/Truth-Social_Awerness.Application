import jwt from 'jsonwebtoken';

const authMiddleware = (req, res, next) => {
  try {
    // 1️⃣ Get token from cookie or header
    const token = req.cookies?.token || req.header('Authorization')?.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({ message: 'No token, authorization denied' });
    }
 console.log("TOKEN:", token);
    // 2️⃣ Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // 3️⃣ Attach user info to request
    req.user = decoded;
    next();
  } catch (err) {
    console.error(err);
    res.status(401).json({ message: 'Token is not valid' });
  }
};

export const isadmin = (req, res, next) => {
  if (req.user.role !== 'admin') {
    console.log("User role:", req.user.role);
    console.log(req.user.id);
    return res.status(403).json({ message: 'Access denied, admin only' });
  } 
  next();
};

export const isresponder_admin_NGO = (req, res, next) => {
  if (!['responder', 'admin', 'volunteer'].includes(req.user.role)) {
    return res.status(403).json({ message: 'Access denied, responder, admin or volunteer only' });
  }
  console.log("User role:", req.user.role);
  next();
};
export default authMiddleware;
