#!/usr/bin/env python3
"""BERBAHAYA: Flash Encryption ESP32 membakar eFuse. Yang sudah dibakar TIDAK BISA dikembalikan.

Baca BACA-DULU.txt. Hanya untuk ESP32 klasik (bukan S2, S3, C3, C6). Perlu: pip install "esptool>=4.8,<5"
  python encrypt_flash.py cek    --port PORT   hanya membaca status, tidak mengubah apa pun
  python encrypt_flash.py aktifkan --port PORT   membakar eFuse, lalu menulis program terenkripsi
  python encrypt_flash.py upload --port PORT   menulis program baru ke board yang sudah terenkripsi
  python encrypt_flash.py matikan --port PORT   mematikan enkripsi (kesempatannya terbatas)
"""
import argparse, json, struct, subprocess, sys, tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
CONFIRM = "SAYA MENGERTI"


def run(module, *args, capture=False):
    result = subprocess.run([sys.executable, "-m", module, *args], check=True, text=True, capture_output=capture)
    return result.stdout if capture else ""


def status(port):
    text = run("espefuse", "--chip", "esp32", "--port", port, "summary", "--format", "json", capture=True)
    fuses = json.loads(text[text.index("{"):text.rindex("}") + 1])
    value = lambda name: fuses[name]["value"]
    mac = "".join(c for c in str(value("MAC")).split("(")[0].lower() if c in "0123456789abcdef")
    block = str(value("BLOCK1")).replace(" ", "")
    return {"mac": mac, "cnt": int(value("FLASH_CRYPT_CNT")), "key_empty": bool(block) and set(block) <= {"0"},
            "config": int(value("FLASH_CRYPT_CONFIG")), "no_decrypt": bool(value("DISABLE_DL_DECRYPT")), "no_cache": bool(value("DISABLE_DL_CACHE"))}


def encrypted(state):
    return bin(state["cnt"]).count("1") % 2 == 1


def split(image):
    """Cuts the merged image into the parts that must be encrypted: [(address, bytes)]."""
    parts = [(0x1000, image[0x1000:0x8000]), (0x8000, image[0x8000:0x9000])]
    app = None
    for at in range(0x8000, 0x8C00, 32):
        magic, kind, subtype, offset, size = struct.unpack_from("<HBBII", image, at)
        if magic != 0x50AA:
            break
        if kind == 1 and subtype == 0:  # otadata
            parts.append((offset, image[offset:offset + size]))
        if kind == 0 and (app is None or offset < app[0]):
            app = (offset, size)
    if app is None:
        sys.exit("Tabel partisi di firmware tidak bisa dibaca. Tidak ada yang diubah.")
    parts.append((app[0], image[app[0]:app[0] + app[1]]))
    return [(address, data + b"\xff" * (-len(data) % 16)) for address, data in parts]


def key_file(state):
    return HERE / "keys" / f"flash_key_{state['mac']}.bin"


def confirm(text):
    print("\n!!! PERINGATAN, BERBAHAYA !!!\n" + text)
    if input(f'Ketik "{CONFIRM}" untuk lanjut: ').strip() != CONFIRM:
        sys.exit("Dibatalkan.")


def write(port, key):
    manifest = json.loads((HERE / "manifest.json").read_text())
    image = (HERE / "firmware.merged.bin").read_bytes()
    with tempfile.TemporaryDirectory() as folder:
        args = []
        for address, data in split(image):
            plain, secret = Path(folder, f"{address:x}.bin"), Path(folder, f"{address:x}.enc")
            plain.write_bytes(data)
            run("espsecure", "encrypt_flash_data", "--keyfile", str(key), "--address", hex(address), "--flash_crypt_conf", "0xF", "-o", str(secret), str(plain))
            args += [hex(address), str(secret)]
        # LittleFS/SPIFFS is not an encrypted partition, so it is written as it is.
        if manifest.get("files"):
            args += [hex(manifest["files"]["address"]), str(HERE / manifest["files"]["name"])]
        run("esptool", "--chip", "esp32", "--port", port, "write_flash", "--flash_mode", "keep", "--flash_freq", "keep", "--flash_size", "keep", *args)


def burn(port, name, number):
    run("espefuse", "--chip", "esp32", "--port", port, "burn_efuse", name, str(number))


def enable(port):
    state = status(port)
    key = key_file(state)
    if not state["key_empty"] and not key.exists():
        sys.exit(f"Board ini sudah punya kunci, tetapi file {key.name} tidak ada di folder keys. Tidak ada yang diubah.")
    if not encrypted(state) and state["cnt"] >= 127:
        sys.exit("Board ini tidak bisa dienkripsi lagi.")
    if state["config"] not in (0, 15):
        sys.exit("FLASH_CRYPT_CONFIG board ini tidak standar. Tidak ada yang diubah.")
    split((HERE / "firmware.merged.bin").read_bytes())  # stop here if the image is unusable
    confirm("eFuse akan dibakar PERMANEN. Seluruh isi flash dihapus. Board bisa menjadi tidak mau menyala.\n"
            "Upload biasa (browser / Arduino IDE) tidak akan jalan selama enkripsi aktif. Pakai board cadangan dulu.")
    if state["key_empty"]:
        key.parent.mkdir(exist_ok=True)
        if not key.exists():
            run("espsecure", "generate_flash_encryption_key", str(key))
    run("esptool", "--chip", "esp32", "--port", port, "erase_flash")
    if state["key_empty"]:
        run("espefuse", "--chip", "esp32", "--port", port, "burn_key", "flash_encryption", str(key))
    if state["config"] != 15:
        burn(port, "FLASH_CRYPT_CONFIG", 15)
    # Without these two, anyone with a USB cable can read the program decrypted.
    if not state["no_decrypt"]:
        burn(port, "DISABLE_DL_DECRYPT", 1)
    if not state["no_cache"]:
        burn(port, "DISABLE_DL_CACHE", 1)
    if not encrypted(state):
        burn(port, "FLASH_CRYPT_CNT", state["cnt"] * 2 + 1)
    write(port, key)
    print(f"\nSelesai. SIMPAN {key} di tempat aman. Buka Serial Monitor untuk memastikan board menyala.")


def upload(port):
    state = status(port)
    key = key_file(state)
    if not encrypted(state):
        sys.exit("Enkripsi di board ini belum aktif. Pakai perintah: aktifkan")
    if not key.exists():
        sys.exit(f"File kunci {key.name} tidak ada. Salin ke folder keys, atau pakai perintah: matikan")
    write(port, key)


def disable(port):
    state = status(port)
    if not encrypted(state) or state["cnt"] >= 127:
        sys.exit("Enkripsi tidak aktif, atau sudah tidak bisa dimatikan.")
    confirm("Satu eFuse lagi akan dibakar dan seluruh isi flash dihapus. Kesempatan mematikan sangat terbatas.")
    burn(port, "FLASH_CRYPT_CNT", state["cnt"] * 2 + 1)
    run("esptool", "--chip", "esp32", "--port", port, "erase_flash")
    print("Enkripsi mati. Sekarang upload biasa dari browser bisa dipakai lagi.")


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("command", choices=["cek", "aktifkan", "upload", "matikan"])
    parser.add_argument("--port", required=True, help="misalnya COM3 atau /dev/ttyUSB0")
    args = parser.parse_args(argv)
    if args.command == "cek":
        state = status(args.port)
        print(f"MAC {state['mac']}: enkripsi {'AKTIF' if encrypted(state) else 'mati'}, kunci {'belum ada' if state['key_empty'] else 'sudah dibakar'}")
    else:
        {"aktifkan": enable, "upload": upload, "matikan": disable}[args.command](args.port)


if __name__ == "__main__":
    main()
