const redis = require('redis');
const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

// Redis clients for pub/sub
const publisher = redis.createClient({ url: process.env.REDIS_URL });
const subscriber = redis.createClient({ url: process.env.REDIS_URL });

let isRedisConnected = false;

// Connect to Redis
const connectRedis = async () => {
  try {
    await publisher.connect();
    await subscriber.connect();
    isRedisConnected = true;
    console.log('📡 Redis pub/sub connected');
  } catch (error) {
    console.error('❌ Redis connection failed:', error.message);
    isRedisConnected = false;
  }
};

connectRedis();

const socketHandler = (io) => {
  // Redis subscription for scaling across multiple server instances
  if (isRedisConnected) {
    subscriber.subscribe('chat_message', (message) => {
      const data = JSON.parse(message);
      io.to(data.roomId).emit('receive_message', data);
    });

    subscriber.subscribe('user_status', (message) => {
      const data = JSON.parse(message);
      io.emit('user_status_change', data);
    });
  }

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) {
        return next(new Error('Authentication error'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await prisma.user.findUnique({
        where: { id: decoded.userId },
        select: { id: true, username: true, email: true, avatar: true }
      });

      if (!user) {
        return next(new Error('User not found'));
      }

      socket.userId = user.id;
      socket.user = user;
      next();
    } catch (error) {
      next(new Error('Authentication error'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`👤 User ${socket.user.username} connected`);

    // Join user to general room by default
    socket.join('general');

    // Notify others that user is online
    const userOnlineData = {
      userId: socket.userId,
      username: socket.user.username,
      status: 'online',
      timestamp: new Date().toISOString()
    };

    socket.broadcast.emit('user_online', userOnlineData);

    // Publish to Redis for scaling
    if (isRedisConnected) {
      publisher.publish('user_status', JSON.stringify(userOnlineData));
    }

    // Handle joining specific rooms
    socket.on('join_room', (roomId) => {
      socket.join(roomId);
      socket.emit('joined_room', { roomId, message: `Joined room ${roomId}` });
    });

    // Handle sending messages
    socket.on('send_message', async (data) => {
      try {
        const { content, roomId = 'general' } = data;

        // Save message to database
        const message = await prisma.message.create({
          data: {
            content,
            senderId: socket.userId,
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

        const messageData = {
          id: message.id,
          content: message.content,
          roomId: message.roomId,
          createdAt: message.createdAt,
          sender: message.sender
        };

        // Send to room members
        io.to(roomId).emit('receive_message', messageData);

        // Publish to Redis for scaling across server instances
        if (isRedisConnected) {
          publisher.publish('chat_message', JSON.stringify(messageData));
        }

      } catch (error) {
        console.error('Error sending message:', error);
        socket.emit('message_error', { error: 'Failed to send message' });
      }
    });

    // Handle typing indicators
    socket.on('typing_start', (data) => {
      socket.to(data.roomId || 'general').emit('user_typing', {
        userId: socket.userId,
        username: socket.user.username,
        roomId: data.roomId || 'general'
      });
    });

    socket.on('typing_stop', (data) => {
      socket.to(data.roomId || 'general').emit('user_stop_typing', {
        userId: socket.userId,
        roomId: data.roomId || 'general'
      });
    });

    // Handle disconnect
    socket.on('disconnect', () => {
      console.log(`👤 User ${socket.user.username} disconnected`);

      const userOfflineData = {
        userId: socket.userId,
        username: socket.user.username,
        status: 'offline',
        timestamp: new Date().toISOString()
      };

      socket.broadcast.emit('user_offline', userOfflineData);

      // Publish to Redis for scaling
      if (isRedisConnected) {
        publisher.publish('user_status', JSON.stringify(userOfflineData));
      }
    });
  });
};

module.exports = socketHandler;