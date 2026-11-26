
const express = require("express");
const router = express.Router();

const {
    createFee,
    getAllFees,
    getCompletedAppointments,
    publishFee,
    unpublishFee,
    getPublishedFees,
    getPatientBills,
    getFeeFile
} = require("../controllers/feeController");

const { protect, authorize } = require("../middleware/authMiddleware");
const privateUpload = require("../middleware/privateUpload");

// Admin routes
router.post(
    "/",
    protect,
    authorize("admin"),
    privateUpload.single("file"),
    createFee
);

router.get(
    "/admin",
    protect,
    authorize("admin"),
    getAllFees
);

router.get(
    "/admin/completed-appointments",
    protect,
    authorize("admin"),
    getCompletedAppointments
);

router.put(
    "/admin/:id/publish",
    protect,
    authorize("admin"),
    publishFee
);

router.put(
    "/admin/:id/unpublish",
    protect,
    authorize("admin"),
    unpublishFee
);

// Patient routes
router.get(
    "/patient",
    protect,
    authorize("patient"),
    getPublishedFees
);

router.get(
    "/patient/bills",
    protect,
    authorize("patient"),
    getPatientBills
);

// Secure file access
router.get(
    "/:id/file",
    protect,
    authorize("admin", "patient"),
    getFeeFile
);

module.exports = router;
