import Publish from "../../Model/PublishModel.js";
import jsonwebtoken from "jsonwebtoken";
import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config();

// Supabase client (backend only)
const supabase = createClient(
  process.env.PROJECT_URL,
  process.env.SERVICE_ROLE
);

const PublishOne = async (req, res) => {
  try {
    const { title, category, gender, description, price } = req.body;
    const token = req.headers.tokenuser;

    // 🔐 Verify token
    let tokenData;
    try {
      tokenData = jsonwebtoken.verify(token, process.env.secretkey);
    } catch (err) {
      return res.status(401).json({ message: "Invalid or Expired Token" });
    }

    // 🖼️ File validation
    if (!req.file) {
      return res.status(400).json({ message: "Image is required" });
    }

    const file = req.file;
    const fileName = `${Date.now()}_${file.originalname}`;

    // ⬆️ Upload image to Supabase (bucket: bookcraze)
    const { error: uploadError } = await supabase.storage
      .from("bookcraze")
      .upload(fileName, file.buffer, {
        contentType: file.mimetype,
        upsert: true,
      });

    if (uploadError) {
      console.log(uploadError);
      return res.status(500).json({ message: "Image upload failed" });
    }

    // 🔗 Get public URL
    const { data } = supabase.storage.from("bookcraze").getPublicUrl(fileName);

    const fileimage = data.publicUrl;

    if (!fileimage) {
      return res.status(500).json({ message: "Could not get image URL" });
    }

    // 📌 Field validation
    if (!title || !category || !gender || !description || !price) {
      return res.status(400).json({ message: "Data Not Present" });
    }

    // 🗃️ Save to DB
    const publishData = {
      userId: tokenData.userId,
      title,
      category,
      gender,
      description,
      price,
      bookImage: fileimage, // ✅ Supabase image URL
    };

    await Publish.insertOne(publishData);

    res.status(200).json({
      message: "Book published successfully",
      imageUrl: fileimage,
    });
  } catch (error) {
    console.log("Error While Saving Book:", error.message);
    res.status(500).json({ message: "Error while saving book" });
  }
};

export default PublishOne;
