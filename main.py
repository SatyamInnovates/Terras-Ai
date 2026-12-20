from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import os
import requests
from dotenv import load_dotenv
from pydantic import BaseModel,Field
from fastapi.staticfiles import StaticFiles
from db import create_chat, list_chats, get_messages, add_message, delete_chat,chat_exists,update_chat_title,add_memory,update_memory,delete_memory,list_memories,count_today_questions


load_dotenv()
app = FastAPI()


app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://127.0.0.1:5500", "http://localhost:5500"],
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)


@app.post("/chats")
def new_chat():
    chat_id = create_chat("New Chat")
    return {"id":chat_id}


@app.get("/chats")
def get_chats():
    return list_chats()

@app.get("/chats/{chat_id}/messages")
def get_messages_from_chat(chat_id:int,limit:int = 20):
    return get_messages(chat_id,limit)


@app.delete("/chats/{chat_id}")
def remove_chat(chat_id:int):
    return delete_chat(chat_id)

class MemoryIn(BaseModel):
    content: str = Field(min_length=1,max_length=300)


@app.post("/memories")
def new_memory(body:MemoryIn):
    return {"id":add_memory(body.content)}



@app.get("/memories")
def get_memories():
    return list_memories()


@app.put("/memories/{memory_id}")
def put_memory(memory_id:int,body : MemoryIn):
    return update_memory(memory_id,body.content)


@app.delete("/memories/{memory_id}")
def remove_memory(memory_id:int):
    return delete_memory(memory_id)



app.mount("/frontend", StaticFiles(directory="frontend"))

api_key = os.getenv("GROQ_API_KEY")
DAILY_LIMIT = 40

class Parser(BaseModel):
    user_question : str = Field(max_length=500)
    chat_id : int



@app.post("/chat")
def send_request(body: Parser):
    if not chat_exists(body.chat_id):
        raise HTTPException(status_code=404, detail="Chat not found")

    messages_list = get_messages(body.chat_id, 20)
    if body.user_question.lower().startswith("remember:"):
        content = body.user_question[9:].strip()
        if not content:
            raise HTTPException(status_code=400,detail="Nothing to remeber")
        if len(content) > 300:
            raise HTTPException(status_code=400,detail="Memory too long (max 300)")
        add_memory(content)
        reply = f"Saved to memory : {content}"
        add_message(body.chat_id,"user",body.user_question)
        add_message(body.chat_id,"assistant",reply)
        if not messages_list:
            update_chat_title(body.chat_id, body.user_question[:30])
        return {"reply": reply}
    if count_today_questions() >= DAILY_LIMIT:
        raise HTTPException(status_code=429,detail="daily limit reached (20 questions)")
    memories = list_memories()
    budget = 2000
    kept = []
    total = 0


    for m in reversed(memories):
        if total + len(m["content"]) > budget:
            break
        kept.append(m["content"])
        total += len(m["content"])
    kept.reverse()

    messages = []

    if kept:
        facts = "; ".join(kept)
        messages.append({
            "role":"system",
            "content":f"Facts the user asked you to remember: {facts}",
        })

    messages += messages_list
    messages.append({"role":"user","content":body.user_question})
    url = "https://api.groq.com/openai/v1/chat/completions"
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
    }
    payload = {
        "model": "openai/gpt-oss-120b",
        "messages": messages,
        "max_tokens": 2000,
    }

    try:
        response = requests.post(url, headers=headers, json=payload, timeout=30)
    except Exception as e:
        print(f"API Error : {e}")
        raise HTTPException(status_code=502, detail="Can't reach AI")

    if response.status_code != 200:
        print(response.text)
        raise HTTPException(502, "AI refused")

    ai_response = response.json()["choices"][0]["message"]["content"]
    add_message(body.chat_id, "user", body.user_question)
    add_message(body.chat_id, "assistant", ai_response)
    if not messages_list:
        update_chat_title(body.chat_id, body.user_question[:30])
    return {"reply": ai_response}



app.mount("/", StaticFiles(directory="frontend", html=True))


