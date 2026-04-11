import fs from 'fs';
import axios from 'axios';
import FormData from 'form-data';

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:8001';
const AI_ANALYZE_TIMEOUT_MS = Number(process.env.AI_ANALYZE_TIMEOUT_MS || 60000);

export const analyzeImage = async (imagePath, description = '') => {
  if (!imagePath || !fs.existsSync(imagePath)) {
    console.warn('[AI Service] Image path missing or unavailable:', imagePath);
    return null;
  }

  const form = new FormData();
  form.append('image', fs.createReadStream(imagePath));
  form.append('description', description || '');

  try {
    const response = await axios.post(`${AI_SERVICE_URL}/analyze`, form, {
      headers: form.getHeaders(),
      timeout: AI_ANALYZE_TIMEOUT_MS,
      maxBodyLength: Infinity,
      maxContentLength: Infinity,
    });

    const caption = typeof response.data?.caption === 'string'
      ? response.data.caption
      : '';
    const embedding = Array.isArray(response.data?.embedding)
      ? response.data.embedding.filter((value) => Number.isFinite(value))
      : [];

    return { caption, embedding };
  } catch (error) {
    const message = error.response?.data?.detail || error.message || 'Unknown AI service error';
    console.error('[AI Service] Analyze request failed:', message);
    return null;
  }
};
