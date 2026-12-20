const jwt = require('jsonwebtoken');
const cfg = require('../config/env');
const User = require('../models/User');

let io = null;
function init(server) {
  const { Server } = require('socket.io');
  io = new Server(server, { cors: { origin: cfg.clientUrl } });
  io.use((socket, next) => {
    try {
      socket.user = jwt.verify(socket.handshake.auth?.token, cfg.jwtAccessSecret);
      next();
    } catch {
      next(new Error('unauthorized'));
    }
  });
  io.on('connection', async (socket) => {
    const user = await User.findById(socket.user.sub);
    if (!user) return socket.disconnect();
    if (user.role === 'INSTITUTION_ADMIN') socket.join(`inst:${user.institutionId}`);
    else if (['AICTE_ADMIN', 'AUDITOR'].includes(user.role)) socket.join('aicte');
  });
}
function emitUpdate(institutionId, payload = {}) {
  if (!io) return;
  io.to('aicte').to(`inst:${institutionId}`).emit('dashboard:update', { institutionId: String(institutionId), ...payload });
}
module.exports = { init, emitUpdate };
