
const mongoose = require("mongoose");
const Fee = require("../models/Fee");
const Appointment = require("../models/Appointment");
const path = require("path");
const fs = require("fs");

const privateDirectory = path.join(__dirname, "../private_uploads");

// 1. Admin creates a general fee or appointment bill
const createFee = async (req, res) => {
    try {
        const {
            type = "general",
            appointmentId,
            submissionType,
            category,
            amount,
            description
        } = req.body;

        if (!["general", "appointment"].includes(type)) {
            return res.status(400).json({
                success: false,
                message: "Invalid fee type"
            });
        }

        if (!["manual", "image"].includes(submissionType)) {
            return res.status(400).json({
                success: false,
                message: "Valid submission type is required"
            });
        }

        // Validate amount when provided
        if (
            amount !== undefined &&
            amount !== "" &&
            (!Number.isFinite(Number(amount)) || Number(amount) < 0)
        ) {
            return res.status(400).json({
                success: false,
                message: "Amount must be a valid non-negative number"
            });
        }

        let appointment = null;

        // Appointment bill validation
        if (type === "appointment") {
            if (!appointmentId || !mongoose.Types.ObjectId.isValid(appointmentId)) {
                return res.status(400).json({
                    success: false,
                    message: "Valid appointment ID is required"
                });
            }

            appointment = await Appointment.findById(appointmentId);

            if (!appointment) {
                return res.status(404).json({
                    success: false,
                    message: "Appointment not found"
                });
            }

            if (appointment.status !== "completed") {
                return res.status(400).json({
                    success: false,
                    message: "Bills can only be created for completed appointments"
                });
            }

            if (!category || amount === undefined || amount === "") {
                return res.status(400).json({
                    success: false,
                    message: "Category and bill amount are required"
                });
            }
        }

        // Existing general fee validation
        if (type === "general" && submissionType === "manual") {
            if (!category || amount === undefined || amount === "") {
                return res.status(400).json({
                    success: false,
                    message: "Category and amount are required"
                });
            }
        }

        if (submissionType === "image" && !req.file) {
            return res.status(400).json({
                success: false,
                message: "Please upload a fee document"
            });
        }

        const fee = await Fee.create({
            type,
            appointmentId: appointment ? appointment._id : null,
            patientId: appointment ? appointment.patientId : null,
            doctorId: appointment ? appointment.doctorId : null,
            submissionType,
            category: category || "",
            amount: amount !== undefined && amount !== "" ? Number(amount) : null,
            description: description || "",
            file: req.file ? req.file.filename : null,
            status: "draft",
            createdBy: req.user.id
        });

        return res.status(201).json({
            success: true,
            message: type === "appointment"
                ? "Appointment bill created successfully as draft"
                : "Fee created successfully as draft",
            data: fee
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// 2. Admin views all fees and bills
const getAllFees = async (req, res) => {
    try {
        const fees = await Fee.find()
            .populate("patientId", "name email")
            // .populate("doctorId")
            .populate({
                path: "doctorId",
                populate: {
                    path: "userId",
                    select: "name"
                }
            })
            .populate("appointmentId", "appointmentDate startTime endTime reason status")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: fees.length,
            data: fees
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// 3. Admin gets completed appointments for bill creation
const getCompletedAppointments = async (req, res) => {
    try {
        const appointments = await Appointment.find({
            status: "completed"
        })
            .populate("patientId", "name email")
            .populate({
                path: "doctorId",
                populate: {
                    path: "userId",
                    select: "name"
                }
            })
            .sort({ appointmentDate: -1 });

        return res.status(200).json({
            success: true,
            count: appointments.length,
            data: appointments
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// 4. Admin publishes a fee or bill
const publishFee = async (req, res) => {
    try {
        const fee = await Fee.findById(req.params.id);

        if (!fee) {
            return res.status(404).json({
                success: false,
                message: "Fee not found"
            });
        }

        if (fee.status === "published") {
            return res.status(400).json({
                success: false,
                message: "Fee is already published"
            });
        }

        fee.status = "published";
        fee.publishedAt = new Date();

        await fee.save();

        return res.status(200).json({
            success: true,
            message: "Fee published successfully",
            data: fee
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// 5. Admin unpublishes a fee or bill
const unpublishFee = async (req, res) => {
    try {
        const fee = await Fee.findById(req.params.id);

        if (!fee) {
            return res.status(404).json({
                success: false,
                message: "Fee not found"
            });
        }

        if (fee.status !== "published") {
            return res.status(400).json({
                success: false,
                message: "Only published fees can be unpublished"
            });
        }

        fee.status = "unpublished";

        await fee.save();

        return res.status(200).json({
            success: true,
            message: "Fee unpublished successfully",
            data: fee
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// 6. Patient views published general fees only
const getPublishedFees = async (req, res) => {
    try {
        const fees = await Fee.find({
            status: "published",
            $or: [
                { type: "general" },
                { type: { $exists: false } }
            ]
        }).sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: fees.length,
            data: fees
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// 7. Patient views their own published appointment bills
const getPatientBills = async (req, res) => {
    try {
        const bills = await Fee.find({
            type: "appointment",
            patientId: req.user.id,
            status: "published"
        })
            .populate(
                "appointmentId",
                "appointmentDate startTime endTime reason"
            )
            .populate({
                path: "doctorId",
                populate: {
                    path: "userId",
                    select: "name"
                }
            })
            .sort({ publishedAt: -1 });

        return res.status(200).json({
            success: true,
            count: bills.length,
            data: bills
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// 8. Secure fee document access
const getFeeFile = async (req, res) => {
    try {
        const fee = await Fee.findById(req.params.id);

        if (!fee || !fee.file) {
            return res.status(404).json({
                success: false,
                message: "Fee document not found"
            });
        }

        const role = req.user.role;

        if (role === "patient") {
            if (fee.status !== "published") {
                return res.status(403).json({
                    success: false,
                    message: "This fee document is not available"
                });
            }

            // Appointment bills can only be accessed by their patient
            if (
                fee.type === "appointment" &&
                String(fee.patientId) !== String(req.user.id)
            ) {
                return res.status(403).json({
                    success: false,
                    message: "You are not authorized to access this bill"
                });
            }
        }

        if (role !== "admin" && role !== "patient") {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to access this file"
            });
        }

        const filePath = path.join(
            privateDirectory,
            path.basename(fee.file)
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
    createFee,
    getAllFees,
    getCompletedAppointments,
    publishFee,
    unpublishFee,
    getPublishedFees,
    getPatientBills,
    getFeeFile
};
