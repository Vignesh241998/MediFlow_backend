
const mongoose = require("mongoose");

const medicalReportSchema = new mongoose.Schema(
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
        title: {
            type: String,
            trim: true,
            required: true
        },
        observations: {
            type: String,
            trim: true
        },
        recommendations: {
            type: String,
            trim: true
        },
        file: {
            type: String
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

module.exports = mongoose.model("MedicalReport", medicalReportSchema);
