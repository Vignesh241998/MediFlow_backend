
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");

// Private folder for prescriptions and medical reports
const uploadDirectory = path.join(__dirname, "../private_uploads");

if (!fs.existsSync(uploadDirectory)) {
    fs.mkdirSync(uploadDirectory, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDirectory);
    },

    filename: (req, file, cb) => {
        const extension = path.extname(file.originalname).toLowerCase();
        const uniqueName = `${Date.now()}-${crypto.randomUUID()}${extension}`;

        cb(null, uniqueName);
    }
});

const fileFilter = (req, file, cb) => {
    const allowedTypes = {
        "image/jpeg": [".jpg", ".jpeg"],
        "image/png": [".png"],
        "application/pdf": [".pdf"]
    };

    const extension = path.extname(file.originalname).toLowerCase();
    const allowedExtensions = allowedTypes[file.mimetype];

    if (!allowedExtensions || !allowedExtensions.includes(extension)) {
        return cb(
            new Error("Only JPG, JPEG, PNG and PDF files are allowed"),
            false
        );
    }

    cb(null, true);
};

const privateUpload = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024
    }
});

module.exports = privateUpload;
