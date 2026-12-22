/*
  Connection of the site assistant to a real AI (Groq).
  The AI works when the site is opened through the local server:
      python3 tools/ai_server.py   →   http://localhost:8000
  The Groq key is kept in the file .env on this computer (never on GitHub, never in the browser).
  If the server is not running (for example index.html opened by double-click),
  the assistant uses the scripted answers from js/assistant-data.js.
  Set endpoint to "" to switch the AI off.
*/
window.AI_CONFIG = {
  endpoint: "http://localhost:8000/api/chat",
  timeoutMs: 20000
};
