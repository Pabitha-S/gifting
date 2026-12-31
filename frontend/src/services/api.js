
import axios from "axios";

const API = axios.create({
  baseURL: "http://localhost:8080/api",
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 60000,
});

export const sendChatMessage = async (messages) => {
  const response = await API.post("/chat", {
    messages: messages.map((message) => ({
      role: message.role,
      text: message.text,
    })),
  });

  return response.data.reply;
};

export default API;
