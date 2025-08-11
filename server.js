require('dotenv').config();
const app = require("./src/app");
const { createServer } = require("http");
const { Server } = require("socket.io");
const generateResponse = require('./src/service/ai.service');

function normalizePort(value) {
  if (!value) return 3001;
  // If someone mistakenly sets PORT to a URL, try to extract the port
  try {
    if (/^https?:\/\//i.test(value)) {
      const url = new URL(value);
      return Number(url.port) || 3001;
    }
  } catch (_) {}
  const port = parseInt(value, 10);
  return Number.isNaN(port) ? 3001 : port;
}

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

const chatHistory = [
// {
//     role:"user",
//     parts:[{text:'who is the current prime minister'}]

// },
// {
//   role:"model",
//   parts:[
//     {
//       text:"Curent prime minister is narandra modi"
//     },
//   ],
// }
];

io.on("connection",(socket)=>{   //io = server socket = a single user   
    console.log("a user connected"); //Event Based communication

    socket.on("disconnect",()=>{
        console.log("a user disconnected");
    });

  socket.on('ai-message',async(data)=>{
    console.log("AI message received:", data);

    chatHistory.push({
      role:"user",
      parts:[{text:data}]
    });

    try {
      const mama = await generateResponse(chatHistory);
      chatHistory.push({
        role:"model",
        parts:[{text:mama}]
      });
      
      // Send the response back to the client
      socket.emit('ai-response', mama);
      console.log("AI response sent:", mama);
    } catch (error) {
      console.error("Error generating response:", error);
      socket.emit('ai-response', 'Error generating response');
    }
  });
});

const PORT = normalizePort(process.env.PORT);

httpServer.on('error', (error) => {
  if (error.syscall !== 'listen') throw error;
  const bind = typeof PORT === 'string' ? `Pipe ${PORT}` : `Port ${PORT}`;
  switch (error.code) {
    case 'EACCES':
      console.error(`${bind} requires elevated privileges.`);
      process.exit(1);
      break;
    case 'EADDRINUSE':
      console.error(`${bind} is already in use.`);
      console.error('Tip: On Windows PowerShell run: netstat -ano | findstr :'+PORT+' then taskkill /PID <pid> /F');
      process.exit(1);
      break;
    default:
      throw error;
  }
});

httpServer.listen(PORT, '0.0.0.0', () => {
  console.log(`server is running on port ${PORT}`);
});
