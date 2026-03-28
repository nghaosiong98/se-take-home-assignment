import app from './server.js';

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`McDonald's Order Controller running on http://localhost:${PORT}`);
  console.log('');
  console.log('Endpoints:');
  console.log('  POST   /orders   { "type": "normal" | "vip" }  — Add an order');
  console.log('  POST   /bots                                    — Add a cooking bot');
  console.log('  DELETE /bots                                    — Remove the newest bot');
  console.log('  GET    /state                                   — View current state');
});
