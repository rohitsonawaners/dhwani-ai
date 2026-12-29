import { Router } from 'express';
import { getHealth } from '../controllers/healthController.js';
import { analyzeMessage } from '../controllers/chatController.js';
import { createGroqHandlers } from '../controllers/groqController.js';
import { extractApiKey, validateChatRequest } from '../middleware/validate.js';
import { createChatRateLimiter, createValidateRateLimiter } from '../middleware/security.js';

export function createApiRouter(options = {}) {
  const router = Router();
  const groq = createGroqHandlers(options);
  const validateLimiter = createValidateRateLimiter();
  const chatLimiter = createChatRateLimiter();

  router.get('/health', getHealth);
  router.post('/analyze', validateChatRequest, analyzeMessage);
  router.post('/groq/validate', validateLimiter, extractApiKey, groq.validateKey);
  router.post('/groq/models', validateLimiter, extractApiKey, groq.listModels);
  router.post('/chat', chatLimiter, extractApiKey, validateChatRequest, groq.postChat);

  return router;
}

export default createApiRouter();
