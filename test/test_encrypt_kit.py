"""The encryption kit, with esptool replaced by a recorder. Run: python3 test/test_encrypt_kit.py"""
import json, shutil, struct, sys, tempfile, unittest
from pathlib import Path
from unittest import mock

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src" / "arduino" / "encrypt-kit"))
import encrypt_flash as kit


def image():
    data = bytearray(b"\xff" * 0x10005)
    for i, (kind, sub, offset, size) in enumerate([(1, 0, 0xE000, 0x2000), (0, 0x10, 0x10000, 0x140000)]):
        struct.pack_into("<HBBII", data, 0x8000 + 32 * i, 0x50AA, kind, sub, offset, size)
    return bytes(data)


class Kit(unittest.TestCase):
    def setUp(self):
        self.folder = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.folder)
        (self.folder / "firmware.merged.bin").write_bytes(image())
        (self.folder / "manifest.json").write_text("{}")
        self.calls = []
        self.fuses = {"MAC": "aa:bb:cc:dd:ee:ff (OK)", "BLOCK1": "00 " * 32, "FLASH_CRYPT_CNT": 0, "FLASH_CRYPT_CONFIG": 0, "DISABLE_DL_DECRYPT": False, "DISABLE_DL_CACHE": False}

    def run_kit(self, command, answer=kit.CONFIRM):
        def fake(module, *args, capture=False):
            self.calls.append((module, args))
            if capture:
                return "log\n" + json.dumps({k: {"value": v} for k, v in self.fuses.items()})
            if "generate_flash_encryption_key" in args:
                Path(args[-1]).write_bytes(b"k" * 32)
            return ""
        with mock.patch.object(kit, "HERE", self.folder), mock.patch.object(kit, "run", fake), mock.patch("builtins.input", lambda _: answer), mock.patch("builtins.print"):
            kit.main([command, "--port", "X"])

    def changes(self):
        return [a for m, a in self.calls if any(w in a for w in ("burn_key", "burn_efuse", "erase_flash", "write_flash"))]

    def test_split(self):
        self.assertEqual([a for a, _ in kit.split(image())], [0x1000, 0x8000, 0xE000, 0x10000])
        self.assertTrue(all(len(d) % 16 == 0 for _, d in kit.split(image())))

    def test_nothing_happens_without_the_words(self):
        with self.assertRaises(SystemExit):
            self.run_kit("aktifkan", "ya")
        self.assertEqual(self.changes(), [])

    def test_enable_burns_in_order_and_never_locks(self):
        self.run_kit("aktifkan")
        burned = [a[a.index("burn_efuse") + 1:] for a in self.changes() if "burn_efuse" in a]
        self.assertEqual(burned, [("FLASH_CRYPT_CONFIG", "15"), ("DISABLE_DL_DECRYPT", "1"), ("DISABLE_DL_CACHE", "1"), ("FLASH_CRYPT_CNT", "1")])
        self.assertIn("write_flash", self.changes()[-1])

    def test_foreign_key_is_left_alone(self):
        self.fuses["BLOCK1"] = "?? " * 32
        with self.assertRaises(SystemExit):
            self.run_kit("aktifkan")
        self.assertEqual(self.changes(), [])

    def test_disable(self):
        self.fuses["FLASH_CRYPT_CNT"] = 1
        self.run_kit("matikan")
        self.assertEqual(self.changes()[0][-2:], ("FLASH_CRYPT_CNT", "3"))


if __name__ == "__main__":
    unittest.main()
