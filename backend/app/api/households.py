from typing import Any
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.database import get_db
from app.models.models import Household, User
from app.schemas.schemas import HouseholdCreate, Household as HouseholdSchema

router = APIRouter()

@router.post("", response_model=HouseholdSchema)
def create_household(
    household_in: HouseholdCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Any:
    if current_user.household_id is not None:
        raise HTTPException(status_code=400, detail="User already belongs to a household.")
    
    db_household = Household(name=household_in.name)
    db.add(db_household)
    db.commit()
    db.refresh(db_household)
    
    current_user.household_id = db_household.id
    db.commit()
    
    return db_household

@router.get("/me", response_model=HouseholdSchema)
def get_my_household(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Any:
    if current_user.household_id is None:
        raise HTTPException(status_code=404, detail="User does not belong to any household.")
    
    household = db.query(Household).filter(Household.id == current_user.household_id).first()
    return household

@router.post("/join/{invite_code}", response_model=HouseholdSchema)
def join_household(
    invite_code: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Any:
    if current_user.household_id is not None:
        raise HTTPException(status_code=400, detail="User already belongs to a household.")
    
    household = db.query(Household).filter(Household.invite_code == invite_code).first()
    if not household:
        raise HTTPException(status_code=404, detail="Household not found with this invite code.")
    
    current_user.household_id = household.id
    db.commit()
    
    return household