
const mongoose = require("mongoose");

const appointmentSchema = new mongoose.Schema(
    {
        patientId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        doctorId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Doctor",
            required: true
        },
        appointmentDate: {
            type: Date,
            required: true
        },
        startTime: {
            type: String,
            required: true
        },
        endTime: {
            type: String,
            required: true
        },
        slotKey: {
            type: String
        },
        reason: {
            type: String
        },
        status: {
            type: String,
            enum: ["pending", "confirmed", "completed", "cancelled", "rejected"],
            default: "pending"
        }
    },
    { timestamps: true }
);

// Prevent duplicate active bookings for the same slot
appointmentSchema.index(
    { slotKey: 1 },
    {
        unique: true,
        partialFilterExpression: {
            slotKey: { $type: "string" }
        }
    }
);

module.exports = mongoose.model("Appointment", appointmentSchema);
