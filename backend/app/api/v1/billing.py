from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.config import settings
from app.db.session import get_db
from app.models.user import User
from app.schemas.billing import (
    CreateOrderRequest,
    CreateOrderResponse,
    CreditOrderResponse,
    CreditPackageResponse,
    CreditTransactionResponse,
    VerifyPaymentRequest,
)
from app.services.billing_service import (
    create_order,
    handle_webhook,
    list_packages,
    verify_and_credit_payment,
)
from app.services.credit_service import list_transactions_for_user
from app.services.errors import (
    OrderNotFoundError,
    PackageNotFoundError,
    PaymentGatewayError,
    PaymentVerificationError,
    RazorpayNotConfiguredError,
    WebhookSignatureError,
)

router = APIRouter(prefix="/billing", tags=["billing"])


@router.get("/packages", response_model=list[CreditPackageResponse])
def list_packages_endpoint() -> list[dict]:
    return list_packages()


@router.post("/orders", response_model=CreateOrderResponse, status_code=status.HTTP_201_CREATED)
def create_order_endpoint(
    body: CreateOrderRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> CreateOrderResponse:
    try:
        order = create_order(db, current_user.id, body.package_id)
    except PackageNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    except RazorpayNotConfiguredError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc
    except PaymentGatewayError as exc:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(exc)) from exc

    return CreateOrderResponse(
        **CreditOrderResponse.model_validate(order).model_dump(),
        razorpay_key_id=settings.RAZORPAY_KEY_ID,
    )


@router.post("/verify", response_model=CreditOrderResponse)
def verify_payment_endpoint(
    body: VerifyPaymentRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> CreditOrderResponse:
    try:
        return verify_and_credit_payment(
            db,
            current_user.id,
            razorpay_order_id=body.razorpay_order_id,
            razorpay_payment_id=body.razorpay_payment_id,
            razorpay_signature=body.razorpay_signature,
        )
    except OrderNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    except PaymentVerificationError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc


@router.get("/transactions", response_model=list[CreditTransactionResponse])
def list_transactions_endpoint(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[CreditTransactionResponse]:
    return list_transactions_for_user(db, current_user.id)


@router.post("/webhook", status_code=status.HTTP_200_OK)
async def razorpay_webhook_endpoint(request: Request, db: Session = Depends(get_db)) -> dict:
    payload = await request.body()
    signature = request.headers.get("X-Razorpay-Signature", "")
    try:
        handle_webhook(db, payload=payload, signature=signature)
    except WebhookSignatureError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    return {"status": "ok"}
