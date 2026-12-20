const jwt = require("jsonwebtoken");
const UserModel = require("../models/userModel");

exports.authenticate = async (req, res, next) => {
  const authorization = req.headers.authorization;
  if (!authorization) {
    return res.status(401).json({ error: "Authentication required" });
  }
  if (!authorization.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Authentication required" });
  }

  try {
    const payload = jwt.verify(
      authorization.slice(7),
      process.env.JWT_SECRET
    );
    const user = await UserModel.findById(payload._id);
    if (!user) {
      return res.status(401).json({ error: "User not found" });
    }
    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
};

exports.requireAdmin = (req, res, next) => {
  if (req.user.role !== "Admin") {
    if (!req.user.isAdmin) {
      return res.status(403).json({ error: "Admin access required" });
    }
  }
  next();
};
