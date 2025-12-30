export default class DBStorage {
    private db: IDBDatabase | null = null
    constructor(
        private name: string,
        private version: number = 1
    ) { }
  
    // 处理数据，确保可以被克隆
    private sanitizeData<T>(data: T): T {
        return JSON.parse(JSON.stringify(data))
    }

    // 打开或创建数据库
    async open(stores: string[]): Promise<void> {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(this.name, this.version);
            
            request.onerror = () => {
                reject(request.error);
            };

            request.onsuccess = () => {
                this.db = request.result;
                resolve();
            };

            request.onupgradeneeded = (event) => {
                const db = request.result;
                
                // 创建对象仓库
                stores.forEach(storeName => {
                    if (!db.objectStoreNames.contains(storeName)) {
                        db.createObjectStore(storeName, { keyPath: 'id' });
                    }
                });
            };
        });
    }

    // 添加数据
    async add<T>(storeName: string, data: T): Promise<void> {
        if (!this.db) throw new Error('数据库未打开');

        return new Promise((resolve, reject) => {
            try {
                const sanitizedData = this.sanitizeData(data);
                const transaction = this.db!.transaction(storeName, 'readwrite');
                const store = transaction.objectStore(storeName);
                const request = store.add(sanitizedData);

                request.onerror = () => reject(request.error);
                request.onsuccess = () => resolve();
            } catch (error) {
                reject(error);
            }
        });
    }

    // 获取数据
    async get<T>(storeName: string, id: string): Promise<T | null> {
        if (!this.db) throw new Error('数据库未打开');

        return new Promise((resolve, reject) => {
            const transaction = this.db!.transaction(storeName, 'readonly');
            const store = transaction.objectStore(storeName);
            const request = store.get(id);

            request.onerror = () => reject(request.error);
            request.onsuccess = () => resolve(request.result);
        });
    }

    // 更新数据
    async update<T>(storeName: string, data: T): Promise<void> {
        if (!this.db) throw new Error('数据库未打开');

        return new Promise((resolve, reject) => {
            try {
                const sanitizedData = this.sanitizeData(data);
                const transaction = this.db!.transaction(storeName, 'readwrite');
                const store = transaction.objectStore(storeName);
                const request = store.put(sanitizedData);

                request.onerror = () => reject(request.error);
                request.onsuccess = () => resolve();
            } catch (error) {
                reject(error);
            }
        });
    }

    // 删除数据
    async delete(storeName: string, id: string): Promise<void> {
        if (!this.db) throw new Error('数据库未打开');

        return new Promise((resolve, reject) => {
            const transaction = this.db!.transaction(storeName, 'readwrite');
            const store = transaction.objectStore(storeName);
            const request = store.delete(id);

            request.onerror = () => reject(request.error);
            request.onsuccess = () => resolve();
        });
    }

    // 获取所有数据
    async getAll<T>(storeName: string): Promise<T[]> {
        if (!this.db) throw new Error('数据库未打开');

        return new Promise((resolve, reject) => {
            const transaction = this.db!.transaction(storeName, 'readonly');
            const store = transaction.objectStore(storeName);
            const request = store.getAll();

            request.onerror = () => reject(request.error);
            request.onsuccess = () => resolve(request.result);
        });
    }

    // 关闭数据库
    close(): void {
        if (this.db) {
            this.db.close();
            this.db = null;
        }
    }
}