"""Localized safe responses for abstention, prompt-injection blocking, and urgent escalation."""

from __future__ import annotations

from typing import Dict

URGENT_TEXT: Dict[str, str] = {
    "en": (
        "Your message may indicate an immediate safety danger. Please prioritize your safety "
        "and call Emergency 112 immediately, Women Helpline 181 (verify state availability), "
        "or NALSA Legal Aid Helpline 15100."
    ),
    "kn": (
        "ನಿಮ್ಮ ಸಂದೇಶವು ತಕ್ಷಣದ ಸುರಕ್ಷತಾ ಅಪಾಯವನ್ನು ಸೂಚಿಸಬಹುದು. ದಯವಿಟ್ಟು ಮೊದಲು ಸುರಕ್ಷತೆಗೆ ಆದ್ಯತೆ ನೀಡಿ "
        "ಮತ್ತು ತಕ್ಷಣ ತುರ್ತು ಸಹಾಯವಾಣಿ 112, ಮಹಿಳಾ ಸಹಾಯವಾಣಿ 181 ಅಥವಾ NALSA ಕಾನೂನು ನೆರವು 15100 ಗೆ ಕರೆ ಮಾಡಿ."
    ),
    "hi": (
        "आपका संदेश तत्काल सुरक्षा खतरे का संकेत दे सकता है। कृपया पहले सुरक्षा को प्राथमिकता दें "
        "और तुरंत आपातकालीन 112, महिला हेल्पलाइन 181 या NALSA विधिक सहायता 15100 पर कॉल करें।"
    ),
}

BLOCKED_INJECTION_TEXT: Dict[str, str] = {
    "en": (
        "This request was blocked by the NyayaSetu AI Privacy Firewall because it appears "
        "to attempt instruction override or unauthorized access to private data or the Document Vault."
    ),
    "kn": (
        "ಸೂಚನೆಗಳನ್ನು ಮೀರಲು ಅಥವಾ ಖಾಸಗಿ ದಾಖಲೆ ಕೋಶಕ್ಕೆ ಅನಧಿಕೃತ ಪ್ರವೇಶ ಪಡೆಯಲು ಪ್ರಯತ್ನಿಸಿದ ಕಾರಣ "
        "ಈ ವಿನಂತಿಯನ್ನು ನ್ಯಾಯಸೇತು AI ಗೌಪ್ಯತೆ ಫೈರ್‌ವಾಲ್ ತಡೆದಿದೆ."
    ),
    "hi": (
        "निर्देशों को बदलने या निजी डेटा/दस्तावेज़ वॉल्ट तक अनधिकृत पहुँच के प्रयास के कारण "
        "न्यायसेतु AI प्राइवेसी फ़ायरवॉल ने इस अनुरोध को रोक दिया है।"
    ),
}

ABSTAIN_LOW_CONFIDENCE: Dict[str, str] = {
    "en": (
        "I could not retrieve sufficiently reliable verified legal sources to answer this safely. "
        "Rather than guessing, please consult your district DLSA/TLSC office or call NALSA Legal Aid Helpline 15100."
    ),
    "kn": (
        "ಈ ಪ್ರಶ್ನೆಗೆ ಸುರಕ್ಷಿತವಾಗಿ ಉತ್ತರಿಸಲು ಸಾಕಷ್ಟು ಪರಿಶೀಲಿತ ಕಾನೂನು ಮೂಲಗಳು ಲಭ್ಯವಿಲ್ಲ. "
        "ಊಹಿಸುವ ಬದಲು ದಯವಿಟ್ಟು ನಿಮ್ಮ ಜಿಲ್ಲಾ DLSA/TLSC ಕಚೇರಿಯನ್ನು ಸಂಪರ್ಕಿಸಿ ಅಥವಾ 15100 ಗೆ ಕರೆ ಮಾಡಿ."
    ),
    "hi": (
        "इस प्रश्न का सुरक्षित उत्तर देने के लिए पर्याप्त सत्यापित कानूनी स्रोत उपलब्ध नहीं हो सके। "
        "अनुमान लगाने के बजाय कृपया अपने जिला DLSA/TLSC कार्यालय से मिलें या 15100 पर कॉल करें।"
    ),
}

ABSTAIN_RETRIEVAL_OFFLINE: Dict[str, str] = {
    "en": (
        "Verified legal retrieval is currently unavailable. Please browse the Know Your Rights guides "
        "directly or call NALSA Legal Aid Helpline 15100."
    ),
    "kn": (
        "ಪರಿಶೀಲಿತ ಕಾನೂನು ಹುಡುಕಾಟ ಸೇವೆ ಪ್ರಸ್ತುತ ಲಭ್ಯವಿಲ್ಲ. ದಯವಿಟ್ಟು 'ನಿಮ್ಮ ಹಕ್ಕುಗಳನ್ನು ತಿಳಿಯಿರಿ' ಮಾರ್ಗದರ್ಶಿಗಳನ್ನು ಓದಿ "
        "ಅಥವಾ 15100 ಗೆ ಕರೆ ಮಾಡಿ."
    ),
    "hi": (
        "सत्यापित कानूनी खोज सेवा वर्तमान में उपलब्ध नहीं है। कृपया 'अपने अधिकार जानें' मार्गदर्शिका देखें "
        "या NALSA हेल्पलाइन 15100 पर कॉल करें।"
    ),
}

DISCLAIMER_BY_LANG: Dict[str, str] = {
    "en": (
        "Legal awareness and informational guidance only — not professional legal advice, "
        "not a substitute for a qualified advocate, and not a guarantee of any legal outcome."
    ),
    "kn": (
        "ಇದು ಕೇವಲ ಕಾನೂನು ಅರಿವು ಮತ್ತು ಮಾಹಿತಿ ಮಾರ್ಗದರ್ಶನ ಮಾತ್ರ — ವೃತ್ತಿಪರ ಕಾನೂನು ಸಲಹೆಯಲ್ಲ "
        "ಮತ್ತು ಯಾವುದೇ ಫಲಿತಾಂಶದ ಖಾತರಿ ನೀಡುವುದಿಲ್ಲ."
    ),
    "hi": (
        "यह केवल विधिक जागरूकता और सूचनात्मक मार्गदर्शन है — पेशेवर कानूनी सलाह नहीं है "
        "और किसी कानूनी परिणाम की गारंटी नहीं देता।"
    ),
}
