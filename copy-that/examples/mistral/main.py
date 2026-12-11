"""Copy That — minimal Mistral chat completion example.

Proves the small-model path: this exact call is what a phone app or web app makes
to run Copy That on any model, with no coding agent involved.

Setup:
  1. Create an API key: https://console.mistral.ai -> API Keys -> Create new key
  2. export MISTRAL_API_KEY="your-key-here"
  3. pip install -r requirements.txt
  4. python main.py

Copy That itself is prompt/rebuild.system.md — it rides along as the system
message; this script just shows the wiring.
"""

import os
import sys
from pathlib import Path

from mistralai import Mistral

SYSTEM_PROMPT = Path(__file__).resolve().parent.parent / "prompt" / "rebuild.system.md"


def main() -> None:
    api_key = os.environ.get("MISTRAL_API_KEY")
    if not api_key:
        sys.exit("Set MISTRAL_API_KEY first: export MISTRAL_API_KEY='your-key'")

    client = Mistral(api_key=api_key)

    response = client.chat.complete(
        model="mistral-small-latest",
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT.read_text(encoding="utf-8")},
            {
                "role": "user",
                "content": (
                    "I own this page and want its hero section remade as plain "
                    "HTML/CSS. Here is the saved HTML:\n"
                    "<html><body><header><nav>...</nav></header>"
                    "<section class=\"hero\"><h1>My Page</h1>"
                    "<p>A subtitle line.</p><a class=\"btn\">Start</a></section>"
                    "</body></html>"
                ),
            },
        ],
    )

    print(response.choices[0].message.content)


if __name__ == "__main__":
    main()
