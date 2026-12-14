// import dotenv from "dotenv";
// dotenv.config();

// console.log(
//   "ImageKit private key loaded:",
//   Boolean(process.env.IMAGEKIT_PRIVATE_KEY)
// );

// import app from "./app.js";
// import connectDB from "./config/db.js";

// const PORT = process.env.PORT || 4000;

// try {
//   await connectDB();
//   app.listen(PORT, () => {
//     console.log(`ShopVerse API running at http://localhost:${PORT}`);
//   });
// } catch (error) {
//   console.error("Unable to start ShopVerse API:", error.message);
//   process.exit(1);
// }

import "dotenv/config";

import app from "./app.js";
import connectDB from "./config/db.js";

const PORT = process.env.PORT || 4000;

try {
  await connectDB();

  app.listen(PORT, () => {
    console.log(`ShopVerse API running at http://localhost:${PORT}`);
  });
} catch (error) {
  console.error("Unable to start ShopVerse API:", error.message);
  process.exit(1);
}

