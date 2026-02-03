const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// Get messages for a room
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { roomId = 'general', page = 1, limit = 50 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const messages = await prisma.message.findMany({
      where: { roomId },
      skip,
      take: parseInt(limit),
      orderBy: { createdAt: 'desc' },
      include: {
        sender: {
          select: {
            id: true,
            username: true,
            avatar: true
          }
        }
      }
    });

    // Reverse to show oldest first
    messages.reverse();

    const total = await prisma.message.count({
      where: { roomId }
    });

    res.json({
      messages,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });

  } catch (error) {
    console.error('Error fetching messages:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Send message (alternative to socket)
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { content, roomId = 'general' } = req.body;

    if (!content || content.trim().length === 0) {
      return res.status(400).json({ error: 'Message content is required' });
    }

    const message = await prisma.message.create({
      data: {
        content: content.trim(),
        senderId: req.user.id,
        roomId
      },
      include: {
        sender: {
          select: {
            id: true,
            username: true,
            avatar: true
          }
        }
      }
    });

    res.status(201).json(message);

  } catch (error) {
    console.error('Error sending message:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get available rooms
router.get('/rooms', authenticateToken, async (req, res) => {
  try {
    const rooms = await prisma.message.groupBy({
      by: ['roomId'],
      _count: {
        id: true
      },
      orderBy: {
        _count: {
          id: 'desc'
        }
      }
    });

    const roomsWithLastMessage = await Promise.all(
      rooms.map(async (room) => {
        const lastMessage = await prisma.message.findFirst({
          where: { roomId: room.roomId },
          orderBy: { createdAt: 'desc' },
          include: {
            sender: {
              select: {
                username: true
              }
            }
          }
        });

        return {
          roomId: room.roomId,
          messageCount: room._count.id,
          lastMessage: lastMessage ? {
            content: lastMessage.content,
            createdAt: lastMessage.createdAt,
            senderUsername: lastMessage.sender.username
          } : null
        };
      })
    );

    res.json({ rooms: roomsWithLastMessage });

  } catch (error) {
    console.error('Error fetching rooms:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;