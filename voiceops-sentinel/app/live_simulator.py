"""
app/live_simulator.py
Simulated Live Feed Generator. Emits periodic events mimicking a real-time call
center transcription stream with live diarization, dynamic sentiment tracking,
and compliance flagging.
"""

from __future__ import annotations
import json
import time
from typing import Generator

# A highly realistic support call transcript split into turns
LIVE_CALL_TIMELINE = [
    {
        "speaker": "Agent",
        "text": "Thank you for contacting VoiceOps Support. My name is Alex, how can I help you today?",
        "sentiment": "Positive",
        "sentiment_score": 0.8,
        "compliance_flag": False,
        "reasons": []
    },
    {
        "speaker": "Customer",
        "text": "Hi Alex, I am calling because my credit card ending in 4111 was double-charged $45. This is unacceptable!",
        "sentiment": "Negative",
        "sentiment_score": -0.7,
        "compliance_flag": True,
        "reasons": ["Customer Frustration Detected", "PII Credit Card Detected"]
    },
    {
        "speaker": "Agent",
        "text": "I am very sorry to hear that. I completely understand your frustration. Let me check your account. Could you please confirm your email address?",
        "sentiment": "Neutral",
        "sentiment_score": 0.1,
        "compliance_flag": False,
        "reasons": []
    },
    {
        "speaker": "Customer",
        "text": "Yes, it is customer.care@infotact-solutions.com. Please refund my money right away.",
        "sentiment": "Neutral",
        "sentiment_score": 0.0,
        "compliance_flag": True,
        "reasons": ["PII Email Detected"]
    },
    {
        "speaker": "Agent",
        "text": "Thank you. I have located the double-charge in our billing system. I will process a refund to your card immediately.",
        "sentiment": "Positive",
        "sentiment_score": 0.6,
        "compliance_flag": False,
        "reasons": []
    },
    {
        "speaker": "Customer",
        "text": "Great, thank you. When will I see the refund back on my account?",
        "sentiment": "Positive",
        "sentiment_score": 0.4,
        "compliance_flag": False,
        "reasons": []
    },
    {
        "speaker": "Agent",
        "text": "It usually takes 3 to 5 business days. I will also email you a confirmation receipt now. Is there anything else I can assist with?",
        "sentiment": "Positive",
        "sentiment_score": 0.7,
        "compliance_flag": False,
        "reasons": []
    },
    {
        "speaker": "Customer",
        "text": "No, that's all. Thanks for sorting this out so quickly. Bye.",
        "sentiment": "Positive",
        "sentiment_score": 0.8,
        "compliance_flag": False,
        "reasons": []
    }
]

def generate_live_call_stream() -> Generator[str, None, None]:
    """
    Generates SSE events representing an active call center transcription stream.
    Delivers one segment turn every 2-3 seconds, calculating running metrics.
    """
    total_segments = len(LIVE_CALL_TIMELINE)
    sentiment_history = []
    action_items = []
    flagged_reasons = []

    yield f"data: {json.dumps({'event': 'start', 'message': 'Simulated Call Initiated...'})}\n\n"
    time.sleep(1.0)

    for idx, turn in enumerate(LIVE_CALL_TIMELINE):
        # Accumulate metrics
        sentiment_history.append(turn["sentiment_score"])
        avg_sentiment = sum(sentiment_history) / len(sentiment_history)
        
        # Heuristically add action items as they are spoken
        if "refund" in turn["text"].lower() and len(action_items) == 0:
            action_items.append("Process billing refund for double charge of $45")
        if "email you a confirmation" in turn["text"].lower() and len(action_items) == 1:
            action_items.append("Send refund confirmation receipt to customer email")
            
        if turn["compliance_flag"]:
            flagged_reasons.extend(turn["reasons"])

        # Create progress payload
        payload = {
            "event": "segment",
            "index": idx,
            "speaker": turn["speaker"],
            "text": turn["text"],
            "sentiment": turn["sentiment"],
            "sentiment_score": turn["sentiment_score"],
            "running_avg_sentiment": avg_sentiment,
            "action_items": action_items,
            "compliance_flags": list(set(flagged_reasons)),
            "latency_ms": 100 + (idx * 15), # simulated processing latency per segment
            "progress": ((idx + 1) / total_segments) * 100
        }
        
        yield f"data: {json.dumps(payload)}\n\n"
        # Simulate natural spacing between turns
        time.sleep(2.5)

    yield f"data: {json.dumps({'event': 'complete', 'message': 'Call Finished. Saved to logs.'})}\n\n"
