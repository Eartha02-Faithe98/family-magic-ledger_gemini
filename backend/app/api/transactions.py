from typing import Any, List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.database import get_db
from app.models.models import Transaction, User
from app.schemas.schemas import TransactionCreate, Transaction as TransactionSchema

router = APIRouter()

@router.post("", response_model=TransactionSchema)
def create_transaction(
    transaction_in: TransactionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Any:
    if current_user.household_id is None:
        raise HTTPException(status_code=400, detail="User must belong to a household to add a transaction.")
    
    db_transaction = Transaction(
        **transaction_in.dict(),
        user_id=current_user.id,
        household_id=current_user.household_id
    )
    db.add(db_transaction)
    db.commit()
    db.refresh(db_transaction)
    return db_transaction

@router.get("", response_model=List[TransactionSchema])
def get_transactions(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Any:
    if current_user.household_id is None:
        return []

    # 隱私過濾邏輯
    # 顯示所屬家庭的所有 is_public = True 交易
    # 僅顯示屬於目前登入使用者的 is_public = False 交易
    transactions = db.query(Transaction).filter(
        Transaction.household_id == current_user.household_id,
        (Transaction.is_public == True) | (Transaction.user_id == current_user.id)
    ).order_by(Transaction.date.desc(), Transaction.id.desc()).all()
    
    return transactions