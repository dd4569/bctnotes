const {  registerUser,  verifyEmail,  resendEmail,  forgotPassword,  resetPassword,  loginUser,  getAllUsers,  getUserDetail,  updateUser,  deleteUser, getPendingTeachers, approveTeacher, rejectTeacher,} = require("../controller/userController")
const { authenticate, requireAdmin } = require("../middleware/authMiddleware")

const router = require("express").Router()

router.post("/register",registerUser)
router.get("/verify/:token", verifyEmail)
router.get("/reverify", resendEmail)
router.get("/getallusers",getAllUsers)
router.get("/getuserdetails/:id",getUserDetail)

router.post("/forgetpassword", forgotPassword)
router.post("/resetpassword/:token", resetPassword)
router.post("/login", loginUser)
router.put("/updateuser/:id", updateUser)
router.delete("/deleteuser/:id", requireAdmin ,deleteUser)
router.get("/admin/pendingteachers", authenticate, requireAdmin, getPendingTeachers)
router.put("/admin/teachers/:id/approve", authenticate, requireAdmin, approveTeacher)
router.put("/admin/teachers/:id/reject", authenticate, requireAdmin, rejectTeacher)

module.exports = router
