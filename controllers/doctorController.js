
const Doctor = require("../models/Doctor");
const User = require("../models/User");
const Department = require("../models/Department");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");

// Add Doctor (Admin)
const addDoctor = async (req, res) => {
    let newUser;

    try {
        const {
            name,
            email,
            password,
            phone,
            departmentId,
            specialization,
            qualification,
            experience,
            consultingFee,
            bio,
            profileImage
        } = req.body;

        // Validate required fields
        if (
            !name || !email || !password ||
            !departmentId || !specialization ||
            !qualification || experience == null ||
            consultingFee == null
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide all required fields"
            });
        }

        // Validate Department ID
        if (!mongoose.Types.ObjectId.isValid(departmentId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid department ID"
            });
        }

        // Check existing email
        const existingUser = await User.findOne({
            email: email.toLowerCase()
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "Email already registered"
            });
        }

        // Check Department
        const department = await Department.findOne({
            _id: departmentId,
            isActive: true
        });

        if (!department) {
            return res.status(404).json({
                success: false,
                message: "Department not found"
            });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Create Doctor User Account
        newUser = await User.create({
            name,
            email: email.toLowerCase(),
            password: hashedPassword,
            phone,
            role: "doctor"
        });

        // Create Doctor Profile
        const doctor = await Doctor.create({
            userId: newUser._id,
            department: departmentId,
            specialization,
            qualification,
            experience,
            consultingFee,
            bio,
            profileImage
        });

        res.status(201).json({
            success: true,
            message: "Doctor added successfully",
            doctor
        });

    } catch (error) {
        // Rollback User if Doctor creation fails
        if (newUser) {
            await User.findByIdAndDelete(newUser._id);
        }

        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// Get All Doctors (Public)
const getAllDoctors = async (req, res) => {
    try {
        const doctors = await Doctor.find({
            isAvailable: true
        })
            .populate({
                path: "userId",
                select: "name email phone isActive",
                match: { isActive: true }
            })
            .populate("department", "name description");

        const activeDoctors = doctors.filter(
            doctor => doctor.userId && doctor.department
        );

        res.status(200).json({
            success: true,
            count: activeDoctors.length,
            doctors: activeDoctors
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// Get Doctor By ID (Public)
const getDoctorById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid doctor ID"
            });
        }

        const doctor = await Doctor.findOne({
            _id: id,
            isAvailable: true
        })
            .populate({
                path: "userId",
                select: "name email phone isActive",
                match: { isActive: true }
            })
            .populate("department", "name description");

        if (!doctor || !doctor.userId || !doctor.department) {
            return res.status(404).json({
                success: false,
                message: "Doctor not found"
            });
        }

        res.status(200).json({
            success: true,
            doctor
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// Update Doctor (Admin)
const updateDoctor = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid doctor ID"
            });
        }

        const doctor = await Doctor.findById(id);

        if (!doctor) {
            return res.status(404).json({
                success: false,
                message: "Doctor not found"
            });
        }

        const {
            name,
            email,
            password,
            phone,
            departmentId,
            specialization,
            qualification,
            experience,
            consultingFee,
            bio,
            profileImage
        } = req.body;

        // Find User Account
        const user = await User.findById(doctor.userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "Doctor account not found"
            });
        }

        // Update User Details
        if (email && email.toLowerCase() !== user.email) {
            const existingUser = await User.findOne({
                email: email.toLowerCase()
            });

            if (existingUser) {
                return res.status(409).json({
                    success: false,
                    message: "Email already registered"
                });
            }

            user.email = email.toLowerCase();
        }

        if (name !== undefined) user.name = name;
        if (phone !== undefined) user.phone = phone;

        if (password) {
            user.password = await bcrypt.hash(password, 10);
        }

        // Update Department
        if (departmentId !== undefined) {
            if (!mongoose.Types.ObjectId.isValid(departmentId)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid department ID"
                });
            }

            const department = await Department.findOne({
                _id: departmentId,
                isActive: true
            });

            if (!department) {
                return res.status(404).json({
                    success: false,
                    message: "Department not found"
                });
            }

            doctor.department = departmentId;
        }

        // Update Doctor Profile
        if (specialization !== undefined) {
            doctor.specialization = specialization;
        }

        if (qualification !== undefined) {
            doctor.qualification = qualification;
        }

        if (experience !== undefined) {
            doctor.experience = experience;
        }

        if (consultingFee !== undefined) {
            doctor.consultingFee = consultingFee;
        }

        if (bio !== undefined) {
            doctor.bio = bio;
        }

        if (profileImage !== undefined) {
            doctor.profileImage = profileImage;
        }

        await user.save();
        await doctor.save();

        res.status(200).json({
            success: true,
            message: "Doctor updated successfully",
            doctor
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// Delete Doctor (Admin) - Soft Delete
const deleteDoctor = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid doctor ID"
            });
        }

        const doctor = await Doctor.findById(id);

        if (!doctor) {
            return res.status(404).json({
                success: false,
                message: "Doctor not found"
            });
        }

        doctor.isAvailable = false;
        await doctor.save();

        await User.findByIdAndUpdate(doctor.userId, {
            isActive: false
        });

        res.status(200).json({
            success: true,
            message: "Doctor deleted successfully"
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


module.exports = {
    addDoctor,
    getAllDoctors,
    getDoctorById,
    updateDoctor,
    deleteDoctor
};
