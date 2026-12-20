const UserModel = require("../models/userModel");
const { tokenModel } = require("../models/tokenModel");
const crypto = require("crypto");
const emailSender = require("../utils/emailSender");
const bcrypt = require("bcrypt");
const saltRounds = 10;
const jwt = require("jsonwebtoken")

exports.registerUser = async (req, res) => {
  const { username, email, password } = req.body;
  const allowedRegistrationRoles = ["Student", "Teacher"];
  let role = "Student";
  if (req.body.role !== undefined) {
    if (!allowedRegistrationRoles.includes(req.body.role)) {
      return res.status(400).json({ message: "Invalid role" });
    }
    role = req.body.role;
  }

  let qualificationDetails = "";
  if (req.body.qualificationDetails !== undefined) {
    qualificationDetails = req.body.qualificationDetails;
  } else if (req.body.qualification !== undefined) {
    if (req.body.qualification.details !== undefined) {
      qualificationDetails = req.body.qualification.details;
    }
  }

  let qualificationDocumentUrl = "";
  if (req.body.qualificationDocumentUrl !== undefined) {
    qualificationDocumentUrl = req.body.qualificationDocumentUrl;
  } else if (req.body.qualification !== undefined) {
    if (req.body.qualification.documentUrl !== undefined) {
      qualificationDocumentUrl = req.body.qualification.documentUrl;
    }
  }

  if (role === "Teacher") {
    if (!qualificationDetails) {
      return res.status(400).json({ message: "Qualification details are required for teachers" });
    }
    if (!qualificationDocumentUrl) {
      return res.status(400).json({ message: "Qualification document URL is required for teachers" });
    }
  }

  let userToRegister = await UserModel.findOne({ username });
  if (userToRegister) {
    return res.status(400).json({ message: "Username already exists" });
  }

  userToRegister = await UserModel.findOne({ email });
  if (userToRegister) {
    return res.status(400).json({ message: "Email already exists" });
  }

  const salt = await bcrypt.genSalt(saltRounds);
  const hashedPassword = await bcrypt.hash(password, salt);

  let userData = {
    username,
    email,
    password: hashedPassword,
    role,
  };
  if (role === "Teacher") {
    userData.qualification = {
      details: qualificationDetails,
      documentUrl: qualificationDocumentUrl
    };
    userData.teacherApprovalStatus = "Pending";
  }

  userToRegister = await UserModel.create(userData);
  if (!userToRegister) {
    return res.status(400).json({ message: "User registration failed" });
  }

  let tokenToSend = await tokenModel.create({
    userId: userToRegister._id,
    token: crypto.randomBytes(32).toString("hex"),
  });
  if (!tokenToSend) {
    return res.status(400).json({ message: "Token generation failed" });
  }

  let port = 5000;
  if (process.env.PORT !== undefined) {
    port = process.env.PORT;
  }
  const URL = `http://localhost:${port}/api/verify/${tokenToSend.token}`;
  emailSender({
    from: "noreply@gmail.com",
    to: userToRegister.email,
    subject: "Verify your email",
    text: `Click on the link to verify your email ${URL}`,
    html: `<a href="${URL}">Click here to verify your email</a>`,
  });

  res.json({
    user: userToRegister,
    success: true,
    message: "User registered successfully",
  });
};

exports.verifyEmail = async (req, res) => {
  let tokenToVerify = await tokenModel.findOne({ token: req.params.token });
  if (!tokenToVerify) {
    return res.status(400).json({ error: "Token not found" });
  }

  let userToVerify = await UserModel.findById(tokenToVerify.userId);
  if (!userToVerify) {
    return res.status(400).json({ error: "User not found" });
  }

  if (userToVerify.isVerified) {
    return res.status(400).json({ error: "User already verified" });
  }

  userToVerify.isVerified = true;
  userToVerify = await userToVerify.save();

  if (!userToVerify) {
    return res.status(400).json({ error: "Failed to verify.Try again" });
  }

  return res.json({
    success: true,
    message: "Email verified successfully",
    user: {
      id: userToVerify._id,
      email: userToVerify.email,
      isVerified: userToVerify.isVerified,
    },
  });
};

exports.resendEmail = async (req, res) => {
  let userToVerify = await UserModel.findOne({ email: req.body.email });
  if (!userToVerify) {
    return res.status(400).json({ error: "Something went wrong" });
  }
  if (userToVerify.isVerified) {
    return res.status(400).json({ error: "User already exists" });
  }

  let tokenToSend = await tokenModel.create({
    userId: userToVerify._id,
    token: crypto.randomBytes(32).toString("hex"),
  });
  if (!tokenToSend) {
    return res.status(400).json({ message: "Token generation failed" });
  }
  let port = 5000;
  if (process.env.PORT !== undefined) {
    port = process.env.PORT;
  }
  const URL = `http://localhost:${port}/verify/${tokenToSend.token}`;
  emailSender({
    from: "noreply@gmail.com",
    to: userToVerify.email,
    subject: "Verify your email",
    text: `Click on the link to verify your email ${URL}`,
    html: `<a href="${URL}">Click here to verify your email</a>`,
  });
  res.send({ message: "Verification sent successfull" });
};

exports.forgotPassword = async (req, res) => {
  let user = await UserModel.findOne({ email: req.body.email });
  if (!user) {
    return res.status(400).json({ error: "Email not Registered" });
  }

  let tokenToSend = await tokenModel.create({
    userId: user._id,
    token: crypto.randomBytes(24).toString("hex"),
  });
  if (!tokenToSend) {
    return res.status(400).json({ error: "Something went wrong try again!!!" });
  }

  let port = 5000;
  if (process.env.PORT !== undefined) {
    port = process.env.PORT;
  }
  const URL = `http://localhost:${port}/resetpassword/${tokenToSend.token}`;
  await emailSender({
    from: "noreply@gmail.com",
    to: req.body.email,
    subject: "Reset password",
    text: `Click on the link to verify your email ${URL}`,
    html: `<a href="${URL}">Reset password</a>`,
  });

  return res.json({
    success: true,
    message: "Password reset email sent",
  });
};

exports.resetPassword = async(req,res) =>{
  let token = await tokenModel.findOne({token: req.params.token})
  if(!token){
    return res.status(400).json({error:"Something went wrong"})
  }

  let user = await UserModel.findById(token.userId)
  if(!user){
    return res.status(400).json({error: "User not found"})
  }

  let salt = await bcrypt.genSalt(saltRounds)
  let hashedPassword = await bcrypt.hash(req.body.password, salt)

  user.password = hashedPassword
  user = await user.save()
  if(!user){
    return res.status(400).json({error:"Something went wrong try again"})
  }

  res.send({success:"true",message:"Password has been reset"})
}

exports.loginUser = async(req,res) => {
  let {email , password} = req.body

  let userToLogin = await UserModel.findOne({email})
  if(!userToLogin){
    return res.status(400).json({error:"Email not registered"})
  }

  let passwordMatch = await bcrypt.compare(password,userToLogin.password)
  if(!passwordMatch){
    return res.status(400).json({error:"Invalid password"})
  }

  if(!userToLogin.isVerified){
    return res.status(400).json({error:"User not Verified"})
  }
  if (userToLogin.role === "Teacher") {
    if (userToLogin.teacherApprovalStatus !== "Approved") {
      return res.status(403).json({
        error:"Teacher qualification is awaiting admin approval",
        teacherApprovalStatus: userToLogin.teacherApprovalStatus
      })
    }
  }

  let token = jwt.sign({
    _id : userToLogin._id,
    role : userToLogin.role
  }, process.env.JWT_SECRET, {
    expiresIn: "1h"
  });

  const loginResponse = {
    success:true,
    message:"Login successful",
    token,
    role: userToLogin.role
  };
  if (userToLogin.role === "Teacher") {
    loginResponse.teacherApprovalStatus = userToLogin.teacherApprovalStatus;
  }

  res.send(loginResponse)
}

exports.getUserDetail = async(req,res) => {
  let user = await UserModel.findById(req.params.id)
  if(!user){
    return res.status(400).json({error:"User not found"})
  }
  res.send({success:true, message:"User found", user})
}

exports.getAllUsers = async(req,res) =>{
  let users = await UserModel.find()
  if(!users){
    return res.status(400).json({error:"No users found"})
  }
  res.send({success:true, message:"Users found", users})
}

exports.updateUser = async(req,res) => {
  if (Object.prototype.hasOwnProperty.call(req.body, "role")) {
    return res.status(403).json({error:"Roles can only be changed through admin approval"});
  }

  let user = await UserModel.findByIdAndUpdate(req.params.id,{
    username : req.body.username,
    email : req.body.email,
    password : req.body.password
  }, { new: true })
  if(!user){
    return res.status(400).json({error:"User not found"})
  }
  res.send({success:true, message:"User updated", user})
}

exports.deleteUser = async(req,res) => {
  let user = await UserModel.findByIdAndDelete(req.params.id)
  if(!user){
    return res.status(400).json({error:"User not found"})
  }
  res.send({success:true, message:"User deleted"})
}

exports.getPendingTeachers = async(req,res) => {
  const teachers = await UserModel.find({
    role: "Teacher",
    teacherApprovalStatus: "Pending"
  }).select("-password");

  res.send({
    success: true,
    message: "Pending teacher qualifications found",
    users: teachers
  });
}

exports.approveTeacher = async(req,res) => {
  const teacher = await UserModel.findOne({
    _id: req.params.id,
    role: "Teacher"
  });
  if(!teacher){
    return res.status(404).json({error:"Teacher not found"})
  }

  teacher.teacherApprovalStatus = "Approved";
  teacher.approvedAt = new Date();
  await teacher.save();

  res.send({
    success: true,
    message: "Teacher qualification approved",
    user: teacher
  });
}

exports.rejectTeacher = async(req,res) => {
  const teacher = await UserModel.findOne({
    _id: req.params.id,
    role: "Teacher"
  });
  if(!teacher){
    return res.status(404).json({error:"Teacher not found"})
  }

  teacher.teacherApprovalStatus = "Rejected";
  teacher.approvedAt = new Date();
  await teacher.save();

  res.send({
    success: true,
    message: "Teacher qualification rejected",
    user: teacher
  });
}