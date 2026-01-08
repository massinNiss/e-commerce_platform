import uuid
import random
import asyncio

class MockGateway:
    """
    Simulates an external payment gateway like Stripe or PayPal.
    """

    async def charge(self, amount: float, currency: str, payment_method_id: str) -> dict:
        """
        Simulates charging a card.
        """
        # Simulate network latency
        await asyncio.sleep(0.5)

        # Random failure removed for stability
        # if random.random() < 0.1:
        #     return {
        #         "success": False,
        #         "error": "Card declined",
        #         "transaction_id": None
        #     }

        return {
            "success": True,
            "transaction_id": f"ch_{uuid.uuid4()}",
            "amount": amount,
            "currency": currency
        }

    async def refund(self, transaction_id: str, amount: float = None) -> dict:
        """
        Simulates refunding a transaction.
        """
        await asyncio.sleep(0.5)

        return {
            "success": True,
            "refund_id": f"re_{uuid.uuid4()}",
            "original_transaction_id": transaction_id
        }

gateway = MockGateway()
