from sqlalchemy import Column, Integer, String, Boolean, ForeignKey, Numeric, Date
from sqlalchemy.orm import relationship
import uuid
from app.database import Base

def generate_invite_code():
    return str(uuid.uuid4())[:8].upper()

class Household(Base):
    __tablename__ = "households"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)
    invite_code = Column(String, unique=True, index=True, default=generate_invite_code)
    
    users = relationship("User", back_populates="household")
    transactions = relationship("Transaction", back_populates="household")

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True)
    hashed_password = Column(String)
    household_id = Column(Integer, ForeignKey("households.id"), nullable=True)

    household = relationship("Household", back_populates="users")
    transactions = relationship("Transaction", back_populates="user")

class Transaction(Base):
    __tablename__ = "transactions"

    id = Column(Integer, primary_key=True, index=True)
    amount = Column(Numeric(10, 2), nullable=False)
    description = Column(String, index=True)
    date = Column(Date, nullable=False)
    category = Column(String, index=True)
    is_public = Column(Boolean, default=True) # True: 公帳, False: 私帳
    
    user_id = Column(Integer, ForeignKey("users.id"))
    household_id = Column(Integer, ForeignKey("households.id"))

    user = relationship("User", back_populates="transactions")
    household = relationship("Household", back_populates="transactions")