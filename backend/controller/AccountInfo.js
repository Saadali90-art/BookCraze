import jsonwebtoken from "jsonwebtoken";
import SignModel from "../Model/SignInModel.js";
import Comment from "../Model/UsersComments.js";
import { createClient } from "@supabase/supabase-js";

// Supabase client (backend only)
const supabase = createClient(
  process.env.PROJECT_URL,
  process.env.SERVICE_ROLE
);

// helper upload function
const uploadToSupabase = async (file, bucket, folder) => {
  const fileName = `${folder}/${Date.now()}_${file.originalname}`;

  const { error } = await supabase.storage
    .from(bucket)
    .upload(fileName, file.buffer, {
      contentType: file.mimetype,
      upsert: true,
    });

  if (error) throw error;

  const { data } = supabase.storage.from(bucket).getPublicUrl(fileName);

  return data.publicUrl;
};

// update MongoDB helper
const updateInfo = async (userData, data, coverImage, profileImage) => {
  return await SignModel.updateOne(
    { name: userData.name, userId: userData.userId },
    {
      $set: {
        name: data?.name?.trim(),
        gender: data.gender,
        location: data.location,
        email: data.email,
        about: data.about,
        coverImage,
        profileImage,
      },
    }
  );
};

const accountInfo = async (req, res) => {
  const token = req.headers.tokeninfo;
  const data = req.body;

  let tokenData;
  try {
    tokenData = jsonwebtoken.verify(token, process.env.secretkey);
  } catch {
    return res.status(401).json({ message: "User Unauthorized" });
  }

  let newtoken = null;
  if (tokenData.name !== data?.name?.trim()) {
    newtoken = jsonwebtoken.sign(
      { name: data?.name?.trim(), userId: tokenData.userId },
      process.env.secretkey
    );
  }

  try {
    const userData = await SignModel.findOne({
      name: tokenData.name,
      userId: tokenData.userId,
    });

    if (!userData) return res.status(400).json({ message: "User Not Found" });

    let coverImage = userData.coverImage;
    let profileImage = userData.profileImage;

    // ============ Upload images to separate buckets ============
    if (req.files?.coverImage) {
      coverImage = await uploadToSupabase(
        req.files.coverImage[0],
        "coverImage", // bucket name
        `users/${userData.userId}`
      );
    }

    if (req.files?.profileImage) {
      profileImage = await uploadToSupabase(
        req.files.profileImage[0],
        "profileImage", // bucket name
        `users/${userData.userId}`
      );
    }

    // ============ Check if new email is not taken ============
    if (userData.email !== data.email) {
      const emailExists = await SignModel.findOne({ email: data.email });
      if (emailExists)
        return res.status(401).json({ message: "Email Already Taken" });
    }

    // ============ Update DB ============
    await updateInfo(userData, data, coverImage, profileImage);

    await Comment.updateMany(
      { name: userData.name, userId: userData.userId },
      { $set: { profileImage } }
    );

    res.status(200).json({
      message: "Data Updated",
      token: newtoken || undefined,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Account Update Failed" });
  }
};

export default accountInfo;
