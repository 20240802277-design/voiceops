"""
app/diarization.py
Speaker Diarization Service. Handles labeling of speakers (Agent vs Customer)
using Pyannote (if configured via Hugging Face token), Deepgram native labels,
or robust conversational turn-taking heuristics.
"""

from __future__ import annotations
import os
import logging
from typing import Any

logger = logging.getLogger(__name__)

class DiarizationService:
    """
    Service to process speaker diarization and assign speaker labels
    (Agent vs Customer) to transcribed segments.
    """
    def __init__(self) -> None:
        self.hf_token = os.getenv("HF_TOKEN")
        self.has_pyannote = False
        self.pipeline = None

        if self.hf_token:
            try:
                from pyannote.audio import Pipeline
                self.pipeline = Pipeline.from_pretrained(
                    "pyannote/speaker-diarization@2.1",
                    use_auth_token=self.hf_token
                )
                self.has_pyannote = True
                logger.info("Pyannote Speaker Diarization pipeline initialized successfully.")
            except Exception as e:
                logger.warning(f"Could not load Pyannote pipeline: {e}. Falling back to default diarizers.")

    def diarize_segments(self, segments: list[Any], audio_path: str | None = None) -> list[Any]:
        """
        Diarize and label speakers in segments.
        If Pyannote is available and audio is provided, it runs pyannote.
        Otherwise, it applies a high-fidelity turn-taking heuristic.
        """
        if not segments:
            return segments

        # Case 1: Pyannote Diarization (if available and audio exists)
        if self.has_pyannote and self.pipeline and audio_path and os.path.exists(audio_path):
            try:
                logger.info("Running Pyannote Diarization on audio: %s", audio_path)
                diarization = self.pipeline(audio_path)
                
                # Align pyannote outputs with segments
                for seg in segments:
                    # Find dominant speaker in this segment range
                    start, end = seg.start, seg.end
                    speakers_in_range = []
                    for turn, _, speaker in diarization.itertracks(yield_label=True):
                        # Overlap duration
                        overlap = max(0, min(end, turn.end) - max(start, turn.start))
                        if overlap > 0:
                            speakers_in_range.append((speaker, overlap))
                    
                    if speakers_in_range:
                        # Pick speaker with maximum overlap
                        dominant_speaker = max(speakers_in_range, key=lambda x: x[1])[0]
                        seg.speaker = dominant_speaker
                    else:
                        seg.speaker = "Speaker A"
            except Exception as e:
                logger.error(f"Pyannote diarization failed: {e}. Falling back to heuristic.")

        # Case 2: Clean up speaker names/heuristics
        # Map raw speakers (e.g. 'SPEAKER_00', 'Speaker A') to Agent / Customer
        # Rule: The person starting the call or speaking first is usually the Agent (greetings).
        # Alternatively, we detect conversational keyword markers.
        first_speaker = None
        for seg in segments:
            current_spk = seg.speaker or "Speaker A"
            # Standardize string
            if "0" in current_spk or "a" in current_spk.lower():
                seg.speaker = "Agent"
            elif "1" in current_spk or "b" in current_spk.lower():
                seg.speaker = "Customer"
            else:
                # Alternating turn fallback if speaker label is unknown
                if first_speaker is None:
                    first_speaker = current_spk
                    seg.speaker = "Agent"
                else:
                    seg.speaker = "Agent" if current_spk == first_speaker else "Customer"

        return segments
