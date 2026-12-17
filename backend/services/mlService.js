// backend/services/mlService.js
// Simple wrapper to call the local TensorFlow inference service.
// Expects the service to expose a POST /predict endpoint that accepts
// multipart/form-data with the image file.

const axios = require('axios');
const FormData = require('form-data');

function resolveInferenceUrl() {
  const raw = (process.env.ML_INFERENCE_URL || process.env.ML_SERVICE_URL || '').trim();

  if (!raw) {
    return process.env.NODE_ENV === 'production'
      ? 'https://healthcare-waste-ml.onrender.com/predict'
      : 'http://localhost:8001/predict';
  }

  let normalized = raw.replace(/\/+$/, '');
  if (!/^https?:\/\//i.test(normalized)) {
    // Render `fromService.property: host` may provide a bare hostname without `.onrender.com`
    if (!normalized.includes('.') && !normalized.includes(':') && !normalized.includes('/')) {
      normalized = `https://${normalized}.onrender.com`;
    } else {
      normalized = `https://${normalized}`;
    }
  }

  return normalized.endsWith('/predict') ? normalized : `${normalized}/predict`;
}

const INFERENCE_URL = resolveInferenceUrl();
console.log('ML inference target URL:', INFERENCE_URL);

/**
 * Sends an image buffer to the inference service and returns the parsed JSON.
 * @param {Buffer} buffer - Image buffer from Multer.
 * @param {string} filename - Original filename.
 * @param {string} mimetype - MIME type of the image.
 * @returns {Promise<Object>} The JSON response from the inference service.
 */
async function classifyImage(buffer, filename, mimetype) {
  const form = new FormData();
  form.append('image', buffer, {
    filename: filename,
    contentType: mimetype,
  });

  const response = await axios.post(INFERENCE_URL, form, {
    headers: form.getHeaders(),
    timeout: 90000, // 90 seconds to accommodate Render free-tier TensorFlow cold starts
    maxBodyLength: Infinity,
    maxContentLength: Infinity,
  });

  return response.data;
}

module.exports = {
  classifyImage,
};
