import os, psycopg
from psycopg.rows import dict_row
from dotenv import load_dotenv
from psycopg_pool import ConnectionPool

load_dotenv()

pool = ConnectionPool(os.getenv("DATABASE_URL"),kwargs={"row_factory":dict_row})


def get_db():
    return pool.connection()


def create_chat(title):
    with get_db() as conn:
        row = conn.execute(
            "INSERT INTO chats (title) VALUES (%s) RETURNING id",
            (title,),
        ).fetchone()
        return row["id"]


def list_chats():
    with get_db() as conn:
        return conn.execute(
            "SELECT id, title, created_at FROM chats ORDER BY id DESC"
        ).fetchall()


def add_message(chat_id, role, content):
    with get_db() as conn:
        conn.execute(
            "INSERT INTO messages (chat_id, role, content) VALUES (%s, %s, %s)",
            (chat_id, role, content),
        )


def get_messages(chat_id, limit):
    with get_db() as conn:
        rows = conn.execute(
            "SELECT role, content FROM messages WHERE chat_id = %s ORDER BY id DESC LIMIT %s",
            (chat_id, limit),
        ).fetchall()
    return rows[::-1]


def delete_chat(chat_id):
    with get_db() as conn:
        conn.execute(
            "DELETE FROM chats WHERE id = %s",
            (chat_id,),
        )
    return {"deleted": chat_id}

def chat_exists(chat_id):

    with get_db() as conn:
        row = conn.execute(
            "SELECT 1 FROM chats WHERE id = %s",
            (chat_id,)
        ).fetchone()
    return row is not None


def update_chat_title(chat_id,title):
    with get_db() as conn:
        conn.execute(
            "UPDATE chats SET title = %s WHERE id = %s",
            (title,chat_id),
        )

def list_memories():
    with get_db() as conn:
        return conn.execute(
            "SELECT id, content FROM memories ORDER BY id"
        ).fetchall()
    


def add_memory(content):
    with get_db() as conn:
        row = conn.execute(
            "INSERT INTO memories (content) VALUES (%s) RETURNING id",
            (content,),

        ).fetchone()

        return row["id"] 


def update_memory(memory_id,content):
    with get_db() as conn:
        conn.execute(
            "UPDATE memories SET content = %s WHERE id = %s",
            (content,memory_id,),
        )
    return {"updated": memory_id}
        



def delete_memory(memory_id):
    with get_db() as conn:
        conn.execute(
            "DELETE FROM memories WHERE id = %s",
            (memory_id,),
        )
    return {"deleted": memory_id}


def count_today_questions():
    with get_db() as conn:
        row = conn.execute(
            """
            SELECT count(*) AS n FROM messages
            WHERE role = 'user'
            AND created_at >= (date_trunc('day', now() AT TIME ZONE 'Asia/Kolkata') AT TIME ZONE 'Asia/Kolkata')
            """
        ).fetchone()
    return row["n"]
