import json
import threading

from redis import ConnectionPool, StrictRedis

POOL = ConnectionPool(host='localhost', port=6379, db=1, max_connections=20)

lastThread: threading.Thread|None = None

def add_task(task_data):
    global lastThread
    with StrictRedis(connection_pool=POOL) as conn:
        conn.lpush("task_queue", json.dumps(task_data))
    # 判断后台是否有任务
    if not lastThread or not lastThread.is_alive():
        # 启动后台线程处理任务
        print("start process_task")
        thread = threading.Thread(target=process_task, daemon=True)
        thread.start()
        lastThread = thread

def process_task():
    with StrictRedis(connection_pool=POOL) as conn:
        task_data = conn.rpop("task_queue")
    if task_data:
        task_data = json.loads(task_data)
        task_methods[ task_data["task_type"] ](task_data)
        process_task()
