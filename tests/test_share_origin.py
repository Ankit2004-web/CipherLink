import os
import unittest
from unittest.mock import patch

from src.share_origin import is_private_ipv4, parse_windows_ipconfig, share_origin


class ShareOriginTests(unittest.TestCase):
    def test_private_ipv4(self):
        self.assertTrue(is_private_ipv4("192.168.1.23"))
        self.assertTrue(is_private_ipv4("10.0.0.8"))
        self.assertFalse(is_private_ipv4("127.0.0.1"))
        self.assertFalse(is_private_ipv4("cipherlink.onrender.com"))

    def test_configured_public_url(self):
        with patch.dict(os.environ, {"PUBLIC_URL": "https://cipherlink.onrender.com"}, clear=False):
            data = share_origin("127.0.0.1:5000", "http", 5000)
        self.assertEqual(data["origin"], "https://cipherlink.onrender.com")
        self.assertFalse(data["local"])

    def test_loopback_uses_lan_ip(self):
        with patch.dict(os.environ, {"PUBLIC_URL": "", "SHARE_ORIGIN": "", "RENDER_EXTERNAL_URL": ""}, clear=False):
            with patch("src.share_origin.lan_ipv4", return_value="192.168.1.23"):
                data = share_origin("127.0.0.1:5000", "http", 5000)
        self.assertEqual(data["origin"], "http://192.168.1.23:5000")
        self.assertTrue(data["local"])

    def test_lan_host_passthrough(self):
        with patch.dict(os.environ, {"PUBLIC_URL": "", "SHARE_ORIGIN": "", "RENDER_EXTERNAL_URL": ""}, clear=False):
            data = share_origin("192.168.1.23:5000", "http", 5000)
        self.assertEqual(data["origin"], "http://192.168.1.23:5000")
        self.assertTrue(data["local"])

    def test_ipconfig_prefers_wifi_over_tunnel(self):
        sample = """
Ethernet adapter Ethernet 3:

   IPv4 Address. . . . . . . . . . . : 10.246.129.47
   Subnet Mask . . . . . . . . . . . : 255.255.255.255
   Default Gateway . . . . . . . . . : 0.0.0.0

Wireless LAN adapter Wi-Fi:

   Connection-specific DNS Suffix  . : cad.local
   IPv4 Address. . . . . . . . . . . : 10.167.155.50
   Subnet Mask . . . . . . . . . . . : 255.255.248.0
   Default Gateway . . . . . . . . . : 10.167.152.1
"""
        self.assertEqual(parse_windows_ipconfig(sample), ["10.167.155.50"])


if __name__ == "__main__":
    unittest.main()
