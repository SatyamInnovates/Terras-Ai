const chathistory = []


const form = document.getElementById("chat-form");
const input = document.getElementById("msg");
const messages = document.getElementById("messages");
const sendButton = document.getElementById("send-button");

function addMessage(text, role) {
    const message = document.createElement("div");
    message.className = `message ${role}`;
    message.textContent = text;
    messages.appendChild(message);
    messages.scrollTop = messages.scrollHeight;
}

form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const question = input.value.trim();
    if (!question) return;

    addMessage(question, "user");
    input.value = "";
    input.disabled = true;
    sendButton.disabled = true;
    sendButton.textContent = "...";



    try {
        const res = await fetch("/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ user_question: question , history:chathistory})
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || "Something went wrong");
        addMessage(data.reply, "assistant");

        chathistory.push({ role: "user", content: question });
        chathistory.push({ role: "assistant", content: data.reply });
        
    } catch (error) {
        addMessage(`Error: ${error.message}`, "error");
    } finally {
        input.disabled = false;
        sendButton.disabled = false;
        sendButton.textContent = "Send";
        input.focus();
    }
});


