"""Tests for wallpaper image generation (mocked — no real OpenAI calls)."""

from __future__ import annotations

import base64
import unittest
from unittest.mock import patch

from src.chat_service import ChatService
from src.image_generation_service import (
    ImageGenerationError,
    generate_wallpaper_image,
    image_generation_config,
    validate_wallpaper_prompt,
)


class WallpaperPromptTests(unittest.TestCase):
    def test_empty_prompt_rejected(self):
        with self.assertRaises(ImageGenerationError):
            validate_wallpaper_prompt("   ")

    def test_short_prompt_rejected(self):
        with self.assertRaises(ImageGenerationError):
            validate_wallpaper_prompt("ab")

    def test_long_prompt_rejected(self):
        with self.assertRaises(ImageGenerationError):
            validate_wallpaper_prompt("x" * 501)

    def test_valid_prompt_trimmed(self):
        self.assertEqual(validate_wallpaper_prompt("  neon city  "), "neon city")


class WallpaperConfigTests(unittest.TestCase):
    def test_defaults(self):
        cfg = image_generation_config()
        self.assertEqual(cfg["model"], "gpt-image-1-mini")
        self.assertEqual(cfg["size"], "1536x1024")
        self.assertEqual(cfg["quality"], "medium")
        self.assertEqual(cfg["n"], 1)
        self.assertEqual(cfg["output_format"], "webp")
        self.assertEqual(cfg["background"], "opaque")


class WallpaperGenerationTests(unittest.TestCase):
    @patch.dict("os.environ", {"OPENAI_API_KEY": "test-key"}, clear=False)
    @patch("src.image_generation_service._post_openai_images")
    def test_generate_uses_expected_payload(self, mock_post):
        png_bytes = b"\x89PNG\r\n\x1a\nfake"
        mock_post.return_value = {
            "data": [{"b64_json": base64.b64encode(png_bytes).decode("ascii")}]
        }
        result = generate_wallpaper_image("Dark neon city", user_id=None)
        self.assertEqual(result["bytes"], png_bytes)
        self.assertTrue(result["mime_type"].startswith("image/"))
        self.assertEqual(result["prompt"], "Dark neon city")
        payload = mock_post.call_args[0][1]
        self.assertEqual(payload["model"], "gpt-image-1-mini")
        self.assertEqual(payload["size"], "1536x1024")
        self.assertEqual(payload["quality"], "medium")
        self.assertEqual(payload["n"], 1)
        self.assertEqual(payload["output_format"], "webp")
        self.assertEqual(payload["background"], "opaque")
        self.assertIn("Dark neon city", payload["prompt"])

    @patch.dict("os.environ", {"OPENAI_API_KEY": ""}, clear=False)
    def test_missing_key_fails_safely(self):
        with self.assertRaises(ImageGenerationError):
            generate_wallpaper_image("neon city", user_id=None)

    def test_normalize_wallpaper_helpers(self):
        self.assertEqual(ChatService._normalize_wallpaper("aurora"), "aurora")
        self.assertEqual(ChatService._normalize_wallpaper("custom:12"), "custom:12")
        self.assertIsNone(ChatService._normalize_wallpaper("custom:0"))
        self.assertIsNone(ChatService._normalize_wallpaper("nope"))


if __name__ == "__main__":
    unittest.main()
