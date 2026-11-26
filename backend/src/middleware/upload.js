const multer = require('multer');
const path = require('path');
const { randomUUID } = require('node:crypto');
const fs = require('fs');

// Absolute path — always points to backend/uploads/ regardless of CWD
const uploadDir = path.resolve(__dirname, '..', '..', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const documentExtensions = {
  'application/pdf': '.pdf', 'application/msword': '.doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx'
};

// Storage Configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // Rename to a random UUID to prevent hacking and overwrites
    const uniqueName = `${randomUUID()}${(documentExtensions[file.mimetype] || '.bin')}`;
    cb(null, uniqueName);
  }
});

// File Filtering (Strict: Word and PDF only — for proposal documents)
const fileFilter = (req, file, cb) => {
  const allowedTypes = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ];

  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(Object.assign(new Error('Only PDF, DOC, and DOCX are allowed.'), { status: 400 }));
  }
};

// File Filtering (Permissive: for chat attachments — images, docs, spreadsheets, etc.)
const chatFileFilter = (req, file, cb) => {
  const allowedTypes = [
    // Documents
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    // Spreadsheets
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    // Images
    'image/jpeg',
    'image/png',
    'image/gif',
    'image/webp',
    // Text
    'text/plain',
    'text/csv',
    // Archives
    'application/zip',
    'application/x-zip-compressed',
  ];

  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(Object.assign(new Error('Unsupported attachment format.'), { status: 400 }));
  }
};

// Strict uploader — for proposal/agreement documents
const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    files: 1, fields: 32, parts: 33, fieldSize: 64 * 1024,
    fileSize: 20 * 1024 * 1024 // 20MB Limit
  }
});

// Permissive uploader — for chat attachments
const uploadChat = multer({
  storage: storage,
  fileFilter: chatFileFilter,
  limits: {
    files: 1, fields: 32, parts: 33, fieldSize: 64 * 1024,
    fileSize: 20 * 1024 * 1024 // 20MB Limit
  }
});

// Remove files from rejected submissions after their handler has completed.
function cleanRejectedUpload(req, res, next) {
  res.once('finish', () => {
    if (res.statusCode >= 400 && req.file) {
      fs.promises.unlink(req.file.path).catch(err => {
        if (err.code !== 'ENOENT') console.error('Could not clean up rejected upload:', err.code);
      });
    }
  });
  next();
}

module.exports = upload;
module.exports.cleanRejectedUpload = cleanRejectedUpload;
module.exports.uploadChat = uploadChat;
