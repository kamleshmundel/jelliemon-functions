const functions = require("firebase-functions");
const nodemailer = require("nodemailer");
const admin = require("firebase-admin");
require("dotenv").config();

if (!admin.apps.length) admin.initializeApp();

const transporter = nodemailer.createTransport({
  host: "smtp.hostinger.com",
  port: 465,
  secure: true,
  auth: {
    user: process.env.HOSTINGER_EMAIL,
    pass: process.env.HOSTINGER_PASSWORD,
  },
  tls: { rejectUnauthorized: false },
});

exports.sendMail = functions.https.onRequest(async (req, res) => {
  try {
    const { to, subject, text, html } = req.body;
    if (!to || !subject || (!text && !html))
      return res.status(400).send({ message: "Missing required fields" });

    const info = await transporter.sendMail({
      from: process.env.HOSTINGER_EMAIL,
      to,
      subject,
      text,
      html,
    });

    res.status(200).send({ message: "Email sent", data: info.response });
  } catch (e) {
    console.error(e);
    res.status(500).send({ message: "Error sending email", error: e.message });
  }
});

exports.verifyOTP = functions.https.onRequest(async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) return res.status(400).send({ message: "Email and OTP required" });

    const doc = await admin.firestore().collection("otps").doc(email).get();
    if (!doc.exists) return res.status(400).send({ message: "OTP not found" });

    const data = doc.data();
    if (Date.now() > data.expiresAt) return res.status(400).send({ message: "OTP expired" });
    if (data.otp !== otp) return res.status(400).send({ message: "Invalid OTP" });

    await admin.firestore().collection("otps").doc(email).delete();
    res.status(200).send({ message: "OTP verified successfully" });
  } catch (e) {
    console.error(e);
    res.status(500).send({ message: "Error verifying OTP", error: e.message });
  }
});