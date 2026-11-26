
const express = require("express");
const router = express.Router();

const {
    getAvailableSlots,
    bookAppointment,
    getMyAppointments,
    getDoctorAppointments,
    updateAppointmentStatus,
    getAllAppointments,
    adminUpdateAppointmentStatus,
    cancelMyAppointment
} = require("../controllers/appointmentController");

const { protect, authorize } = require("../middleware/authMiddleware");

// Patient routes
router.get("/available-slots", getAvailableSlots);

router.post("/", protect, authorize("patient"), bookAppointment);

router.get("/my-appointments", protect, authorize("patient"), getMyAppointments);

// Doctor routes
router.get("/doctor-appointments", protect, authorize("doctor"), getDoctorAppointments);

router.put("/:id/status", protect, authorize("doctor"), updateAppointmentStatus);

// Admin routes
router.get("/all", protect, authorize("admin"), getAllAppointments);

router.put("/admin/:id/status", protect, authorize("admin"), adminUpdateAppointmentStatus);

// PAtient Cancel appoinent
router.put(
    "/my-appointments/:id/cancel",
    protect,
    authorize("patient"),
    cancelMyAppointment
);

module.exports = router;
