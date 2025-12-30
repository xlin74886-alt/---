import pymysql
from dbutils.pooled_db import PooledDB

POOL = PooledDB(
    creator=pymysql,
    maxconnections=10,
    mincached=2,
    maxcached=2,
    blocking=True,
    setsession=[],
    ping=0,
    host='localhost',port=3306,user='root',passwd='123456',db='cutalysis',charset='utf8',cursorclass=pymysql.cursors.DictCursor # type: ignore
)

def db(func):
    def wrapper(sql: str, params: tuple|list):
        conn = POOL.connection()
        cur = conn.cursor()
        try:
            if isinstance(params, tuple):
                cur.execute(sql, params)
            else:
                cur.executemany(sql, params)
            res = func(cur, conn)
        except Exception as e:
            conn.rollback()
            raise e
        finally:
            cur.close()
            conn.close()
        return res
    return wrapper

@db
def select(cur, conn):
    result = cur.fetchone()
    return result

@db
def selist(cur, conn):
    result = cur.fetchall()
    return result

@db
def insert(cur, conn):
    conn.commit()
    last_insert_id = cur.lastrowid
    return last_insert_id

@db
def update(cur, conn):
    conn.commit()
    return cur.rowcount

@db
def delete(cur, conn):
    conn.commit()
    return cur.rowcount