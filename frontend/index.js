const form = document.getElementById("chat-form");
const input = document.getElementById("msg");
const messages = document.getElementById("messages");
const sendButton = document.getElementById("send-button");
const chatList = document.getElementById("chat-list");
const newChatButton = document.getElementById("new-chat");
const deleteBox = document.getElementById("delete-box");
const deleteYes = document.getElementById("delete-yes");
const deleteNo = document.getElementById("delete-no");
const memoryForm = document.getElementById("memory-form");
const memoryInput = document.getElementById("memory-input");
const memoryList = document.getElementById("memory-list");

let currentChatId = null;
let deleteId = null;
const apiBase = "";


function getGreeting(){
    const hour = new Date().getHours();
    const lines = ["What's up?","Ready when you are.","What you wanna cook?"];
    const line = lines[Math.floor(Math.random() * lines.length)];
    let part = "Good Evening";
    if (hour < 12) part = "Good Morning";
    else if (hour < 17) part = "Good afternoon";
    return `Hello ${part}! ${line}`
}

function showWelcome(){
    const w = document.createElement("div");
    w.className = "welcome";
    w.textContent = getGreeting();
    messages.appendChild(w);
}






function apiFetch(path, options) {
    return fetch(`${apiBase}${path}`, options);
}

function addMessage(text, role) {
    document.querySelector(".welcome")?.remove();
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

async function loadMemories() {
    const res = await apiFetch("/memories");
    if (!res.ok) throw new Error(`Unable to load memories (${res.status})`);
    const memories = await res.json();
    memoryList.textContent = "";
    memories.forEach((memory) => {
        const li = document.createElement("li");
        const text = document.createElement("span");
        text.textContent = memory.content;
        text.onclick = () => editMemory(memory, li, text);

        const del = document.createElement("button");
        del.className = "delete-btn";
        del.type = "button";
        del.setAttribute("aria-label", "Delete Memory");
        del.onclick = async () => {
            try {
                const res = await apiFetch(`/memories/${memory.id}`, { method: "DELETE" });
                if (!res.ok) throw new Error(`Unable to delete memory (${res.status})`);
                await loadMemories();
            } catch (error) {
                addMessage(`Error: ${error.message}`, "error");
            }
        };

        li.appendChild(text);
        li.appendChild(del);
        memoryList.appendChild(li);
    });
}



function editMemory(memory, li, text) {
    if (li.querySelector("input")) return;
    const editInput = document.createElement("input");
    editInput.value = text.textContent;
    editInput.maxLength = 300;
    editInput.setAttribute("aria-label", "Edit memory");
    li.replaceChild(editInput, text);
    editInput.focus();
    editInput.select();

    const cancel = () => li.replaceChild(text, editInput);
    const save = async () => {
        const content = editInput.value.trim();
        if (!content) {
            addMessage("Error: Memory cannot be empty", "error");
            editInput.focus();
            return;
        }
        try {
            const res = await apiFetch(`/memories/${memory.id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ content })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.detail || `Unable to update memory (${res.status})`);
            await loadMemories();
        } catch (error) {
            addMessage(`Error: ${error.message}`, "error");
        }
    };

    editInput.onkeydown = (event) => {
        if (event.key === "Enter") save();
        if (event.key === "Escape") cancel();
    };
}

function markActive(id){
    document.querySelectorAll("#chat-list li").forEach((li) => {
        li.classList.toggle("active",Number(li.dataset.id) === id);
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
    if (data.length === 0) showWelcome();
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
        await loadMemories()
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

memoryForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const content = memoryInput.value.trim();
    if (!content) {
        addMessage("Error: Memory cannot be empty", "error");
        return;
    }

    try {
        const res = await apiFetch("/memories", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ content })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || `Unable to save memory (${res.status})`);
        memoryInput.value = "";
        await loadMemories();
    } catch (error) {
        addMessage(`Error: ${error.message}`, "error");
    }
});

async function init() {
    try {
        await loadMemories();
        const chats = await loadChats();
        const saved = Number(localStorage.getItem("lastChat"));
        const found = chats.find((c) => c.id === saved);
        if (found) {
            await selectChat(found.id);
        } else if (chats.length) {
            await selectChat(chats[0].id);
        } else {
            showWelcome()
        }
    } catch (error) {
        addMessage(`Error: ${error.message}`, "error");
}}

const memoryDialog = document.getElementById("memory-dialog");
document.getElementById("open-memories").onclick = () => memoryDialog.showModal();
document.getElementById("close-memories").onclick = () => memoryDialog.close();
memoryDialog.addEventListener("click", (event) => {
    if (event.target === memoryDialog) memoryDialog.close();
});

init();
