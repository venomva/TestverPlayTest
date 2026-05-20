module.exports = function (io) {
  let counter = 0;
  let messages = [];

  io.on('connection', (socket) => {
    // Send current state
    socket.emit('counter:state', counter);
    socket.emit('chat:history', messages);

    socket.on('counter:inc', () => { counter++; io.emit('counter:state', counter); });
    socket.on('counter:dec', () => { counter--; io.emit('counter:state', counter); });
    socket.on('counter:reset', () => { counter = 0; io.emit('counter:state', counter); });

    socket.on('chat:send', (msg) => {
      const m = {
        id: Date.now() + Math.random(),
        user: msg.user || 'Anonymous',
        text: String(msg.text || '').slice(0, 280),
        time: new Date().toISOString()
      };
      messages.push(m);
      if (messages.length > 200) messages.shift();
      io.emit('chat:new', m);
    });

    // Stock ticker
    const tickerTimer = setInterval(() => {
      const data = ['AAPL','GOOG','TSLA','MSFT','AMZN'].map(s => ({
        symbol: s,
        price: (100 + Math.random() * 500).toFixed(2),
        change: (Math.random() * 4 - 2).toFixed(2)
      }));
      socket.emit('ticker', data);
    }, 1500);

    socket.on('disconnect', () => clearInterval(tickerTimer));
  });
};
