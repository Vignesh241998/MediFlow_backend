
const Department = require("../models/Department");
const fs = require("fs");
const path = require("path");

// Get All Departments
const getAllDepartments = async (req, res) => {
    try {
        const departments = await Department.find()
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: departments.length,
            departments
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Add Department
const addDepartment = async (req, res) => {
    try {
        const { name, description } = req.body;

        if (!name || !name.trim()) {
            if (req.file) fs.unlinkSync(req.file.path);

            return res.status(400).json({
                success: false,
                message: "Department name is required"
            });
        }

        const existing = await Department.findOne({
            name: name.trim()
        });

        if (existing) {
            if (req.file) fs.unlinkSync(req.file.path);

            return res.status(409).json({
                success: false,
                message: "Department already exists"
            });
        }

        const department = await Department.create({
            name: name.trim(),
            description,
            image: req.file ? `/uploads/${req.file.filename}` : ""
        });

        res.status(201).json({
            success: true,
            message: "Department added successfully",
            department
        });

    } catch (error) {
        if (req.file && fs.existsSync(req.file.path)) {
            fs.unlinkSync(req.file.path);
        }

        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Update Department
const updateDepartment = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, description } = req.body;

        const department = await Department.findById(id);

        if (!department) {
            if (req.file) fs.unlinkSync(req.file.path);

            return res.status(404).json({
                success: false,
                message: "Department not found"
            });
        }

        if (name !== undefined) {
            if (!name.trim()) {
                if (req.file) fs.unlinkSync(req.file.path);

                return res.status(400).json({
                    success: false,
                    message: "Department name is required"
                });
            }

            const existing = await Department.findOne({
                name: name.trim(),
                _id: { $ne: id }
            });

            if (existing) {
                if (req.file) fs.unlinkSync(req.file.path);

                return res.status(409).json({
                    success: false,
                    message: "Department name already exists"
                });
            }

            department.name = name.trim();
        }

        if (description !== undefined) {
            department.description = description;
        }

        if (req.file) {
            // Delete old image if it exists
            if (department.image) {
                const oldImagePath = path.join(
                    __dirname,
                    "..",
                    department.image.replace(/^\/+/, "")
                );

                if (fs.existsSync(oldImagePath)) {
                    fs.unlinkSync(oldImagePath);
                }
            }

            department.image = `/uploads/${req.file.filename}`;
        }

        await department.save();

        res.status(200).json({
            success: true,
            message: "Department updated successfully",
            department
        });

    } catch (error) {
        if (req.file && fs.existsSync(req.file.path)) {
            fs.unlinkSync(req.file.path);
        }

        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Delete Department (Soft Delete)
const deleteDepartment = async (req, res) => {
    try {
        const department = await Department.findById(req.params.id);

        if (!department) {
            return res.status(404).json({
                success: false,
                message: "Department not found"
            });
        }

        department.isActive = false;
        await department.save();

        res.status(200).json({
            success: true,
            message: "Department deleted successfully"
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

module.exports = {
    getAllDepartments,
    addDepartment,
    updateDepartment,
    deleteDepartment
};
