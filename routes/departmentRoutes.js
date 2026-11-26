
const express = require("express");
const router = express.Router();

const {
    getAllDepartments,
    addDepartment,
    updateDepartment,
    deleteDepartment
} = require("../controllers/departmentController");

const { protect, authorize } = require("../middleware/authMiddleware");
const upload = require("../middleware/upload");

// Public: Get all departments
router.get("/", getAllDepartments);

// Admin only
router.post(
    "/",
    protect,
    authorize("admin"),
    upload.single("image"),
    addDepartment
);

router.put(
    "/:id",
    protect,
    authorize("admin"),
    upload.single("image"),
    updateDepartment
);

router.delete("/:id", protect, authorize("admin"), deleteDepartment);

module.exports = router;
