const express = require('express');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const multer = require('multer');
const {
  S3Client,
  PutObjectCommand
} = require('@aws-sdk/client-s3');
const { Groq } = require('groq-sdk');
const crypto = require('crypto');
const path = require('path');

// ================================================================
// LOAD ENVIRONMENT VARIABLES
// ================================================================

dotenv.config();

// ================================================================
// INITIALIZE EXPRESS APP
// ================================================================

const app = express();

// ================================================================
// MIDDLEWARE
// ================================================================

app.use(cors());
app.use(helmet());
app.use(morgan('dev'));
app.use(express.json());

// ================================================================
// MONGODB CONNECTION
// ================================================================

mongoose.connect(process.env.MONGODB_URI)
  .then(() => {
    console.log('MongoDB connected');
  })
  .catch(err => {
    console.error('MongoDB connection error:', err);
  });

// ================================================================
// ROUTES
// ================================================================

app.use('/api/auth', require('./routes/authRoutes'));

app.use(
  '/api/requests',
  require('./routes/wasteRequestRoutes')
);

// ================================================================
// MULTER CONFIGURATION
// ================================================================

const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 20 * 1024 * 1024 // 20 MB
  },

  fileFilter: (req, file, cb) => {

    const allowedTypes = [
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/gif',
      'image/webp'
    ];

    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(
        new Error(
          'Invalid file type. Only JPG, JPEG, PNG, GIF and WEBP images are allowed.'
        )
      );
    }
  }
});

// ================================================================
// AWS S3 CONFIGURATION
// ================================================================

const s3Client = new S3Client({
  region: process.env.AWS_REGION,

  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
  }
});

const bucketName = process.env.S3_BUCKET_NAME;

// ================================================================
// GROQ CONFIGURATION
// ================================================================

const groqClient = new Groq({
  apiKey: process.env.GROQ_API_KEY
});

// ================================================================
// TREATMENT RECOMMENDATIONS
// ================================================================

const treatmentMap = {

  "infectious waste":
    "Use autoclaving or incineration to neutralize pathogens.",

  "sharps waste":
    "Disinfect using appropriate sterilization procedures and place in puncture-resistant sharps containers before authorized disposal.",

  "pathological waste":
    "Incineration or another authorized treatment method is generally preferred due to organic content.",

  "pharmaceutical waste":
    "Use authorized pharmaceutical waste collection, return-to-supplier programs where applicable, encapsulation, or appropriate high-temperature treatment.",

  "chemical waste":
    "Use appropriate neutralization or specialized chemical waste treatment according to the chemical involved.",

  "radioactive waste":
    "Store in appropriate shielded containers and follow applicable radiation safety and regulatory protocols.",

  "non-hazardous general waste":
    "Use standard municipal disposal or an authorized sanitary landfill/recycling route where appropriate."
};

// ================================================================
// HELPER FUNCTION
// UPLOAD IMAGE BUFFER TO AWS S3
// ================================================================

async function uploadBufferToS3(buffer, originalName, mimeType) {

  const ext = path.extname(originalName).toLowerCase();

  const randomBytes = crypto
    .randomBytes(16)
    .toString('hex');

  const key = `uploads/${randomBytes}${ext}`;

  const uploadParams = {
    Bucket: bucketName,
    Key: key,
    Body: buffer,
    ContentType: mimeType
  };

  await s3Client.send(
    new PutObjectCommand(uploadParams)
  );

  return `https://${bucketName}.s3.${process.env.AWS_REGION}.amazonaws.com/${key}`;
}

// ================================================================
// HELPER FUNCTION
// VALIDATE CATEGORY RETURNED BY AI
// ================================================================

function normalizeCategory(category) {

  if (!category) {
    return null;
  }

  const normalized = category
    .trim()
    .toLowerCase();

  const allowedCategories = [
    'infectious waste',
    'sharps waste',
    'pathological waste',
    'pharmaceutical waste',
    'chemical waste',
    'radioactive waste',
    'non-hazardous general waste'
  ];

  if (allowedCategories.includes(normalized)) {
    return normalized;
  }

  return null;
}

// ================================================================
// API: CLASSIFY HEALTHCARE WASTE IMAGE
// ================================================================

app.post(
  '/api/classify',
  upload.single('image'),
  async (req, res) => {

    try {

      // ------------------------------------------------------------
      // 1. CHECK WHETHER IMAGE WAS UPLOADED
      // ------------------------------------------------------------

      if (!req.file) {

        return res.status(400).json({
          error: 'No image file sent.'
        });

      }

      console.log(
        'Received file:',
        req.file.originalname
      );

      console.log(
        'File size:',
        req.file.size,
        'bytes'
      );

      console.log(
        'MIME type:',
        req.file.mimetype
      );

      // ------------------------------------------------------------
      // 2. UPLOAD IMAGE TO AWS S3
      // ------------------------------------------------------------

      const imageUrl = await uploadBufferToS3(
        req.file.buffer,
        req.file.originalname,
        req.file.mimetype
      );

      console.log(
        'Image uploaded to S3:',
        imageUrl
      );

      // ------------------------------------------------------------
      // 3. CONVERT IMAGE BUFFER TO BASE64
      // ------------------------------------------------------------

      const base64Image =
        req.file.buffer.toString('base64');

      // ------------------------------------------------------------
      // 4. BUILD IMAGE DATA URL
      // ------------------------------------------------------------

      const imageDataUrl =
        `data:${req.file.mimetype};base64,${base64Image}`;

      // ------------------------------------------------------------
      // 5. CLASSIFICATION PROMPT
      // ------------------------------------------------------------

      const prompt = `
You are an expert in healthcare waste management.

Analyze the uploaded image carefully.

Classify the healthcare waste shown in the image into EXACTLY ONE
of these seven categories:

1. Infectious Waste
2. Sharps Waste
3. Pathological Waste
4. Pharmaceutical Waste
5. Chemical Waste
6. Radioactive Waste
7. Non-Hazardous General Waste

Classification rules:

- Select exactly ONE category.
- Do not create a new category.
- Do not combine categories.
- Base the classification on what is visible in the image.
- Syringes, needles, blades and other sharp medical instruments:
  Sharps Waste.
- Contaminated medical materials:
  Infectious Waste.
- Human or animal anatomical material:
  Pathological Waste.
- Medicines, tablets, capsules and pharmaceutical products:
  Pharmaceutical Waste.
- Laboratory chemicals or chemical containers:
  Chemical Waste.
- Clearly visible radioactive materials or radiation symbols:
  Radioactive Waste.
- If none of these clearly apply:
  Non-Hazardous General Waste.

Return the answer as VALID JSON.

The JSON MUST contain exactly these two fields:

{
  "category": "one of the seven categories",
  "methods": [
    "Method 1",
    "Method 2",
    "Method 3"
  ]
}

The category field MUST contain exactly one of the seven allowed
category names.

The methods field MUST be a JSON array of treatment/disposal
methods.

Return JSON only.
Do not include markdown.
Do not include explanations outside the JSON.
`.trim();

      // ------------------------------------------------------------
      // 6. CALL GROQ VISION MODEL
      // ------------------------------------------------------------

      console.log(
        'Sending image to Groq...'
      );

      const response =
        await groqClient.chat.completions.create({

          model: 'qwen/qwen3.6-27b',

          messages: [
            {
              role: 'user',

              content: [
                {
                  type: 'text',
                  text: prompt
                },

                {
                  type: 'image_url',

                  image_url: {
                    url: imageDataUrl
                  }
                }
              ]
            }
          ],

          temperature: 0.2,

          max_completion_tokens: 500,

          // ---- CHANGE 1 ----
          // Qwen 3.6 is a reasoning model and by default emits a
          // <think>...</think> block before the actual answer, which
          // eats into max_completion_tokens and breaks JSON parsing.
          // Disabling reasoning skips straight to the final answer.
          reasoning_effort: 'none'

        });

      // ------------------------------------------------------------
      // 7. GET GROQ RESPONSE
      // ------------------------------------------------------------

      const rawContent =
        response.choices?.[0]?.message?.content?.trim();

      console.log(
        'Groq raw response:',
        rawContent
      );

      if (!rawContent) {

        return res.status(500).json({
          error: 'Groq returned an empty response.'
        });

      }

      // ------------------------------------------------------------
      // 8. PARSE JSON RETURNED BY GROQ
      // ------------------------------------------------------------

      let aiResult;

      try {

        // ---- CHANGE 2 ----
        // Safety net: strip any stray <think>...</think> block and
        // any markdown code fences before parsing, in case the model
        // still wraps its answer despite reasoning_effort: 'none'.
        const cleaned = rawContent
          .replace(/<think>[\s\S]*?<\/think>/gi, '')
          .replace(/^```json\s*/i, '')
          .replace(/^```\s*/i, '')
          .replace(/```\s*$/i, '')
          .trim();

        aiResult = JSON.parse(cleaned);

      } catch (parseError) {

        console.error(
          'Failed to parse Groq JSON:',
          parseError
        );

        console.error(
          'Raw Groq response:',
          rawContent
        );

        return res.status(500).json({
          error:
            'AI returned an invalid classification response.'
        });

      }

      // ------------------------------------------------------------
      // 9. VALIDATE CATEGORY
      // ------------------------------------------------------------

      const label =
        normalizeCategory(aiResult.category);

      if (!label) {

        console.error(
          'Invalid AI category:',
          aiResult.category
        );

        return res.status(500).json({
          error:
            'AI returned an invalid waste category.'
        });

      }

      // ------------------------------------------------------------
      // 10. GET TREATMENT METHODS
      // ------------------------------------------------------------

      let treatment = [];

      if (
        Array.isArray(aiResult.methods)
      ) {

        treatment =
          aiResult.methods
            .map(method =>
              String(method).trim()
            )
            .filter(method =>
              method.length > 0
            );

      }

      // ------------------------------------------------------------
      // 11. SUPPORT STRING RESPONSE AS FALLBACK
      // ------------------------------------------------------------

      if (
        treatment.length === 0 &&
        typeof aiResult.methods === 'string'
      ) {

        treatment = [
          aiResult.methods.trim()
        ].filter(Boolean);

      }

      // ------------------------------------------------------------
      // 12. FALLBACK TREATMENT
      // ------------------------------------------------------------

      if (treatment.length === 0) {

        treatment = [
          treatmentMap[label]
        ];

      }

      // ------------------------------------------------------------
      // 13. SEND RESULT TO FRONTEND
      // ------------------------------------------------------------

      return res.json({

        label: label,

        treatment: treatment,

        imageUrl: imageUrl

      });

    } catch (err) {

      console.error(
        'Error in /api/classify:',
        err
      );

      // ------------------------------------------------------------
      // HANDLE MULTER FILE SIZE ERROR
      // ------------------------------------------------------------

      if (err.code === 'LIMIT_FILE_SIZE') {

        return res.status(400).json({
          error:
            'Image is too large. Maximum allowed size is 20 MB.'
        });

      }

      // ------------------------------------------------------------
      // HANDLE INVALID FILE TYPE
      // ------------------------------------------------------------

      if (
        err.message &&
        err.message.startsWith('Invalid file type')
      ) {

        return res.status(400).json({
          error: err.message
        });

      }

      // ------------------------------------------------------------
      // HANDLE GROQ BAD REQUEST
      // ------------------------------------------------------------

      if (err.status === 400) {

        return res.status(400).json({
          error:
            err.error?.error?.message ||
            err.message ||
            'Groq rejected the request.'
        });

      }

      // ------------------------------------------------------------
      // GENERAL ERROR
      // ------------------------------------------------------------

      return res.status(500).json({
        error: 'Classification failed.'
      });
    }
  }
);

// ================================================================
// ERROR HANDLING MIDDLEWARE
// ================================================================

app.use(
  (err, req, res, next) => {

    console.error(
      err.stack
    );

    res.status(500).json({

      message: 'Server error',

      error:
        process.env.NODE_ENV === 'production'
          ? 'An error occurred'
          : err.message
    });
  }
);

// ================================================================
// START SERVER
// ================================================================

const PORT =
  process.env.PORT || 5000;

app.listen(
  PORT,
  () => {

    console.log(
      `Server running on port ${PORT}`
    );
  }
);