
const Appointment = require("../models/Appointment");
const Doctor = require("../models/Doctor");
const Availability = require("../models/Availability");
const mongoose = require("mongoose");

// Helper: Convert HH:mm to minutes
const toMinutes = (time) => {
    const [hours, minutes] = time.split(":").map(Number);
    return hours * 60 + minutes;
};

// Helper: Convert minutes to HH:mm
const toTime = (minutes) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;

    return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
};

// Helper: Validate and format appointment date
const getDateDetails = (dateString) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateString || "")) {
        return null;
    }

    const date = new Date(`${dateString}T00:00:00.000Z`);

    if (Number.isNaN(date.getTime()) ||
        date.toISOString().slice(0, 10) !== dateString) {
        return null;
    }

    return {
        date,
        day: date.toLocaleDateString("en-US", {
            weekday: "long",
            timeZone: "UTC"
        })
    };
};


// 1. Check Available Slots (Patient)
const getAvailableSlots = async (req, res) => {
    try {
        const { doctorId, date } = req.query;

        if (!doctorId || !date) {
            return res.status(400).json({
                success: false,
                message: "Doctor ID and date are required"
            });
        }

        if (!mongoose.Types.ObjectId.isValid(doctorId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid doctor ID"
            });
        }

        const dateDetails = getDateDetails(date);

        if (!dateDetails) {
            return res.status(400).json({
                success: false,
                message: "Invalid date. Use YYYY-MM-DD format"
            });
        }

        const doctor = await Doctor.findOne({
            _id: doctorId,
            isAvailable: true
        });

        if (!doctor) {
            return res.status(404).json({
                success: false,
                message: "Doctor not found or unavailable"
            });
        }

        const schedules = await Availability.find({
            doctorId,
            dayOfWeek: dateDetails.day,
            isActive: true
        });

        if (!schedules.length) {
            return res.status(200).json({
                success: true,
                message: "Doctor is not available on this day",
                slots: []
            });
        }

        const bookedAppointments = await Appointment.find({
            doctorId,
            appointmentDate: dateDetails.date,
            status: { $in: ["pending", "confirmed"] }
        });

        const slots = [];

        schedules.forEach(schedule => {
            const start = toMinutes(schedule.startTime);
            const end = toMinutes(schedule.endTime);
            const duration = schedule.slotDuration;

            for (
                let time = start;
                time + duration <= end;
                time += duration
            ) {
                const startTime = toTime(time);
                const endTime = toTime(time + duration);

                const isBooked = bookedAppointments.some(appointment =>
                    appointment.startTime < endTime &&
                    appointment.endTime > startTime
                );

                if (!isBooked) {
                    slots.push({
                        startTime,
                        endTime
                    });
                }
            }
        });

        res.status(200).json({
            success: true,
            date,
            slots
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// 2. Book Appointment (Patient)

const bookAppointment = async (req, res) => {
    try {
        const {
            doctorId,
            appointmentDate,
            startTime,
            reason
        } = req.body;

        // Validate required fields
        if (!doctorId || !appointmentDate || !startTime) {
            return res.status(400).json({
                success: false,
                message: "Doctor ID, appointment date and start time are required"
            });
        }

        // Validate Doctor ID
        if (!mongoose.Types.ObjectId.isValid(doctorId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid doctor ID"
            });
        }

        // Validate time format
        if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(startTime)) {
            return res.status(400).json({
                success: false,
                message: "Invalid start time. Use HH:mm format"
            });
        }

        // Validate appointment date
        const dateDetails = getDateDetails(appointmentDate);

        if (!dateDetails) {
            return res.status(400).json({
                success: false,
                message: "Invalid appointment date"
            });
        }

        // Check doctor availability
        const doctor = await Doctor.findOne({
            _id: doctorId,
            isAvailable: true
        });

        if (!doctor) {
            return res.status(404).json({
                success: false,
                message: "Doctor not found or unavailable"
            });
        }

        // Find doctor's working schedule
        const schedules = await Availability.find({
            doctorId,
            dayOfWeek: dateDetails.day,
            isActive: true
        });

        const requestedStart = toMinutes(startTime);

        const validSchedule = schedules.find(schedule => {
            const scheduleStart = toMinutes(schedule.startTime);
            const scheduleEnd = toMinutes(schedule.endTime);
            const duration = schedule.slotDuration;

            return (
                requestedStart >= scheduleStart &&
                requestedStart + duration <= scheduleEnd &&
                (requestedStart - scheduleStart) % duration === 0
            );
        });

        if (!validSchedule) {
            return res.status(400).json({
                success: false,
                message: "Selected time slot is not available"
            });
        }

        // Calculate appointment end time
        const endTime = toTime(
            requestedStart + validSchedule.slotDuration
        );

        // Check existing bookings
        const existingAppointment = await Appointment.findOne({
            doctorId,
            appointmentDate: dateDetails.date,
            status: { $in: ["pending", "confirmed"] },
            startTime: { $lt: endTime },
            endTime: { $gt: startTime }
        });

        if (existingAppointment) {
            return res.status(409).json({
                success: false,
                message: "This appointment slot is already booked"
            });
        }

        // Generate unique slot key
        const slotKey = `${doctorId}_${appointmentDate}_${startTime}`;

        // Create appointment
        const appointment = await Appointment.create({
            patientId: req.user.id,
            doctorId,
            appointmentDate: dateDetails.date,
            startTime,
            endTime,
            slotKey,
            reason
        });

        res.status(201).json({
            success: true,
            message: "Appointment booked successfully",
            appointment
        });

    } catch (error) {

        // Handle duplicate slot booking
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "This appointment slot has just been booked by another patient."
            });
        }

        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};



// 3. Patient Appointment History
const getMyAppointments = async (req, res) => {
    try {
        const appointments = await Appointment.find({
            patientId: req.user.id
        })
            .populate({
                path: "doctorId",
                populate: [
                    { path: "userId", select: "name email phone" },
                    { path: "department", select: "name" }
                ]
            })
            .sort({ appointmentDate: -1 });

        res.status(200).json({
            success: true,
            count: appointments.length,
            appointments
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// 4. Doctor Assigned Appointments
const getDoctorAppointments = async (req, res) => {
    try {
        const doctor = await Doctor.findOne({
            userId: req.user.id
        });

        if (!doctor) {
            return res.status(404).json({
                success: false,
                message: "Doctor profile not found"
            });
        }

        const appointments = await Appointment.find({
            doctorId: doctor._id
        })
            .populate("patientId", "name email phone")
            .sort({ appointmentDate: 1 });

        res.status(200).json({
            success: true,
            count: appointments.length,
            appointments
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// 5. Doctor Updates Appointment Status

const updateAppointmentStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid appointment ID"
            });
        }

        const allowedStatuses = [
            "confirmed",
            "completed",
            "rejected"
        ];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid appointment status"
            });
        }

        const doctor = await Doctor.findOne({
            userId: req.user.id
        });

        if (!doctor) {
            return res.status(404).json({
                success: false,
                message: "Doctor profile not found"
            });
        }

        const appointment = await Appointment.findOne({
            _id: id,
            doctorId: doctor._id
        });

        if (!appointment) {
            return res.status(404).json({
                success: false,
                message: "Appointment not found"
            });
        }

        // Update appointment status
        appointment.status = status;

        // Release slot if appointment is rejected
        if (status === "rejected") {
            appointment.slotKey = undefined;
        }

        await appointment.save();

        res.status(200).json({
            success: true,
            message: "Appointment status updated successfully",
            appointment
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};



// 6. Admin Views All Appointments
const getAllAppointments = async (req, res) => {
    try {
        const appointments = await Appointment.find()
            .populate("patientId", "name email phone")
            .populate({
                path: "doctorId",
                populate: [
                    { path: "userId", select: "name email" },
                    { path: "department", select: "name" }
                ]
            })
            .sort({ appointmentDate: -1 });

        res.status(200).json({
            success: true,
            count: appointments.length,
            appointments
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// 7. Admin Updates Appointment Status

const adminUpdateAppointmentStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid appointment ID"
            });
        }

        const allowedStatuses = [
            "pending",
            "confirmed",
            "completed",
            "cancelled",
            "rejected"
        ];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid appointment status"
            });
        }

        const appointment = await Appointment.findById(id);

        if (!appointment) {
            return res.status(404).json({
                success: false,
                message: "Appointment not found"
            });
        }

        // Update appointment status
        appointment.status = status;

        // Release slot when cancelled or rejected
        if (status === "cancelled" || status === "rejected") {
            appointment.slotKey = undefined;
        }

        await appointment.save();

        res.status(200).json({
            success: true,
            message: "Appointment status updated successfully",
            appointment
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Patient Cancel Appointment
const cancelMyAppointment = async (req, res) => {
    try {
        const { id } = req.params;

        // Find appointment belonging to logged-in patient
        const appointment = await Appointment.findOne({
            _id: id,
            patientId: req.user.id
        });

        if (!appointment) {
            return res.status(404).json({
                success: false,
                message: "Appointment not found"
            });
        }

        // Allow cancellation only for pending or confirmed appointments
        if (!["pending", "confirmed"].includes(appointment.status)) {
            return res.status(400).json({
                success: false,
                message: "This appointment cannot be cancelled"
            });
        }

        // Update status and release booked slot
        appointment.status = "cancelled";
        appointment.slotKey = undefined;

        await appointment.save();

        res.status(200).json({
            success: true,
            message: "Appointment cancelled successfully",
            appointment
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};



module.exports = {
    getAvailableSlots,
    bookAppointment,
    getMyAppointments,
    getDoctorAppointments,
    updateAppointmentStatus,
    getAllAppointments,
    adminUpdateAppointmentStatus,
    cancelMyAppointment
};
