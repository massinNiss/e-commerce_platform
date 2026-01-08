from fastapi_mail import FastMail, MessageSchema, ConnectionConfig, MessageType
from pydantic import EmailStr
from typing import List
import asyncio
from ..config import settings

# Load config from settings
conf = ConnectionConfig(
    MAIL_USERNAME = settings.MAIL_USERNAME,
    MAIL_PASSWORD = settings.MAIL_PASSWORD,
    MAIL_FROM = settings.MAIL_FROM,
    MAIL_PORT = settings.MAIL_PORT,
    MAIL_SERVER = settings.MAIL_SERVER,
    MAIL_STARTTLS = settings.MAIL_STARTTLS,
    MAIL_SSL_TLS = settings.MAIL_SSL_TLS,
    USE_CREDENTIALS = settings.USE_CREDENTIALS,
    VALIDATE_CERTS = settings.VALIDATE_CERTS
)

class EmailService:
    async def send_payment_confirmation(self, email: EmailStr, amount: float, currency: str, transaction_id: str):
        """
        Sends a payment confirmation email.
        Non-blocking with timeout - payment succeeds even if email fails.
        """
        html = f"""
        <html>
            <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
                <div style="max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
                    <h2 style="color: #4F46E5; text-align: center;">Payment Successful!</h2>
                    <p>Hello,</p>
                    <p>Your payment has been successfully processed.</p>
                    
                    <div style="background-color: #f9fafb; padding: 15px; border-radius: 5px; margin: 20px 0;">
                        <p><strong>Transaction ID:</strong> {transaction_id}</p>
                        <p><strong>Amount:</strong> {amount} {currency}</p>
                        <p><strong>Status:</strong> COMPLETED</p>
                    </div>

                    <p>Thank you for your purchase!</p>
                    <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
                    <p style="font-size: 12px; color: #666; text-align: center;">This is an automated message from Payment Service.</p>
                </div>
            </body>
        </html>
        """

        message = MessageSchema(
            subject="Payment Confirmation",
            recipients=[email],
            body=html,
            subtype=MessageType.html
        )

        # Fire-and-forget with timeout - don't block payment
        try:
            fm = FastMail(conf)
            # 5 second timeout for email sending
            await asyncio.wait_for(fm.send_message(message), timeout=5.0)
            print(f"Email sent to {email}")
        except asyncio.TimeoutError:
            print(f"Email timeout for {email} - skipping (payment still successful)")
        except Exception as e:
            print(f"Failed to send email to {email}: {e} - skipping (payment still successful)")

email_service = EmailService()

