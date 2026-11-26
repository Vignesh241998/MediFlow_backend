
const express = require("express");
const router = express.Router();

const {
    addAvailability,
    getDoctorAvailability,
    updateAvailability,
    deleteAvailability
} = require("../controllers/availabilityController");

const { protect, authorize } = require("../middleware/authMiddleware");

// Admin: Add availability
router.post(
    "/",
    protect,
    authorize("admin"),
    addAvailability
);

// Admin: Edit availability
router.put(
    "/:id",
    protect,
    authorize("admin"),
    updateAvailability
);

// Admin: Delete availability
router.delete(
    "/:id",
    protect,
    authorize("admin"),
    deleteAvailability
);

// Public: Get doctor availability
router.get(
    "/:doctorId",
    getDoctorAvailability
);

module.exports = router;
