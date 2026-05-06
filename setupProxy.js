const { createProxyMiddleware } = require('http-proxy-middleware');

module.exports = function(app) {
  // Proxy كل طلبات /api للـ backend
  app.use(
    '/api',
    createProxyMiddleware({
      target: 'http://127.0.0.1:5000',
      changeOrigin: true,
      logLevel: 'silent',
      onError: (err, req, res) => {
        console.error('Proxy error:', err.message);
        res.status(500).json({ message: 'خطأ في الاتصال بالسيرفر' });
      },
    })
  );

  // Proxy Socket.IO
  app.use(
    '/socket.io',
    createProxyMiddleware({
      target: 'http://127.0.0.1:5000',
      changeOrigin: true,
      ws: true,
      logLevel: 'silent',
    })
  );
};
