const User = require('../models/User');

// Track online users: userId -> { socketId, role, name, connectedAt }
const onlineUsers = new Map();

const initSocket = (io) => {
  io.on('connection', (socket) => {
    console.log(`🔌 Socket connected: ${socket.id}`);

    socket.on('join', async ({ userId, role }) => {
      try {
        if (userId) {
          await User.findByIdAndUpdate(userId, { socketId: socket.id, lastSeen: new Date() });
          const user = await User.findById(userId).select('name role');
          if (user) {
            onlineUsers.set(userId, {
              socketId: socket.id,
              role: user.role,
              name: user.name,
              connectedAt: new Date()
            });
            // Broadcast updated online list to admins
            io.to('admins').emit('onlineUsersUpdate', getOnlineList());
          }
        }
        if (role === 'admin')  socket.join('admins');
        if (role === 'driver') socket.join('drivers');
        if (role === 'client' && userId) socket.join(`client_${userId}`);

        socket.userId = userId;
        socket.userRole = role;
        socket.emit('joined', { socketId: socket.id });
        console.log(`👤 [${role}] joined: ${userId}`);
      } catch (err) {
        console.error('Join error:', err.message);
      }
    });

    // Driver shares live GPS location
    socket.on('driverLocation', ({ orderId, lat, lng }) => {
      io.emit('driverLocationUpdate', { orderId, lat, lng, driverId: socket.userId });
    });

    socket.on('trackOrder', ({ orderId }) => socket.join(`order_${orderId}`));

    socket.on('disconnect', async () => {
      if (socket.userId) {
        try {
          await User.findByIdAndUpdate(socket.userId, { socketId: null, lastSeen: new Date() });
          onlineUsers.delete(socket.userId);
          io.to('admins').emit('onlineUsersUpdate', getOnlineList());
        } catch {}
      }
      console.log(`❌ Socket disconnected: ${socket.id}`);
    });
  });
};

const getOnlineList = () => {
  const list = [];
  onlineUsers.forEach((info, userId) => {
    list.push({ userId, ...info });
  });
  return list;
};

module.exports = { initSocket, getOnlineList, onlineUsers };
