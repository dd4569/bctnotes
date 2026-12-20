const mogoose = require("mongoose");

const { ObjectId } = mogoose.Schema

const tokenSchema = new mogoose.Schema({
    userId : {
        type : ObjectId,
        required : true,
        ref: "User"
    },
    token : {
        type : String,
        required : true
    },
    createdAt : {
        type : Date,
        default : Date.now,
        expires : 3600
    }
})

exports.tokenModel = mogoose.model("Token",tokenSchema)