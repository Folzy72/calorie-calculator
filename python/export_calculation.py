import csv
import io
import json
import sys

def main():
    # Node.js sends UTF-8 JSON. Read raw bytes so Windows console encoding
    # cannot corrupt Cyrillic product names.
    payload = json.load(sys.stdin.buffer)
    items = payload.get("items", [])
    if not isinstance(items, list) or not items:
        raise ValueError("Нет продуктов для экспорта.")

    buffer = io.StringIO(newline="")
    writer = csv.writer(buffer, delimiter=";", lineterminator="\r\n")
    writer.writerow(["Продукт", "Вес, г", "Калорийность, ккал"])

    total = 0.0
    for item in items:
        name = str(item.get("name", "")).strip()
        grams = float(item.get("grams", 0))
        calories = float(item.get("calories", 0))
        if not name or grams <= 0 or calories < 0:
            raise ValueError("В расчёте есть некорректная позиция.")
        writer.writerow([name, f"{grams:g}", f"{calories:.1f}"])
        total += calories

    writer.writerow([])
    writer.writerow(["ИТОГО", "", f"{total:.1f}"])

    # UTF-8 with BOM: Excel recognizes Cyrillic when the CSV is opened directly.
    sys.stdout.buffer.write(buffer.getvalue().encode("utf-8-sig"))
    sys.stdout.buffer.flush()

if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print(str(exc), file=sys.stderr)
        sys.exit(1)
