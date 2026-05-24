from typing import Any, Dict
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.api.deps import get_current_user
from app.database import get_db
from app.models.models import Transaction, User

router = APIRouter()

@router.get("/summary", response_model=Dict[str, Any])
def get_report_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
) -> Any:
    if current_user.household_id is None:
        return {"total_expenses": 0, "categories": {}}

    # 隱私過濾
    transactions = db.query(Transaction).filter(
        Transaction.household_id == current_user.household_id,
        (Transaction.is_public == True) | (Transaction.user_id == current_user.id)
    ).all()

    total_expenses = 0
    categories = {}

    for t in transactions:
        amount = float(t.amount)
        if amount > 0: # 假設大於0的金額也是支出，或者我們可以只統計特定類型的
            total_expenses += amount
            if t.category not in categories:
                categories[t.category] = 0
            categories[t.category] += amount

    return {
        "total_expenses": total_expenses,
        "categories": categories
    }