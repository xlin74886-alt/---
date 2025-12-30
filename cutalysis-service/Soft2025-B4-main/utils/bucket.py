import os

import boto3
from botocore.config import Config

class Bucket:
    def __init__(self, bucket_name: str):
        self.bucket_name = bucket_name
        if (bucket_name == "cutalysis"):
            self.accessKeyId = "bfb6fff32f4286ae13dd8f1e37b8a80b"
            self.secretAccessKey = "2765889aaa24a5b6d329e2632c36471cd863d6c0eacf64d3a9e7535aa7f5c7c2"
        else:
            self.accessKeyId = "54a6df9790db371508521110c1499269"
            self.secretAccessKey = "4c61c604d7a42215bbb0ee60bf950dfa30fa2b51cea34fbd8ce566c226405a7c"

        self.token = "1MOH0iDU-Ip6mvOAbr_VOMYxFxbU5tBTXAEphZiv"
        self.account_id = "dd2dc290b8e14bc8c3044d1bef60ee38"
        self.endPoint = "https://dd2dc290b8e14bc8c3044d1bef60ee38.r2.cloudflarestorage.com"
        self.id = "cutalysis"
        self.email = "Troissaw@qq.com"
        
        self.s3 = boto3.client(
            's3',
            aws_access_key_id=self.accessKeyId,
            aws_secret_access_key=self.secretAccessKey,
            endpoint_url=self.endPoint,
            config=Config(signature_version='s3v4')
        )


    def set_obj(self, body, key: str) -> bool:
        if isinstance(body, str):
            with open(body, 'rb') as b:
                res = self.s3.put_object(Bucket=self.bucket_name, Key=key, Body=b)
        else:
            res = self.s3.put_object(Bucket=self.bucket_name, Key=key, Body=body)
        return res['ResponseMetadata']['HTTPStatusCode'] == 200

    def del_obj(self, key: str) -> bool:
        res = self.s3.delete_object(Bucket=self.bucket_name, Key=key)
        return res['ResponseMetadata']['HTTPStatusCode'] == 200


    def upload_directory(self, local_path: str, s3_prefix: str = "") -> None:
        """
        上传完整文件夹结构到S3（包含文件夹自身）

        :param local_path: 要上传的本地文件夹路径（如：/data/my_folder）
        :param s3_prefix: S3目标前缀（如："backups/"）
        """
        # 规范路径格式
        normalized_path = os.path.normpath(local_path)

        # 获取文件夹基名（最后一级目录名）
        folder_name = os.path.basename(normalized_path)

        # 遍历所有文件
        for root, _, files in os.walk(normalized_path):
            for file in files:
                # 本地文件完整路径
                local_file = os.path.join(root, file)

                # 计算相对于源目录的路径
                relative_path = os.path.relpath(local_file, normalized_path)

                # 构建S3对象键（保留完整结构）
                s3_key = os.path.join(
                    s3_prefix,
                    folder_name,  # 包含文件夹自身
                    relative_path
                ).replace(os.path.sep, '/')

                # 上传文件
                if self.set_obj(local_file, s3_key):
                    print(f"✅ 成功上传 {local_file} -> {s3_key}")
                else:
                    print(f"❌ 上传失败 {local_file}")

cutalysis_Bucket = Bucket("cutalysis")
rag_Bucket = Bucket("rag-store")

if __name__ == '__main__':
    print('aaa', rag_Bucket.bucket_name)
    rag_Bucket.set_obj("T:/Download/倒车.png", "my_folder/倒车.png")
