import { generateChatResponse } from '../services/aiChatService.js';
import User from '../models/User.js';
import { verifyToken } from '../utils/token.js';

/**
 * @desc    Process customer query through RAG pipeline and AI assistant
 * @route   POST /api/chat
 * @access  Public (Optional User Authentication)
 */
export const handleChatMessage = async (req, res) => {
  try {
    const { message, history } = req.body;

    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ message: 'A valid chat message is required.' });
    }

    // Optional user resolution if bearer token is attached
    let currentUser = null;
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      try {
        const token = req.headers.authorization.split(' ')[1];
        const decoded = verifyToken(token);
        if (decoded && decoded.id) {
          currentUser = await User.findById(decoded.id);
        }
      } catch (authErr) {
        // Continue as guest if token is invalid or expired
      }
    }

    const result = await generateChatResponse({
      message: message.trim(),
      history: Array.isArray(history) ? history : [],
      user: currentUser,
    });

    res.json(result);
  } catch (error) {
    console.error('[Chat Controller Error]:', error);
    res.status(500).json({
      message: 'Failed to process chat message',
      error: error.message,
    });
  }
};
