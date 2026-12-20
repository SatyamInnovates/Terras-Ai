const form = document.getElementById("chat-form");
const input = document.getElementById("msg");
const messages = document.getElementById("messages");
const sendButton = document.getElementById("send-button");
const chatList = document.getElementById("chat-list");
const newChatButton = document.getElementById("new-chat");
const deleteBox = document.getElementById("delete-box");
const deleteYes = document.getElementById("delete-yes");
const deleteNo = document.getElementById("delete-no");

let currentChatId = null;
let deleteId = null;
const apiBase = "http://127.0.0.1:8000";

function apiFetch(path, options) {
    return fetch(`${apiBase}${path}`, options);
}

function addMessage(text, role) {
    const message = document.createElement("div");
    message.className = `message ${role}`;
    message.textContent = text;
    messages.appendChild(message);
    messages.scrollTop = messages.scrollHeight;
}


async function loadChats() {
    const res = await apiFetch("/chats");
    if (!res.ok) throw new Error(`Unable to load chats (${res.status})`);
    const chats = await res.json();
    chatList.innerHTML = "";
    chats.forEach((chat) => {
        const li = document.createElement("li");
        const title = document.createElement("span");
        title.textContent = chat.title;

        const del = document.createElement("button");
        del.className = "delete-btn"
        del.setAttribute("aria-label","Delete Chat");
        del.onclick = (event) => {
            event.stopPropagation();
            deleteChat(chat.id)
        };
        li.appendChild(title)
        li.appendChild(del);
        if (chat.id === currentChatId) li.className = "active";
        li.onclick = () => selectChat(chat.id);
        chatList.appendChild(li);
        li.dataset.id = chat.id;


    });
    return chats;
}

function markActive(id){
    document.querySelectorAll("#chat-list li").forEach((li) => {
        li.classList.toggle("actve",Number(li.dataset.id) === id);
        })
    }


async function selectChat(id) {
    currentChatId = id;
    localStorage.setItem("lastChat", id);
    markActive(id);
    messages.innerHTML = "";
    const res = await apiFetch(`/chats/${id}/messages`);
    if (!res.ok) throw new Error(`Unable to load chat (${res.status})`);
    const data = await res.json();
    if (id !== currentChatId) return;
    data.forEach((m) => addMessage(m.content, m.role));
}

async function deleteChat(id) {
    deleteId = id;
    deleteBox.hidden = false;
}

async function removeChat() {
    if (deleteId === null) return;
    const id = deleteId;
    deleteId = null;
    deleteBox.hidden = true;
    const res = await apiFetch(`/chats/${id}`, { method: "DELETE" });
    if (!res.ok) return;
    if (id === currentChatId) {
        currentChatId = null;
        localStorage.removeItem("lastChat");
        messages.innerHTML = "";
    }
    const chats = await loadChats();
    if (currentChatId === null && chats.length) await selectChat(chats[0].id);
}

deleteYes.onclick = removeChat;
deleteNo.onclick = () => {
    deleteId = null;
    deleteBox.hidden = true;
};





newChatButton.onclick = async () => {
    try {
        const res = await apiFetch("/chats", { method: "POST" });
        const data = await res.json();
        if (!res.ok || !data.id) {
            throw new Error(data.detail || `Unable to create chat (${res.status})`);
        }
        currentChatId = data.id;
        await loadChats();
        await selectChat(data.id)
    } catch (error) {
        console.error("New chat failed:", error);
    }
};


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
        if (currentChatId === null) {
            const created = await apiFetch("/chats", { method: "POST" });
            const chat = await created.json();
            currentChatId = chat.id;
            localStorage.setItem("lastChat", chat.id);
            await loadChats();
        }

        const res = await apiFetch("/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ chat_id: currentChatId, user_question: question })
        });

        const data = await res.json();
        if (!res.ok) {
            const detail = typeof data.detail === "string" ? data.detail : "Invalid request";
            throw new Error(`${res.status}: ${detail}`);
        }
        addMessage(data.reply, "assistant");
        await loadChats();
    } catch (error) {
        addMessage(`Error: ${error.message}`, "error");
    } finally {
        input.disabled = false;
        sendButton.disabled = false;
        sendButton.textContent = "Send";
        input.focus();
    }
});

async function init() {
    const chats = await loadChats();
    const saved = Number(localStorage.getItem("lastChat"));
    const found = chats.find((c) => c.id === saved);
    if (found) {
        await selectChat(found.id);
    } else if (chats.length) {
        await selectChat(chats[0].id);
    }
}

init();
