const AWS = require('aws-sdk');
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');

// Configure AWS
AWS.config.update({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION
});

const isAwsConfigured = () => {
  return Boolean(
    process.env.AWS_ACCESS_KEY_ID &&
    process.env.AWS_SECRET_ACCESS_KEY &&
    process.env.AWS_REGION &&
    process.env.AWS_S3_BUCKET_NAME
  );
};

const s3 = new AWS.S3();

// Multer configuration for memory storage
const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  // Check file type
  if (file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new Error('Only image files are allowed!'), false);
  }
};

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    // Increase to 10MB to be more lenient; client compresses when larger
    fileSize: 10 * 1024 * 1024
  }
});

// Upload single file to S3
const uploadToS3 = async (file, folder = 'events') => {
  if (!isAwsConfigured()) {
    throw new Error('AWS is not configured. Please set AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_REGION, and AWS_S3_BUCKET_NAME');
  }
  const fileExtension = file.originalname.split('.').pop();
  const fileName = `${folder}/${uuidv4()}.${fileExtension}`;
  
  const params = {
    Bucket: process.env.AWS_S3_BUCKET_NAME,
    Key: fileName,
    Body: file.buffer,
    ContentType: file.mimetype,
    ACL: 'public-read'
  };
  
  try {
    const result = await s3.upload(params).promise();
    return result.Location;
  } catch (error) {
    throw new Error(`S3 upload failed: ${error.message}`);
  }
};

// Upload multiple files to S3
const uploadMultipleToS3 = async (files, folder = 'events') => {
  const uploadPromises = files.map(file => uploadToS3(file, folder));
  return await Promise.all(uploadPromises);
};

// Delete file from S3
const deleteFromS3 = async (fileUrl) => {
  try {
    const key = fileUrl.split('/').slice(-2).join('/'); // Extract key from URL
    
    const params = {
      Bucket: process.env.AWS_S3_BUCKET_NAME,
      Key: key
    };
    
    await s3.deleteObject(params).promise();
    return true;
  } catch (error) {
    throw new Error(`S3 delete failed: ${error.message}`);
  }
};

// Generate presigned URL for temporary access
const generatePresignedUrl = async (key, expiresIn = 3600) => {
  const params = {
    Bucket: process.env.AWS_S3_BUCKET_NAME,
    Key: key,
    Expires: expiresIn
  };
  
  try {
    const url = await s3.getSignedUrlPromise('getObject', params);
    return url;
  } catch (error) {
    throw new Error(`Presigned URL generation failed: ${error.message}`);
  }
};

// List objects in S3 bucket
const listS3Objects = async (prefix = '', maxKeys = 1000) => {
  const params = {
    Bucket: process.env.AWS_S3_BUCKET_NAME,
    Prefix: prefix,
    MaxKeys: maxKeys
  };
  
  try {
    const result = await s3.listObjectsV2(params).promise();
    return result.Contents;
  } catch (error) {
    throw new Error(`S3 list objects failed: ${error.message}`);
  }
};

// Copy object within S3
const copyS3Object = async (sourceKey, destinationKey) => {
  const params = {
    Bucket: process.env.AWS_S3_BUCKET_NAME,
    CopySource: `${process.env.AWS_S3_BUCKET_NAME}/${sourceKey}`,
    Key: destinationKey
  };
  
  try {
    await s3.copyObject(params).promise();
    return `https://${process.env.AWS_S3_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${destinationKey}`;
  } catch (error) {
    throw new Error(`S3 copy failed: ${error.message}`);
  }
};

// Resize and optimize image (requires sharp package)
const processImage = async (buffer, options = {}) => {
  const sharp = require('sharp');
  
  const {
    width = 800,
    height = 600,
    quality = 80,
    format = 'jpeg'
  } = options;
  
  try {
    const processedBuffer = await sharp(buffer)
      .resize(width, height, { 
        fit: 'inside',
        withoutEnlargement: true 
      })
      .jpeg({ quality })
      .toBuffer();
    
    return processedBuffer;
  } catch (error) {
    throw new Error(`Image processing failed: ${error.message}`);
  }
};

module.exports = {
  s3,
  upload,
  uploadToS3,
  uploadMultipleToS3,
  deleteFromS3,
  generatePresignedUrl,
  listS3Objects,
  copyS3Object,
  processImage,
  isAwsConfigured
};
