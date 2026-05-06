const jwt = require('jsonwebtoken');
const User = require('../models/User');

module.exports = (io) => {
  // Authenticate socket connections
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) return next(new Error('Authentication required'));

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select('-password');
      if (!user) return next(new Error('User not found'));

      socket.user = user;
      next();
    } catch (error) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    const user = socket.user;
    console.log(`🔌 ${user.name} (${user.role}) connected: ${socket.id}`);

    // ── Join role-based rooms ──────────────────────────────────────────────────
    // Admins join "admins" room to receive all order events
    if (user.role === 'admin') {
      socket.join('admins');
      console.log(`👑 Admin ${user.name} joined admins room`);
    }

    // Clients join personal room for their order updates
    if (user.role === 'client') {
      socket.join(`client_${user._id}`);
      console.log(`👤 Client ${user.name} joined room client_${user._id}`);
    }

    // Drivers join personal room for delivery assignments
    if (user.role === 'driver') {
      socket.join(`driver_${user._id}`);
      console.log(`🛵 Driver ${user.name} joined room driver_${user._id}`);
    }

    // ── Driver: Update live location ──────────────────────────────────────────
    socket.on('updateDriverLocation', async ({ orderId, lat, lng }) => {
      try {
        const Order = require('../models/Order');
        const order = await Order.findById(orderId).populate('client', '_id');
        if (order && order.driver.toString() === user._id.toString()) {
          // Broadcast to client tracking this order
          io.to(`client_${order.client._id}`).emit('driverLocation', {
            orderId,
            location: { lat, lng },
            timestamp: new Date(),
          });
        }
      } catch (err) {
        console.error('Driver location update error:', err);
      }
    });

    // ── Acknowledge order notification read ───────────────────────────────────
    socket.on('markNotificationRead', (notificationId) => {
      // Could store read state in DB if needed
      socket.emit('notificationMarked', { id: notificationId });
    });

    socket.on('disconnect', () => {
      console.log(`❌ ${user.name} disconnected`);
    });
  });
};
