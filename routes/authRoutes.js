
const express = require("express");

const router = express.Router();

const {
    registerUser,
    loginUser,
    getProfile,
    updateProfile,
    createAdmin,
    getAllAdmins
} = require("../controllers/authController");

const {
    protect,
    authorize
} = require("../middleware/authMiddleware");

router.post("/register", registerUser);
router.post("/login", loginUser);

// Profile APIs
router.get("/profile", protect, getProfile);
router.put("/profile", protect, updateProfile);

// Admin Management APIs
router.post("/create-admin", protect, authorize("admin"), createAdmin);
router.get("/admins", protect, authorize("admin"), getAllAdmins);

module.exports = router;
