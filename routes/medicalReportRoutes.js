
const express = require("express");
const router = express.Router();

const {
    createMedicalReport,
    getDoctorReports,
    getAllReports,
    reviewMedicalReport,
    getPatientReports,
    getReportFile
} = require("../controllers/medicalReportController");

const { protect, authorize } = require("../middleware/authMiddleware");
const privateUpload = require("../middleware/privateUpload");

// Doctor routes
router.post(
    "/",
    protect,
    authorize("doctor"),
    privateUpload.single("file"),
    createMedicalReport
);

router.get(
    "/doctor",
    protect,
    authorize("doctor"),
    getDoctorReports
);

// Admin routes
router.get(
    "/admin",
    protect,
    authorize("admin"),
    getAllReports
);

router.put(
    "/admin/:id/review",
    protect,
    authorize("admin"),
    reviewMedicalReport
);

// Patient routes
router.get(
    "/patient",
    protect,
    authorize("patient"),
    getPatientReports
);

// Secure file access
router.get(
    "/:id/file",
    protect,
    authorize("doctor", "admin", "patient"),
    getReportFile
);

module.exports = router;
