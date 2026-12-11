
const User = require("../models/user");
const PendingUser = require("../models/PendingUser");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const sendOTPEmail = require("../config/mailer");

const generateOTP = () => {
  return crypto.randomInt(100000, 1000000).toString();
};

const hashOTP = (otp) => {
  return crypto
    .createHmac("sha256", process.env.OTP_SECRET)
    .update(otp)
    .digest("hex");
};

// Register User - Send OTP
exports.registerUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "All fields are required",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters",
      });
    }

    const existingUser = await User.findOne({ email: normalizedEmail });

    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: "User already exists",
      });
    }

    if (!process.env.OTP_SECRET) {
      throw new Error("OTP_SECRET is not configured");
    }

    const otp = generateOTP();
    const otpHash = hashOTP(otp);
    const hashedPassword = await bcrypt.hash(password, 10);

    await PendingUser.findOneAndUpdate(
      { email: normalizedEmail },
      {
        name: name.trim(),
        email: normalizedEmail,
        password: hashedPassword,
        otpHash,
        otpExpiresAt: new Date(Date.now() + 5 * 60 * 1000),
      },
      { upsert: true, new: true, runValidators: true }
    );

    try {
      await sendOTPEmail(normalizedEmail, otp);
    } catch (emailError) {
      await PendingUser.deleteOne({ email: normalizedEmail });
      throw emailError;
    }

    return res.status(200).json({
      success: true,
      message: "OTP sent to your email. Please verify your account.",
    });
  } catch (error) {
    console.error("Register Error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to send OTP. Please try again.",
    });
  }
};

// Verify OTP and Create User
exports.verifyOTP = async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({
        success: false,
        message: "Email and OTP are required",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const pendingUser = await PendingUser.findOne({
      email: normalizedEmail,
    });

    if (!pendingUser) {
      return res.status(404).json({
        success: false,
        message: "Registration not found. Please register again.",
      });
    }

    if (pendingUser.otpExpiresAt.getTime() < Date.now()) {
      await PendingUser.deleteOne({ email: normalizedEmail });
      return res.status(400).json({
        success: false,
        message: "OTP expired. Please register again.",
      });
    }

    const submittedHash = hashOTP(String(otp).trim());

    const valid =
      submittedHash.length === pendingUser.otpHash.length &&
      crypto.timingSafeEqual(
        Buffer.from(submittedHash, "hex"),
        Buffer.from(pendingUser.otpHash, "hex")
      );

    if (!valid) {
      return res.status(400).json({
        success: false,
        message: "Invalid OTP",
      });
    }

    const existingUser = await User.findOne({ email: normalizedEmail });

    if (existingUser) {
      await PendingUser.deleteOne({ email: normalizedEmail });
      return res.status(400).json({
        success: false,
        message: "User already exists",
      });
    }

    const user = await User.create({
      name: pendingUser.name,
      email: pendingUser.email,
      password: pendingUser.password,
    });

    await PendingUser.deleteOne({ email: normalizedEmail });

    return res.status(201).json({
      success: true,
      message: "Email verified and registration successful",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        profileImage: user.profileImage,
      },
    });
  } catch (error) {
    console.error("OTP Verification Error:", error);
    return res.status(500).json({
      success: false,
      message: "OTP verification failed",
    });
  }
};

// Resend OTP
exports.resendOTP = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: "Email is required",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const pendingUser = await PendingUser.findOne({
      email: normalizedEmail,
    });

    if (!pendingUser) {
      return res.status(404).json({
        success: false,
        message: "Registration not found. Please register again.",
      });
    }

    const otp = generateOTP();
    pendingUser.otpHash = hashOTP(otp);
    pendingUser.otpExpiresAt = new Date(Date.now() + 5 * 60 * 1000);

    await pendingUser.save();
    await sendOTPEmail(normalizedEmail, otp);

    return res.status(200).json({
      success: true,
      message: "New OTP sent successfully",
    });
  } catch (error) {
    console.error("Resend OTP Error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to resend OTP",
    });
  }
};

// Login User
exports.loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase(),
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (!user.password) {
      return res.status(400).json({
        success: false,
        message: "This account uses Google sign-in. Please continue with Google.",
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid Email or Password",
      });
    }

    const token = jwt.sign(
      { id: user._id },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    return res.status(200).json({
      success: true,
      message: "Login Successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        profileImage: user.profileImage,
      },
    });
  } catch (error) {
    console.error("Login Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

// Google Sign-In
exports.googleLogin = async (req, res) => {
  try {
    const { credential } = req.body || {};

    if (!credential || !process.env.GOOGLE_CLIENT_ID) {
      return res.status(400).json({
        success: false,
        message: "Google sign-in is not configured.",
      });
    }

    const verifyResponse = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`
    );

    if (!verifyResponse.ok) {
      return res.status(401).json({
        success: false,
        message: "Google credential is invalid or expired.",
      });
    }

    const payload = await verifyResponse.json();

    if (
      payload.aud !== process.env.GOOGLE_CLIENT_ID ||
      !payload.email ||
      payload.email_verified !== "true"
    ) {
      return res.status(401).json({
        success: false,
        message: "Google account email could not be verified.",
      });
    }

    const email = payload.email.toLowerCase();
    let user = await User.findOne({ email });

    if (!user) {
      user = await User.create({
        name: payload.name || email.split("@")[0],
        email,
        googleId: payload.sub,
        authProvider: "google",
        profileImage: payload.picture || "",
      });
    } else {
      const updates = {};

      if (!user.googleId) updates.googleId = payload.sub;
      if (user.authProvider !== "google") updates.authProvider = "google";
      if (!user.profileImage && payload.picture) {
        updates.profileImage = payload.picture;
      }

      if (Object.keys(updates).length) {
        Object.assign(user, updates);
        await user.save();
      }
    }

    const token = jwt.sign(
      { id: user._id },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    return res.status(200).json({
      success: true,
      message: "Google login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        profileImage: user.profileImage,
      },
    });
  } catch (error) {
    console.error("Google Login Error:", error.message);
    return res.status(401).json({
      success: false,
      message: "Google sign-in failed. Please try again.",
    });
  }
};
