import express from "express";
import multer from "multer";
import accountInfo from "../controller/AccountInfo.js";
import SignInData from "../controller/User/SignInData.js";

const account = express.Router();

// MEMORY storage (required for Supabase)
const storage = multer.memoryStorage();
const upload = multer({ storage });

account.post(
  "/changeinfo",
  upload.fields([
    { name: "profileImage", maxCount: 1 },
    { name: "coverImage", maxCount: 1 },
  ]),
  accountInfo
);

account.get("/myaccount", SignInData);

export default account;
