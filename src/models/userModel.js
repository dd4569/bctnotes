const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
    username : {
        type : String,
        required : true,
        trim : true
    },
    email : {
        type : String,
        required : true,
        trim : true
    },
    password : {
        type : String,
        required : true,
        trim : true
    },
    isVerified : {
        type : Boolean,
        default : false
    },
    isAdmin : {
        type : Boolean,
        default : false
    },
    role : {
        type : String,
        enum : ['Student','Admin','Teacher'],
        default : 'Student'
    },
    qualification : {
        details : {
            type : String,
            trim : true
        },
        documentUrl : {
            type : String,
            trim : true
        }
    },
    teacherApprovalStatus : {
        type : String,
        enum : ['Pending','Approved','Rejected'],
        default : undefined
    },
    approvedAt : {
        type : Date,
        default : null
    },
},{ timestamps : true });

module.exports = mongoose.model("User",userSchema)