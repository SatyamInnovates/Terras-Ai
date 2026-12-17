from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import os
import requests
from dotenv import load_dotenv
from pydantic import BaseModel,Field
from fastapi.staticfiles import StaticFiles

load_dotenv()
app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://127.0.0.1:5500", "http://localhost:5500"],
    allow_methods=["POST"],
    allow_headers=["*"],
)


app.mount("/frontend", StaticFiles(directory="frontend"))

api_key = os.getenv("GROQ_API_KEY")


class Parser(BaseModel):
    user_question : str = Field(max_length=500)
    history : list


@app.post("/chat")
def send_request(body: Parser):
    url = "https://api.groq.com/openai/v1/chat/completions"
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json", 
    } 
    allowed = {"user", "assistant"}
    clean = [
        m for m in body.history
        if isinstance(m, dict)
        and m.get("role") in allowed
        and isinstance(m.get("content"), str)
    ]


    recent = clean[-20:]
    messages = recent + [{"role": "user", "content": body.user_question}]
    payload = {
        "model":"openai/gpt-oss-120b",
        "messages": messages,
        "max_tokens":2000
    }

    try:
        response = requests.post(url,headers=headers,json=payload,timeout=15)
    except Exception as e:
        print(f"API Error : {e}")
        raise HTTPException(status_code=502,detail="Can't reach AI")
    

    if response.status_code != 200:
        print(response.text)
        raise HTTPException(502,"AI refused")

    ai_response = response.json()["choices"][0]["message"]["content"]

    return {"reply":ai_response}

app.mount("/",StaticFiles(directory="frontend",html=True))
