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
        typeMessage(data.reply, "assistant");

        function typeMessage(text,role){
            const message = document.createElement("div");
            message.className = `message ${role}`;
            messages.appendChild(message);

            

            let index = 0;

            function type(){
                if (index < text.length){
                    message.textContent += text[index];
                    index++;
                    messages.scrollTop = messages.scrollHeight;

                    setTimeout(type,15)
                }
            }
            type()
        }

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


