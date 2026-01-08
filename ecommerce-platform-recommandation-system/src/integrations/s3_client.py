"""
S3/MinIO client for ML model storage
"""

from typing import Any, Dict, List, Optional, BinaryIO
import io
import json

from minio import Minio
from minio.error import S3Error
from src.core.config import settings
from src.core.logging import get_logger

logger = get_logger(__name__)


class S3Client:
    """S3/MinIO client wrapper for model storage"""
    
    def __init__(self):
        self._client: Optional[Minio] = None
    
    def connect(self) -> None:
        """Connect to S3/MinIO"""
        try:
            self._client = Minio(
                settings.MINIO_ENDPOINT,
                access_key=settings.MINIO_ACCESS_KEY,
                secret_key=settings.MINIO_SECRET_KEY,
                secure=settings.MINIO_SECURE,
            )
            
            # Ensure bucket exists
            if not self._client.bucket_exists(settings.MINIO_BUCKET):
                self._client.make_bucket(settings.MINIO_BUCKET)
                logger.info("Created bucket", bucket=settings.MINIO_BUCKET)
            
            logger.info("Connected to S3/MinIO", endpoint=settings.MINIO_ENDPOINT)
        except Exception as e:
            logger.error("Failed to connect to S3/MinIO", error=str(e))
            raise
    
    @property
    def client(self) -> Minio:
        if not self._client:
            self.connect()
        return self._client
    
    def upload_model(
        self,
        model_name: str,
        version: str,
        model_data: bytes,
        metadata: Optional[Dict[str, str]] = None
    ) -> str:
        """Upload a model to S3"""
        try:
            object_name = f"models/{model_name}/{version}/model.pt"
            data = io.BytesIO(model_data)
            
            self.client.put_object(
                bucket_name=settings.MINIO_BUCKET,
                object_name=object_name,
                data=data,
                length=len(model_data),
                metadata=metadata,
            )
            
            # Also upload metadata
            if metadata:
                meta_object = f"models/{model_name}/{version}/metadata.json"
                meta_data = json.dumps(metadata).encode()
                self.client.put_object(
                    bucket_name=settings.MINIO_BUCKET,
                    object_name=meta_object,
                    data=io.BytesIO(meta_data),
                    length=len(meta_data),
                    content_type="application/json",
                )
            
            logger.info("Uploaded model", model=model_name, version=version)
            return object_name
        except S3Error as e:
            logger.error("Failed to upload model", error=str(e))
            raise
    
    def download_model(
        self,
        model_name: str,
        version: str
    ) -> Optional[bytes]:
        """Download a model from S3"""
        try:
            object_name = f"models/{model_name}/{version}/model.pt"
            response = self.client.get_object(
                bucket_name=settings.MINIO_BUCKET,
                object_name=object_name,
            )
            data = response.read()
            response.close()
            response.release_conn()
            logger.info("Downloaded model", model=model_name, version=version)
            return data
        except S3Error as e:
            logger.error("Failed to download model", error=str(e))
            return None
    
    def get_model_metadata(
        self,
        model_name: str,
        version: str
    ) -> Optional[Dict[str, Any]]:
        """Get model metadata"""
        try:
            object_name = f"models/{model_name}/{version}/metadata.json"
            response = self.client.get_object(
                bucket_name=settings.MINIO_BUCKET,
                object_name=object_name,
            )
            data = json.loads(response.read().decode())
            response.close()
            response.release_conn()
            return data
        except S3Error:
            return None
    
    def list_model_versions(self, model_name: str) -> List[str]:
        """List all versions of a model"""
        try:
            prefix = f"models/{model_name}/"
            objects = self.client.list_objects(
                bucket_name=settings.MINIO_BUCKET,
                prefix=prefix,
                recursive=False,
            )
            versions = []
            for obj in objects:
                # Extract version from path
                version = obj.object_name.replace(prefix, "").rstrip("/")
                if version:
                    versions.append(version)
            return sorted(versions, reverse=True)
        except S3Error as e:
            logger.error("Failed to list model versions", error=str(e))
            return []
    
    def get_latest_version(self, model_name: str) -> Optional[str]:
        """Get the latest version of a model"""
        versions = self.list_model_versions(model_name)
        return versions[0] if versions else None
    
    def delete_model(self, model_name: str, version: str) -> bool:
        """Delete a model version"""
        try:
            prefix = f"models/{model_name}/{version}/"
            objects = self.client.list_objects(
                bucket_name=settings.MINIO_BUCKET,
                prefix=prefix,
                recursive=True,
            )
            for obj in objects:
                self.client.remove_object(
                    bucket_name=settings.MINIO_BUCKET,
                    object_name=obj.object_name,
                )
            logger.info("Deleted model", model=model_name, version=version)
            return True
        except S3Error as e:
            logger.error("Failed to delete model", error=str(e))
            return False


# Singleton instance
s3_client = S3Client()
