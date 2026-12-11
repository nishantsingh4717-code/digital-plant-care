
const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

const sendOTPEmail = async (email, otp) => {
  await transporter.sendMail({
    from: `"Smart AI Plant Care" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: "Verify Your Smart Plant Care Account",
    html: `
      <div style="font-family: Arial; padding: 20px;">
        <h2>🌱 Smart AI Plant Care</h2>
        <p>Your email verification OTP is:</p>
        <h1 style="letter-spacing: 8px;">${otp}</h1>
        <p>This OTP is valid for 5 minutes.</p>
        <p>Please do not share this OTP with anyone.</p>
      </div>
    `,
  });
};

module.exports = sendOTPEmail;
