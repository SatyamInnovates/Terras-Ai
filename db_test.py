from db import add_memory, list_memories, update_memory, delete_memory, list_chats

chats_before = len(list_chats())

mid = add_memory("My name is Satyam")
print("after add:", list_memories())

update_memory(mid, "My name is Satyam Kumar")
print("after update:", list_memories())

delete_memory(mid)
print("after delete:", list_memories())

chats_after = len(list_chats())
print("chats untouched:", chats_before == chats_after)