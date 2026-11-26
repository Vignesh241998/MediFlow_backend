
const Prescription = require("../models/Prescription");
const Appointment = require("../models/Appointment");
const Doctor = require("../models/Doctor");
const mongoose = require("mongoose");
const path = require("path");
const fs = require("fs");

const privateDirectory = path.join(__dirname, "../private_uploads");

// 1. Doctor Creates Prescription
const createPrescription = async (req, res) => {
    try {
        const {
            appointmentId,
            submissionType,
            diagnosis,
            medicines,
            doctorNotes
        } = req.body;

        if (!appointmentId || !submissionType) {
            return res.status(400).json({
                success: false,
                message: "Appointment ID and submission type are required"
            });
        }

        if (!mongoose.Types.ObjectId.isValid(appointmentId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid appointment ID"
            });
        }

        if (!["manual", "image"].includes(submissionType)) {
            return res.status(400).json({
                success: false,
                message: "Invalid submission type"
            });
        }

        // Find logged-in doctor's profile
        const doctor = await Doctor.findOne({
            userId: req.user.id
        });

        if (!doctor) {
            return res.status(404).json({
                success: false,
                message: "Doctor profile not found"
            });
        }

        // Verify appointment belongs to this doctor
        const appointment = await Appointment.findOne({
            _id: appointmentId,
            doctorId: doctor._id,
            status: "completed"
        });

        if (!appointment) {
            return res.status(404).json({
                success: false,
                message: "Completed appointment not found for this doctor"
            });
        }

        // Prevent duplicate prescriptions for one appointment
        const existingPrescription = await Prescription.findOne({
            appointmentId
        });

        if (existingPrescription) {
            return res.status(409).json({
                success: false,
                message: "Prescription already exists for this appointment"
            });
        }

        let medicineList = [];

        if (submissionType === "manual") {
            if (req.file) {
                return res.status(400).json({
                    success: false,
                    message: "File upload is not required for manual entry"
                });
            }

            try {
                medicineList = typeof medicines === "string"
                    ? JSON.parse(medicines)
                    : medicines;
            } catch (error) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid medicines data"
                });
            }

            if (!Array.isArray(medicineList) || medicineList.length === 0) {
                return res.status(400).json({
                    success: false,
                    message: "At least one medicine is required"
                });
            }

            const invalidMedicine = medicineList.some(medicine =>
                !medicine.medicineName?.trim() ||
                !medicine.dosage?.trim() ||
                !medicine.frequency?.trim() ||
                !medicine.duration?.trim()
            );

            if (invalidMedicine) {
                return res.status(400).json({
                    success: false,
                    message: "Medicine name, dosage, frequency and duration are required"
                });
            }
        }

        if (submissionType === "image" && !req.file) {
            return res.status(400).json({
                success: false,
                message: "Prescription image or PDF is required"
            });
        }

        const prescription = await Prescription.create({
            appointmentId,
            patientId: appointment.patientId,
            doctorId: doctor._id,
            submissionType,
            diagnosis,
            medicines: submissionType === "manual" ? medicineList : [],
            file: req.file ? req.file.filename : null,
            doctorNotes,
            status: "pending"
        });

        res.status(201).json({
            success: true,
            message: "Prescription submitted for admin approval",
            prescription
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// 2. Doctor Views Own Prescriptions
const getDoctorPrescriptions = async (req, res) => {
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

        const prescriptions = await Prescription.find({
            doctorId: doctor._id
        })
            .populate("patientId", "name email phone")
            .populate("appointmentId", "appointmentDate startTime endTime")
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: prescriptions.length,
            prescriptions
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// 3. Admin Views All Prescriptions
const getAllPrescriptions = async (req, res) => {
    try {
        const prescriptions = await Prescription.find()
            .populate("patientId", "name email phone")
            .populate({
                path: "doctorId",
                populate: {
                    path: "userId",
                    select: "name email"
                }
            })
            .populate("appointmentId", "appointmentDate startTime endTime")
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: prescriptions.length,
            prescriptions
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// 4. Admin Approves or Rejects Prescription
const reviewPrescription = async (req, res) => {
    try {
        const { id } = req.params;
        const { status, rejectionReason } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid prescription ID"
            });
        }

        if (!["approved", "rejected"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Status must be approved or rejected"
            });
        }

        if (status === "rejected" && !rejectionReason?.trim()) {
            return res.status(400).json({
                success: false,
                message: "Rejection reason is required"
            });
        }

        const prescription = await Prescription.findOne({
            _id: id,
            status: "pending"
        });

        if (!prescription) {
            return res.status(404).json({
                success: false,
                message: "Pending prescription not found"
            });
        }

        prescription.status = status;
        prescription.adminId = req.user.id;
        prescription.reviewedAt = new Date();
        prescription.rejectionReason =
            status === "rejected" ? rejectionReason.trim() : "";

        await prescription.save();

        res.status(200).json({
            success: true,
            message: `Prescription ${status} successfully`,
            prescription
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// 5. Patient Views Approved Prescriptions
const getMyPrescriptions = async (req, res) => {
    try {
        const prescriptions = await Prescription.find({
            patientId: req.user.id,
            status: "approved"
        })
            .populate({
                path: "doctorId",
                populate: {
                    path: "userId",
                    select: "name email"
                }
            })
            .populate("appointmentId", "appointmentDate startTime")
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: prescriptions.length,
            prescriptions
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// 6. Protected Prescription File Access
const getPrescriptionFile = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid prescription ID"
            });
        }

        const prescription = await Prescription.findById(id);

        if (!prescription || !prescription.file) {
            return res.status(404).json({
                success: false,
                message: "Prescription file not found"
            });
        }

        let authorized = false;

        if (req.user.role === "admin") {
            authorized = true;
        }

        if (
            req.user.role === "patient" &&
            prescription.patientId.toString() === req.user.id &&
            prescription.status === "approved"
        ) {
            authorized = true;
        }

        if (req.user.role === "doctor") {
            const doctor = await Doctor.findOne({
                userId: req.user.id
            });

            authorized = !!doctor &&
                prescription.doctorId.toString() === doctor._id.toString();
        }

        if (!authorized) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to access this file"
            });
        }

        const filePath = path.join(privateDirectory, path.basename(prescription.file));

        if (!fs.existsSync(filePath)) {
            return res.status(404).json({
                success: false,
                message: "File does not exist on server"
            });
        }

        const extension = path.extname(filePath).toLowerCase();

        const contentTypes = {
            ".jpg": "image/jpeg",
            ".jpeg": "image/jpeg",
            ".png": "image/png",
            ".pdf": "application/pdf"
        };

        res.setHeader(
            "Content-Type",
            contentTypes[extension] || "application/octet-stream"
        );

        res.setHeader("Content-Disposition", "inline");

        res.sendFile(filePath);

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


module.exports = {
    createPrescription,
    getDoctorPrescriptions,
    getAllPrescriptions,
    reviewPrescription,
    getMyPrescriptions,
    getPrescriptionFile
};
