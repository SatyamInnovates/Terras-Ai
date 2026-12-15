from fastapi import FastAPI , HTTPException
import os
import requests
from dotenv import load_dotenv
from pydantic import BaseModel

load_dotenv()
app = FastAPI()


api_key = os.getenv("GROQ_API_KEY")


class Parser(BaseModel):
    user_question : str 


@app.post("/chat")
def send_request(body: Parser):
    url = "https://api.groq.com/openai/v1/chat/completions"
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json", 
    } 
    payload = {
        "model":"openai/gpt-oss-120b",
        "messages": [{"role":"user","content":body.user_question}]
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
