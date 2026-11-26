
const mongoose = require("mongoose");

const prescriptionSchema = new mongoose.Schema(
    {
        appointmentId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Appointment",
            required: true
        },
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
        submissionType: {
            type: String,
            enum: ["manual", "image"],
            required: true
        },
        diagnosis: {
            type: String,
            trim: true
        },
        medicines: [
            {
                medicineName: {
                    type: String,
                    trim: true
                },
                dosage: String,
                frequency: String,
                duration: String,
                instructions: String
            }
        ],
        file: {
            type: String
        },
        doctorNotes: {
            type: String,
            trim: true
        },
        status: {
            type: String,
            enum: ["pending", "approved", "rejected"],
            default: "pending"
        },
        adminId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },
        reviewedAt: {
            type: Date,
            default: null
        },
        rejectionReason: {
            type: String,
            default: ""
        }
    },
    { timestamps: true }
);

module.exports = mongoose.model("Prescription", prescriptionSchema);
