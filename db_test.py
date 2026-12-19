# from db import *

# cid = create_chat("Test")
# add_message(cid, "user", "hello")
# add_message(cid, "assistant", "hi!")
# print(get_messages(cid, 20))
# print(delete_chat(cid))

from db import chat_exists
print(chat_exists(3))      
print(chat_exists(999))