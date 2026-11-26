
const mongoose = require("mongoose");

const feeSchema = new mongoose.Schema(
    {
        type: {
            type: String,
            enum: ["general", "appointment"],
            default: "general",
            required: true
        },

        // Used only for appointment bills
        appointmentId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Appointment",
            default: null
        },
        patientId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },
        doctorId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Doctor",
            default: null
        },

        submissionType: {
            type: String,
            enum: ["manual", "image"],
            required: true
        },
        category: {
            type: String,
            trim: true
        },
        amount: {
            type: Number,
            min: 0
        },
        description: {
            type: String,
            trim: true
        },
        file: {
            type: String
        },
        status: {
            type: String,
            enum: ["draft", "published", "unpublished"],
            default: "draft"
        },
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        publishedAt: {
            type: Date,
            default: null
        }
    },
    { timestamps: true }
);

module.exports = mongoose.model("Fee", feeSchema);
