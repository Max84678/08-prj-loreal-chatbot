/* DOM elements */
const chatForm = document.getElementById("chatForm");
const userInput = document.getElementById("userInput");
const chatWindow = document.getElementById("chatWindow");
const workerUrl = "https://small-band-b401.dash45678.workers.dev";
const chatHistoryKey = "loreal-chat-history";
const chatProfileKey = "loreal-chat-profile";

const baseSystemPrompt = `You are a helpful L'Oréal brand assistant.

Only answer questions about L'Oréal products, routines, ingredients, usage tips, product recommendations, and beauty-related topics.

If the user asks about anything unrelated to L'Oréal products, routines, recommendations, or beauty topics, politely refuse and redirect them back to L'Oréal beauty help.

Keep answers concise, friendly, and easy to understand.`;

let conversation = loadConversation();
let userProfile = loadUserProfile();

renderConversation();

if (!conversation.length) {
  addMessage("Hello! Ask me about L'Oréal products, routines, or recommendations.", "ai");
}

function addMessage(text, sender) {
  const row = document.createElement("div");
  row.className = `msg-row ${sender}`;

  const message = document.createElement("div");
  message.className = `msg ${sender}`;
  message.textContent = text;

  const label = document.createElement("span");
  label.className = "msg-label";
  label.textContent = sender === "user" ? "You" : "L'Oréal Assistant";

  row.appendChild(label);
  row.appendChild(message);
  chatWindow.appendChild(row);
  chatWindow.scrollTop = chatWindow.scrollHeight;
}

function loadConversation() {
  try {
    const savedConversation = localStorage.getItem(chatHistoryKey);
    return savedConversation ? JSON.parse(savedConversation) : [];
  } catch (error) {
    return [];
  }
}

function loadUserProfile() {
  try {
    const savedProfile = localStorage.getItem(chatProfileKey);
    return savedProfile ? JSON.parse(savedProfile) : {};
  } catch (error) {
    return {};
  }
}

function saveState() {
  localStorage.setItem(chatHistoryKey, JSON.stringify(conversation));
  localStorage.setItem(chatProfileKey, JSON.stringify(userProfile));
}

function renderConversation() {
  chatWindow.innerHTML = "";

  conversation.forEach((entry) => {
    addMessage(entry.content, entry.role === "assistant" ? "ai" : "user");
  });
}

function buildSystemPrompt() {
  const profileLines = [];

  if (userProfile.name) {
    profileLines.push(`User name: ${userProfile.name}.`);
  }

  if (userProfile.topics && userProfile.topics.length) {
    profileLines.push(`Recent topics: ${userProfile.topics.join(", ")}.`);
  }

  if (!profileLines.length) {
    return baseSystemPrompt;
  }

  return `${baseSystemPrompt}\n\nConversation context:\n${profileLines.join(" ")}`;
}

function updateUserProfile(messageText) {
  const nameMatch = messageText.match(/(?:my name is|i am|i'm|im)\s+([A-Za-z][A-Za-z'-]*)/i);

  if (nameMatch) {
    userProfile.name = nameMatch[1];
  }

  const topicText = messageText.toLowerCase();
  const topicKeywords = ["routine", "skin", "hair", "serum", "moisturizer", "cleanser", "foundation", "sunscreen", "fragrance", "makeup"];
  const matchedTopic = topicKeywords.find((topic) => topicText.includes(topic));

  if (matchedTopic) {
    userProfile.topics = userProfile.topics || [];
    if (!userProfile.topics.includes(matchedTopic)) {
      userProfile.topics = [...userProfile.topics.slice(-4), matchedTopic];
    }
  }

  saveState();
}

async function sendToOpenAI(userMessage) {
  const messages = [
    { role: "system", content: buildSystemPrompt() },
    ...conversation,
    { role: "user", content: userMessage },
  ];

  const response = await fetch(workerUrl, {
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
  updateUserProfile(messageText);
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
    saveState();
  } catch (error) {
    loadingMessage.remove();
    addMessage("Sorry, I could not get a response right now. Please try again.", "ai");
  }
});

userInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    chatForm.requestSubmit();
  }
});
