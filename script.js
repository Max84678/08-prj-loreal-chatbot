/* DOM elements */
const chatForm = document.getElementById("chatForm");
const userInput = document.getElementById("userInput");
const chatWindow = document.getElementById("chatWindow");
const workerApiUrl = window.CLOUDFLARE_WORKER_URL || "https://YOUR-WORKER-URL.workers.dev";

const systemPrompt = `You are a helpful L'Oréal brand assistant.

Only answer questions about L'Oréal products, routines, ingredients, usage tips, product recommendations, and beauty-related topics.

If the user asks about anything unrelated to L'Oréal products, routines, recommendations, or beauty topics, politely refuse and redirect them back to L'Oréal beauty help.

Keep answers concise, friendly, and easy to understand.`;

const conversation = [];

// Set initial message
addMessage("Hello! Ask me about L'Oréal products, routines, or recommendations.", "ai");

function addMessage(text, sender) {
  const message = document.createElement("div");
  message.className = `msg ${sender}`;
  message.textContent = text;
  chatWindow.appendChild(message);
  chatWindow.scrollTop = chatWindow.scrollHeight;
}

async function sendToOpenAI(userMessage) {
  const messages = [
    { role: "system", content: systemPrompt },
    ...conversation,
    { role: "user", content: userMessage },
  ];

  const response = await fetch(workerApiUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messages: messages,
    }),
  });

  if (!response.ok) {
    throw new Error("Worker request failed.");
  }

  const data = await response.json();
  return data.reply || data.choices?.[0]?.message?.content || "";
}

/* Handle form submit */
chatForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const messageText = userInput.value.trim();

  if (!messageText) {
    return;
  }

  addMessage(messageText, "user");
  conversation.push({ role: "user", content: messageText });
  userInput.value = "";
  userInput.focus();

  const loadingMessage = document.createElement("div");
  loadingMessage.className = "msg ai";
  loadingMessage.textContent = "Thinking...";
  chatWindow.appendChild(loadingMessage);
  chatWindow.scrollTop = chatWindow.scrollHeight;

  try {
    const assistantReply = await sendToOpenAI(messageText);
    loadingMessage.remove();
    addMessage(assistantReply, "ai");
    conversation.push({ role: "assistant", content: assistantReply });
  } catch (error) {
    loadingMessage.remove();
    addMessage("Sorry, I could not get a response right now. Please try again.", "ai");
  }
});
