
const Availability = require("../models/Availability");
const Doctor = require("../models/Doctor");
const mongoose = require("mongoose");

const validDays = [
    "Monday", "Tuesday", "Wednesday",
    "Thursday", "Friday", "Saturday", "Sunday"
];

const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;

const validateSchedule = (dayOfWeek, startTime, endTime, slotDuration) => {
    if (!validDays.includes(dayOfWeek)) {
        return "Invalid day of week";
    }

    if (!timeRegex.test(startTime) || !timeRegex.test(endTime)) {
        return "Time must be in HH:mm format";
    }

    if (startTime >= endTime) {
        return "End time must be after start time";
    }

    if (![15, 30, 60].includes(Number(slotDuration))) {
        return "Slot duration must be 15, 30 or 60 minutes";
    }

    return null;
};

// Add Doctor Availability (Admin)
const addAvailability = async (req, res) => {
    try {
        const {
            doctorId,
            dayOfWeek,
            startTime,
            endTime,
            slotDuration
        } = req.body;

        if (!doctorId || !dayOfWeek || !startTime || !endTime) {
            return res.status(400).json({
                success: false,
                message: "Please provide all required fields"
            });
        }

        if (!mongoose.Types.ObjectId.isValid(doctorId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid doctor ID"
            });
        }

        const doctor = await Doctor.findOne({
            _id: doctorId,
            isAvailable: true
        });

        if (!doctor) {
            return res.status(404).json({
                success: false,
                message: "Doctor not found"
            });
        }

        const duration = Number(slotDuration || 30);

        const validationError = validateSchedule(
            dayOfWeek, startTime, endTime, duration
        );

        if (validationError) {
            return res.status(400).json({
                success: false,
                message: validationError
            });
        }

        const existingAvailability = await Availability.findOne({
            doctorId,
            dayOfWeek,
            isActive: true
        });

        if (existingAvailability) {
            return res.status(409).json({
                success: false,
                message: "Availability already exists for this doctor and day"
            });
        }

        const availability = await Availability.create({
            doctorId,
            dayOfWeek,
            startTime,
            endTime,
            slotDuration: duration
        });

        res.status(201).json({
            success: true,
            message: "Doctor availability added successfully",
            availability
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Get Doctor Availability
const getDoctorAvailability = async (req, res) => {
    try {
        const { doctorId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(doctorId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid doctor ID"
            });
        }

        const availability = await Availability.find({
            doctorId,
            isActive: true
        }).sort({ dayOfWeek: 1 });

        res.status(200).json({
            success: true,
            count: availability.length,
            availability
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Update Doctor Availability (Admin)
const updateAvailability = async (req, res) => {
    try {
        const { id } = req.params;
        const { dayOfWeek, startTime, endTime, slotDuration } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid availability ID"
            });
        }

        if (!dayOfWeek || !startTime || !endTime || slotDuration === undefined) {
            return res.status(400).json({
                success: false,
                message: "Please provide all required fields"
            });
        }

        const duration = Number(slotDuration);

        const validationError = validateSchedule(
            dayOfWeek, startTime, endTime, duration
        );

        if (validationError) {
            return res.status(400).json({
                success: false,
                message: validationError
            });
        }

        const availability = await Availability.findOne({
            _id: id,
            isActive: true
        });

        if (!availability) {
            return res.status(404).json({
                success: false,
                message: "Availability not found"
            });
        }

        // Check whether another active schedule exists for this day
        const existingAvailability = await Availability.findOne({
            doctorId: availability.doctorId,
            dayOfWeek,
            isActive: true,
            _id: { $ne: id }
        });

        if (existingAvailability) {
            return res.status(409).json({
                success: false,
                message: "Availability already exists for this doctor and day"
            });
        }

        availability.dayOfWeek = dayOfWeek;
        availability.startTime = startTime;
        availability.endTime = endTime;
        availability.slotDuration = duration;

        await availability.save();

        res.status(200).json({
            success: true,
            message: "Availability updated successfully",
            availability
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Delete Doctor Availability (Admin - Soft Delete)
const deleteAvailability = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid availability ID"
            });
        }

        const availability = await Availability.findOne({
            _id: id,
            isActive: true
        });

        if (!availability) {
            return res.status(404).json({
                success: false,
                message: "Availability not found"
            });
        }

        availability.isActive = false;

        await availability.save();

        res.status(200).json({
            success: true,
            message: "Availability deleted successfully"
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

module.exports = {
    addAvailability,
    getDoctorAvailability,
    updateAvailability,
    deleteAvailability
};
