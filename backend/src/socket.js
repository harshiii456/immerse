import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import User from './models/User.js';
import Participant from './models/Participant.js';
import Message from './models/Message.js';
import Activity from './models/Activity.js';

export function initSocket(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST'],
    },
  });

  // ─── Auth middleware ────────────────────────────────────────────────────────
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error('No token provided'));

      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'super_secret_jwt_key');
      const user = await User.findById(decoded.id).select('name profilePhoto');
      if (!user) return next(new Error('User not found'));

      socket.user = user;
      next();
    } catch {
      next(new Error('Authentication failed'));
    }
  });

  // ─── Connection ─────────────────────────────────────────────────────────────
  io.on('connection', (socket) => {

    // Client joins an activity chat room
    socket.on('joinRoom', async (activityId) => {
      try {
        const participant = await Participant.findOne({
          activityId,
          userId: socket.user._id,
        });

        if (!participant) {
          socket.emit('error', { message: 'You are not a participant of this activity.' });
          return;
        }

        socket.join(activityId);
      } catch (err) {
        console.error('joinRoom error:', err);
        socket.emit('error', { message: 'Failed to join room.' });
      }
    });

    // Client leaves a room
    socket.on('leaveRoom', (activityId) => {
      socket.leave(activityId);
    });

    // Client sends a message
    socket.on('sendMessage', async ({ activityId, text }) => {
      try {
        if (!text || !text.trim()) return;
        if (text.length > 1000) {
          socket.emit('error', { message: 'Message too long (max 1000 characters).' });
          return;
        }

        // Re-verify participant
        const participant = await Participant.findOne({
          activityId,
          userId: socket.user._id,
        });

        if (!participant) {
          socket.emit('error', { message: 'You are not a participant of this activity.' });
          return;
        }

        // Verify activity status is not COMPLETED
        const activity = await Activity.findById(activityId);
        if (!activity) {
          socket.emit('error', { message: 'Activity not found.' });
          return;
        }

        if (activity.status === 'COMPLETED') {
          socket.emit('error', { message: 'This scene has completed. Chat is read-only.' });
          return;
        }

        const message = await Message.create({
          activityId,
          sender: socket.user._id,
          text: text.trim(),
        });

        const populated = await message.populate('sender', 'name profilePhoto');

        // Broadcast to everyone in the room (including sender)
        io.to(activityId).emit('newMessage', {
          _id: populated._id,
          activityId,
          sender: {
            _id: populated.sender._id,
            name: populated.sender.name,
            profilePhoto: populated.sender.profilePhoto,
          },
          text: populated.text,
          createdAt: populated.createdAt,
        });
      } catch (err) {
        console.error('sendMessage error:', err);
        socket.emit('error', { message: 'Failed to send message.' });
      }
    });

    socket.on('disconnect', () => {});
  });

  return io;
}
