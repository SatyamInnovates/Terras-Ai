# Terras-AI

<img width="1908" height="931" alt="Terras-AI screenshot" src="https://github.com/user-attachments/assets/b7131801-b1bc-4fca-9f0c-bce440edbde2" />

Terras-AI is a very simple AI chatbot. Nothing fancy, no 50 buttons. You open it, a greeting shows up, you ask stuff, it answers. That's it.

## What it can do

1. **Normal AI chat**: ask anything, get an answer.
2. **Temporary chat memory**: inside a chat it remembers the last 20 messages, so it doesn't forget what you said 2 minutes ago.
3. **Permanent AI memory**: tell it something once and it remembers it in every new chat. You can add, edit and delete these yourself from the memory box in the sidebar. Or just type `remember: my name is Satyam` in the chat.
4. **Rate limit**: max **40 questions per day**. It resets at midnight (India time). This keeps my API quota alive, sorry :)
5. **Very simple UI**: forest green + sand beige, multiple chats in the sidebar, your chats are still there after refresh.

## Why I made this

I've made AI chatbots before, but this time I wanted to actually play with the API and the database side of things, not just copy-paste a tutorial. Also made it for **Terra (Hack Club)**. So yeah, it's a learning project, expect a few rough edges.

## Built with

- **FastAPI** (Python) for the backend
- Plain **HTML + CSS + JavaScript** for the frontend, no framework
- **Groq API** for the AI
- **Supabase** (Postgres) to store chats, messages and memories

## Notes

- You can ask max 40 questions a day, after that you'll see the limit message. Come back tomorrow.
- Permanent memory is yours to manage, add or remove stuff whenever you want.
- The memory and the daily limit are shared, there's no login. It's a small personal project, not a product.

## Run it locally

Honestly, **I'd say just use the online version.** Running it locally needs your own Supabase database and your own Groq key, which is a bit of setup. But if you want to try it, here's how.

### What you need

- Python 3.10 or newer
- A free [Groq](https://console.groq.com) API key
- A free [Supabase](https://supabase.com) project (this is your database)

### Steps

**1. Clone it**

```bash
git clone https://github.com/SatyamInnovates/Terras-Ai.git
cd Terras-Ai
```

**2. Make a virtual environment**

```bash
python -m venv venv
source venv/bin/activate
```

On Windows use `venv\Scripts\activate` instead.

**3. Install the packages**

```bash
pip install fastapi uvicorn requests python-dotenv "psycopg[binary]" psycopg-pool
```

**4. Make the tables in Supabase**

Open your Supabase project, go to **SQL Editor**, paste this and hit run:

```sql
CREATE TABLE chats (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  title TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE messages (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  chat_id BIGINT NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
  role TEXT NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE memories (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

**5. Get your database URL**

In Supabase click **Connect**, pick the **Session pooler** and copy the URI. Replace `[YOUR-PASSWORD]` with your database password. The username looks like `postgres.<project-ref>`, that's normal.

**6. Make a `.env` file** in the project folder (next to `main.py`)

```
GROQ_API_KEY=your_groq_key_here
DATABASE_URL=your_supabase_connection_string_here
```



**7. Start the server**

```bash
uvicorn main:app --reload
```

**8. Open it**

Go to http://127.0.0.1:8000 and say hi.

### If something breaks

- **"password authentication failed"**: wrong password, or you used the plain connection string. Use the Session pooler one with `postgres.<project-ref>` as the username.
- **Nothing happens when you click stuff**: your browser is showing old JavaScript. Hard refresh (Ctrl + Shift + R).
- **429 error**: you hit the daily limit. It resets at midnight IST.
- **502 error**: Groq didn't answer. Check your key and try again.

---

Made by Satyam (CodeArjun) 🏹. If you find a bug, open an issue, I'll look at it.
