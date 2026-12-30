import os

from dotenv import load_dotenv
from google import genai

load_dotenv()

API_KEY = os.getenv("GEMINI_API_KEY")

MODEL_NAME = os.getenv(
    "GEMINI_MODEL",
    "gemini-3.5-flash-lite"
)

client = genai.Client(api_key=API_KEY) if API_KEY else None


def generate_ai_response(prompt: str):

    if not client:
        raise ValueError(
            "Gemini API key is missing. Check your backend .env file."
        )

    try:
        response = client.models.generate_content(
            model=MODEL_NAME,
            contents=prompt
        )

        if not response.text:
            raise ValueError("Gemini returned an empty response.")

        return response.text

    except Exception as error:
        raise RuntimeError(
            f"Gemini API request failed: {error}"
        ) from error