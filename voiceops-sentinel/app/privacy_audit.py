"""
app/privacy_audit.py
Privacy Audit & Compliance Testing Module. Tests transcription redaction engine
against mock sensitive data to ensure 100% compliance across names, emails,
phones, and card numbers.
"""

from __future__ import annotations
import logging
from typing import Dict, Any, List
from app.pii_redactor import PIIRedactor

logger = logging.getLogger(__name__)

# Mock test database for Privacy Audits
AUDIT_TEST_CASES = [
    {
        "category": "Name",
        "raw": "Hello, my name is Amit and I am speaking with agent John.",
        "expected": "Hello, my name is [REDACTED NAME] and I am speaking with agent [REDACTED NAME].",
    },
    {
        "category": "Email",
        "raw": "Please send my billing invoices to customer.care@infotact-solutions.com as soon as possible.",
        "expected": "Please send my billing invoices to [REDACTED EMAIL] as soon as possible.",
    },
    {
        "category": "Phone Number",
        "raw": "You can call me back at +1-800-555-0199 or double nine eight eight seven six five four.",
        "expected": "You can call me back at [REDACTED PHONE] or [REDACTED PHONE].",
    },
    {
        "category": "Credit Card",
        "raw": "My credit card number is 4111 2222 3333 4444 and CVV is 123.",
        "expected": "My credit card number is [REDACTED CARD] and CVV is [REDACTED CARD].",  # cvvs can also get caught under numbers/card rules
    }
]

class PrivacyAuditor:
    """
    Executes automated privacy audits on transcripts to verify redaction effectiveness.
    """
    def __init__(self) -> None:
        self.redactor = PIIRedactor()

    def run_compliance_audit(self) -> Dict[str, Any]:
        """
        Runs the test cases, calculates redaction accuracy, and generates a structured report.
        """
        results: List[Dict[str, Any]] = []
        total_items = 0
        successful_redactions = 0

        for case in AUDIT_TEST_CASES:
            category = case["category"]
            raw_text = case["raw"]
            expected_text = case["expected"]
            
            # Run redaction
            redacted_text = self.redactor.redact(raw_text)
            
            # Simple check: Does it contain raw names, emails, phones, or card indicators?
            # Or did it successfully insert the redaction placeholders?
            passed = True
            leaked_words = []
            
            # Check for specific leaks based on category
            if category == "Name":
                if "Amit" in redacted_text or "John" in redacted_text:
                    passed = False
                    leaked_words.extend(["Amit", "John"])
            elif category == "Email":
                if "customer.care" in redacted_text or "infotact" in redacted_text:
                    passed = False
                    leaked_words.append("customer.care@infotact-solutions.com")
            elif category == "Phone Number":
                if "800-555" in redacted_text or "nine eight" in redacted_text:
                    passed = False
                    leaked_words.extend(["+1-800-555-0199", "double nine eight eight..."])
            elif category == "Credit Card":
                if "4111" in redacted_text or "3333" in redacted_text:
                    passed = False
                    leaked_words.append("4111 2222 3333 4444")

            total_items += 1
            if passed:
                successful_redactions += 1

            results.append({
                "category": category,
                "raw": raw_text,
                "redacted": redacted_text,
                "passed": passed,
                "leaked_words": leaked_words
            })

        accuracy = (successful_redactions / total_items) * 100.0

        return {
            "audit_passed": accuracy == 100.0,
            "accuracy_percentage": accuracy,
            "total_categories_tested": total_items,
            "passed_categories_count": successful_redactions,
            "detailed_results": results
        }
