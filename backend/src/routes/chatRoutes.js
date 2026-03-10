const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const {
  listConversations,
  createOrGetDirectConversation,
  getMessages,
  sendMessage,
} = require('../controllers/chatController');

const router = express.Router();

router.use(authMiddleware);

router.get('/conversations', listConversations);
router.post('/conversations/direct', createOrGetDirectConversation);
router.get('/conversations/:conversationId/messages', getMessages);
router.post('/conversations/:conversationId/messages', sendMessage);

module.exports = router;
