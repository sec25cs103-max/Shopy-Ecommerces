// import multer from 'multer';

// const storage = multer.memoryStorage(); // store file in memory temporarily
// const upload = multer({ storage });

// export default upload;

import multer from "multer";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 4 * 1024 * 1024 }, // 4 MB per file
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith("image/")) return cb(null, true);
    const error = new Error("Only image files are allowed");
    error.statusCode = 400;
    cb(error);
  },
});

export default upload;