const mongoose = require('mongoose');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const User = require('../models/User');

function sanitizeConversation(conversation, currentUserId) {
  const participants = conversation.participants.map((participant) => ({
    id: participant._id,
    fullName: participant.fullName,
    email: participant.email,
  }));

  return {
    id: conversation._id,
    type: conversation.type,
    title: conversation.title,
    participants,
    lastMessageAt: conversation.lastMessageAt,
    createdAt: conversation.createdAt,
    updatedAt: conversation.updatedAt,
    isParticipant: participants.some((p) => p.id.toString() === currentUserId.toString()),
  };
}

function sanitizeMessage(message) {
  return {
    id: message._id,
    conversationId: message.conversationId,
    sender: {
      id: message.senderId._id,
      fullName: message.senderId.fullName,
      email: message.senderId.email,
    },
    text: message.text,
    readBy: message.readBy,
    createdAt: message.createdAt,
    updatedAt: message.updatedAt,
  };
}

async function getConversationIfParticipant(conversationId, userId) {
  if (!mongoose.Types.ObjectId.isValid(conversationId)) {
    return null;
  }

  return Conversation.findOne({
    _id: conversationId,
    participants: userId,
  });
}

async function listConversations(req, res) {
  try {
    const conversations = await Conversation.find({ participants: req.user._id })
      .populate('participants', 'fullName email')
      .sort({ lastMessageAt: -1, updatedAt: -1 });

    res.status(200).json({
      conversations: conversations.map((conversation) => sanitizeConversation(conversation, req.user._id)),
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch conversations.' });
  }
}

async function createOrGetDirectConversation(req, res) {
  try {
    const { participantId, participantEmail } = req.body;
    let resolvedParticipantId = participantId;

    if (!resolvedParticipantId && participantEmail) {
      const normalizedEmail = participantEmail.toString().trim().toLowerCase();
      const participantUser = await User.findOne({ email: normalizedEmail }).select('_id');
      if (!participantUser) {
        res.status(404).json({ message: 'Participant user does not exist.' });
        return;
      }
      resolvedParticipantId = participantUser?._id?.toString();
    }

    if (!resolvedParticipantId || !mongoose.Types.ObjectId.isValid(resolvedParticipantId)) {
      res.status(400).json({ message: 'Valid participantId or participantEmail is required.' });
      return;
    }

    if (resolvedParticipantId.toString() === req.user._id.toString()) {
      res.status(400).json({ message: 'You cannot start a direct conversation with yourself.' });
      return;
    }

    const participantExists = await User.exists({ _id: resolvedParticipantId });
    if (!participantExists) {
      res.status(404).json({ message: 'Participant user does not exist.' });
      return;
    }

    let conversation = await Conversation.findOne({
      type: 'direct',
      participants: { $all: [req.user._id, resolvedParticipantId], $size: 2 },
    }).populate('participants', 'fullName email');

    if (!conversation) {
      conversation = await Conversation.create({
        type: 'direct',
        participants: [req.user._id, resolvedParticipantId],
      });

      conversation = await Conversation.findById(conversation._id).populate('participants', 'fullName email');
    }

    res.status(200).json({
      conversation: sanitizeConversation(conversation, req.user._id),
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to create direct conversation.' });
  }
}

async function getMessages(req, res) {
  try {
    const { conversationId } = req.params;
    const limit = Math.min(Math.max(parseInt(req.query.limit || '50', 10), 1), 100);
    const before = req.query.before ? new Date(req.query.before) : null;

    const conversation = await getConversationIfParticipant(conversationId, req.user._id);
    if (!conversation) {
      res.status(404).json({ message: 'Conversation not found or unauthorized.' });
      return;
    }

    const filter = { conversationId: conversation._id };
    if (before && !Number.isNaN(before.getTime())) {
      filter.createdAt = { $lt: before };
    }

    const messages = await Message.find(filter)
      .populate('senderId', 'fullName email')
      .sort({ createdAt: -1 })
      .limit(limit);

    res.status(200).json({
      messages: messages.reverse().map(sanitizeMessage),
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch messages.' });
  }
}

async function sendMessage(req, res) {
  try {
    const { conversationId } = req.params;
    const { text } = req.body;

    if (!text || !text.trim()) {
      res.status(400).json({ message: 'Message text is required.' });
      return;
    }

    const conversation = await getConversationIfParticipant(conversationId, req.user._id);
    if (!conversation) {
      res.status(404).json({ message: 'Conversation not found or unauthorized.' });
      return;
    }

    const message = await Message.create({
      conversationId: conversation._id,
      senderId: req.user._id,
      text: text.trim(),
      readBy: [req.user._id],
    });

    conversation.lastMessageAt = new Date();
    await conversation.save();

    const populatedMessage = await Message.findById(message._id).populate('senderId', 'fullName email');

    res.status(201).json({
      message: sanitizeMessage(populatedMessage),
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to send message.' });
  }
}

module.exports = {
  listConversations,
  createOrGetDirectConversation,
  getMessages,
  sendMessage,
};
