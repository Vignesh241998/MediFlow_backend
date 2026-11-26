
const express = require("express");
const cors = require("cors");
const dns = require("dns");
const path = require("path");

require("dotenv").config();

// DNS configuration for MongoDB Atlas
dns.setServers([
    "8.8.8.8",
    "1.1.1.1"
]);

// Database connection
const connectDB = require("./config/db");

// Routes
const authRoutes = require("./routes/authRoutes");
const doctorRoutes = require("./routes/doctorRoutes");
const appointmentRoutes = require("./routes/appointmentRoutes");
const availabilityRoutes = require("./routes/availabilityRoutes");
const departmentRoutes = require("./routes/departmentRoutes");
const pharmacyRoutes = require("./routes/pharmacyRoutes");
const medicalReportRoutes = require("./routes/medicalReportRoutes");
const feeRoutes = require("./routes/feeRoutes");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/doctors", doctorRoutes);
app.use("/api/appointments", appointmentRoutes);
app.use("/api/availability", availabilityRoutes);
app.use("/api/departments", departmentRoutes);
app.use("/api/pharmacy", pharmacyRoutes);
app.use("/api/medical-reports", medicalReportRoutes);
app.use("/api/fees", feeRoutes);

// Home route
app.get("/", (req, res) => {
    res.send("MediFlow API is running");
});

// Server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    connectDB();
});
