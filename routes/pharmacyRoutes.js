
const express = require("express");
const router = express.Router();

const {
    createPrescription,
    getDoctorPrescriptions,
    getAllPrescriptions,
    reviewPrescription,
    getMyPrescriptions,
    getPrescriptionFile
} = require("../controllers/pharmacyController");

const privateUpload = require("../middleware/privateUpload");

const { protect, authorize } = require("../middleware/authMiddleware");

// Doctor routes
router.post(
    "/",
    protect,
    authorize("doctor"),
    privateUpload.single("file"),
    createPrescription
);

router.get(
    "/doctor",
    protect,
    authorize("doctor"),
    getDoctorPrescriptions
);

// Admin routes
router.get(
    "/admin",
    protect,
    authorize("admin"),
    getAllPrescriptions
);

router.put(
    "/admin/:id/review",
    protect,
    authorize("admin"),
    reviewPrescription
);

// Patient route
router.get(
    "/patient",
    protect,
    authorize("patient"),
    getMyPrescriptions
);

// Protected file access
router.get(
    "/:id/file",
    protect,
    authorize("admin", "doctor", "patient"),
    getPrescriptionFile
);

module.exports = router;
