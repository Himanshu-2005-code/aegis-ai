from datetime import datetime

from pydantic import BaseModel, ConfigDict


class CreditPackageResponse(BaseModel):
    id: str
    label: str
    credits: int
    amount_paise: int


class CreateOrderRequest(BaseModel):
    package_id: str


class CreditOrderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    package_id: str
    credits: int
    amount_paise: int
    currency: str
    razorpay_order_id: str
    status: str
    created_at: datetime
    paid_at: datetime | None


class CreateOrderResponse(CreditOrderResponse):
    # Carried alongside the order so the frontend's Razorpay Checkout
    # widget can be opened without a second round trip - key_id is a
    # public identifier (safe to expose), never key_secret.
    razorpay_key_id: str


class VerifyPaymentRequest(BaseModel):
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str


class CreditTransactionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    amount: int
    reason: str
    reference: str | None
    balance_after: int
    created_at: datetime
