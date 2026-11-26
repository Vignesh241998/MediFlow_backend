
const express = require("express");
const router = express.Router();

const {
    addDoctor,
    getAllDoctors,
    getDoctorById,
    updateDoctor,
    deleteDoctor
} = require("../controllers/doctorController");

const { protect, authorize } = require("../middleware/authMiddleware");

// Public routes
router.get("/", getAllDoctors);
router.get("/:id", getDoctorById);

// Admin-only routes
router.post("/", protect, authorize("admin"), addDoctor);
router.put("/:id", protect, authorize("admin"), updateDoctor);
router.delete("/:id", protect, authorize("admin"), deleteDoctor);

module.exports = router;
