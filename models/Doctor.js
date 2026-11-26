const mongoose = require("mongoose");

const doctorSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            required : true,
            unique : true,
            ref: "User"
        },
        department: {
            type: mongoose.Schema.Types.ObjectId,
            required: true,
            ref: "Department"
        },
        specialization: {
            type: String,
            required: true,

        },
        qualification: {
            type: String,
            required: true
        },
        experience:{
            type : Number,
            required: true
        },
        consultingFee:{
            type: Number,
            required: true
        },
        bio:{
            type: String
        },
        profileImage:{
            type: String
        },
    
        isAvailable:{
            type: Boolean,
            default: true
        }
    },
    {
        timestamps : true
    }
);

module.exports = mongoose.model("Doctor",doctorSchema);