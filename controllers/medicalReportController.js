
const MedicalReport = require("../models/MedicalReport");
const Appointment = require("../models/Appointment");
const Doctor = require("../models/Doctor");

const path = require("path");
const fs = require("fs");

const privateDirectory = path.join(__dirname, "../private_uploads");

// 1. Doctor submits a medical report
const createMedicalReport = async (req, res) => {
    try {
        const { appointmentId, submissionType, title, observations, recommendations } = req.body;

        if (!appointmentId || !submissionType || !title) {
            return res.status(400).json({
                success: false,
                message: "Appointment ID, submission type and title are required"
            });
        }

        if (!["manual", "image"].includes(submissionType)) {
            return res.status(400).json({
                success: false,
                message: "Invalid submission type"
            });
        }

        const doctor = await Doctor.findOne({ userId: req.user.id });

        if (!doctor) {
            return res.status(404).json({
                success: false,
                message: "Doctor profile not found"
            });
        }

        const appointment = await Appointment.findOne({
            _id: appointmentId,
            doctorId: doctor._id,
            status: "completed"
        });

        if (!appointment) {
            return res.status(404).json({
                success: false,
                message: "Completed appointment not found"
            });
        }

        if (submissionType === "manual" && !observations && !recommendations) {
            return res.status(400).json({
                success: false,
                message: "Please provide observations or recommendations"
            });
        }

        if (submissionType === "image" && !req.file) {
            return res.status(400).json({
                success: false,
                message: "Please upload a report file"
            });
        }

        const report = await MedicalReport.create({
            appointmentId,
            patientId: appointment.patientId,
            doctorId: doctor._id,
            submissionType,
            title,
            observations: observations || "",
            recommendations: recommendations || "",
            file: req.file ? req.file.filename : null,
            status: "pending"
        });

        return res.status(201).json({
            success: true,
            message: "Medical report submitted successfully. Waiting for admin approval.",
            data: report
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// 2. Doctor views their submitted reports
const getDoctorReports = async (req, res) => {
    try {
        const doctor = await Doctor.findOne({ userId: req.user.id });

        if (!doctor) {
            return res.status(404).json({
                success: false,
                message: "Doctor profile not found"
            });
        }

        const reports = await MedicalReport.find({
            doctorId: doctor._id
        }).sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: reports.length,
            data: reports
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// 3. Admin views all medical reports
const getAllReports = async (req, res) => {
    try {
        const reports = await MedicalReport.find()
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: reports.length,
            data: reports
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// 4. Admin approves or rejects a medical report
const reviewMedicalReport = async (req, res) => {
    try {
        const { status, rejectionReason } = req.body;

        if (!["approved", "rejected"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Status must be approved or rejected"
            });
        }

        if (status === "rejected" && !rejectionReason) {
            return res.status(400).json({
                success: false,
                message: "Rejection reason is required"
            });
        }

        const report = await MedicalReport.findOne({
            _id: req.params.id,
            status: "pending"
        });

        if (!report) {
            return res.status(404).json({
                success: false,
                message: "Pending medical report not found"
            });
        }

        report.status = status;
        report.adminId = req.user.id;
        report.reviewedAt = new Date();
        report.rejectionReason = status === "rejected" ? rejectionReason : "";

        await report.save();

        return res.status(200).json({
            success: true,
            message: `Medical report ${status} successfully`,
            data: report
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// 5. Patient views only approved medical reports
const getPatientReports = async (req, res) => {
    try {
        const reports = await MedicalReport.find({
            patientId: req.user.id,
            status: "approved"
        }).sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: reports.length,
            data: reports
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// 6. Secure medical report file access
const getReportFile = async (req, res) => {
    try {
        const report = await MedicalReport.findById(req.params.id);

        if (!report || !report.file) {
            return res.status(404).json({
                success: false,
                message: "Report file not found"
            });
        }

        const userId = req.user.id;
        const role = req.user.role;

        if (role === "patient") {
            if (
                report.patientId.toString() !== userId ||
                report.status !== "approved"
            ) {
                return res.status(403).json({
                    success: false,
                    message: "You are not authorized to access this file"
                });
            }
        } else if (role === "doctor") {
            const doctor = await Doctor.findOne({ userId });

            if (!doctor || report.doctorId.toString() !== doctor._id.toString()) {
                return res.status(403).json({
                    success: false,
                    message: "You are not authorized to access this file"
                });
            }
        } else if (role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to access this file"
            });
        }

        const filePath = path.join(
            privateDirectory,
            path.basename(report.file)
        );

        if (!fs.existsSync(filePath)) {
            return res.status(404).json({
                success: false,
                message: "File not found on server"
            });
        }

        return res.sendFile(filePath);

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


module.exports = {
    createMedicalReport,
    getDoctorReports,
    getAllReports,
    reviewMedicalReport,
    getPatientReports,
    getReportFile
};
