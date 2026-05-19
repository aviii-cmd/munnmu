import "dotenv/config";
import express from "express";
import { createServer } from "http";
import net from "net";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerOAuthRoutes } from "./oauth";
import { registerStorageProxy } from "./storageProxy";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { serveStatic, setupVite } from "./vite";

function isPortAvailable(port: number): Promise<boolean> {
  return new Promise(resolve => {
    const server = net.createServer();
    server.listen(port, () => {
      server.close(() => resolve(true));
    });
    server.on("error", () => resolve(false));
  });
}

async function findAvailablePort(startPort: number = 3000): Promise<number> {
  for (let port = startPort; port < startPort + 20; port++) {
    if (await isPortAvailable(port)) {
      return port;
    }
  }
  throw new Error(`No available port found starting from ${startPort}`);
}

async function startServer() {
  const app = express();
  const server = createServer(app);
  // Configure body parser with larger size limit for file uploads
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));
  registerStorageProxy(app);
  registerOAuthRoutes(app);

  // Streaming debate response endpoint (SSE)
  app.get("/api/debate/stream", async (req, res) => {
    const { sessionId, content } = req.query as { sessionId: string; content: string };
    if (!sessionId || !content) {
      res.status(400).json({ error: "Missing sessionId or content" });
      return;
    }

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders();

    try {
      const { streamGroqLLM } = await import("../groq");
      const { generateSystemPrompt, formatMessagesForLLM } = await import("../ai");
      const { getDebateSession, getSessionMessages } = await import("../db");

      const session = await getDebateSession(parseInt(sessionId));
      if (!session) {
        res.write(`data: [ERROR]\n\n`);
        res.end();
        return;
      }

      const history = await getSessionMessages(parseInt(sessionId));
      const conversationHistory = history.map((m) => ({
        sender: m.sender,
        content: m.content,
      }));

      const systemPrompt = generateSystemPrompt({
        committee: session.committee,
        country: session.country,
        topic: session.topic,
        aiDelegate: session.aiDelegate,
        userCountry: session.country,
      });

      const formattedMessages = formatMessagesForLLM(conversationHistory, systemPrompt);

      let fullResponse = "";
      for await (const chunk of streamGroqLLM(formattedMessages as any)) {
        fullResponse += chunk;
        res.write(`data: ${JSON.stringify({ chunk })}\n\n`);
      }

      // Persist the complete AI response to the database
      if (fullResponse) {
        const { addMessage } = await import("../db");
        await addMessage(parseInt(sessionId), "ai", fullResponse, "response");
      }

      res.write(`data: [DONE]\n\n`);
    } catch (err) {
      console.error("[Stream] Error:", err);
      res.write(`data: [ERROR]\n\n`);
    } finally {
      res.end();
    }
  });

  // tRPC API
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );
  // development mode uses Vite, production mode uses static files
  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  const preferredPort = parseInt(process.env.PORT || "3000");
  const port = await findAvailablePort(preferredPort);

  if (port !== preferredPort) {
    console.log(`Port ${preferredPort} is busy, using port ${port} instead`);
  }

  server.listen(port, () => {
    console.log(`Server running on http://localhost:${port}/`);
  });
}

startServer().catch(console.error);
