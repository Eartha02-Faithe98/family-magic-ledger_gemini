import os
import uuid
from typing import Any
from fastapi import APIRouter, Depends, File, UploadFile, HTTPException
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.database import get_db
from app.models.models import User
from app.services.ocr_service import OCRService

router = APIRouter()

UPLOAD_DIR = "static/uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

@router.post("/upload")
def upload_receipt(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user)
) -> Any:
    if not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="File must be an image")

    file_extension = file.filename.split(".")[-1]
    filename = f"{uuid.uuid4()}.{file_extension}"
    file_path = os.path.join(UPLOAD_DIR, filename)

    with open(file_path, "wb") as f:
        f.write(file.file.read())

    ocr_result = OCRService.extract_receipt_data(file_path)

    return {
        "filename": filename,
        "amount": ocr_result.get("amount"),
        "date": ocr_result.get("date"),
        "raw_text_preview": ocr_result.get("raw_text", "")[:100] + "..." if ocr_result.get("raw_text") else ""
    }