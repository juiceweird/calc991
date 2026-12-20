"""Bundle the offline interface and its libraries into a single HTML file."""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / "src" / "web"
VENDOR = ROOT / "vendor" / "js"
OUTPUT = ROOT / "dist" / "Calc991" / "Calculator.html"


def read(path: Path) -> str:
    return path.read_text(encoding="utf-8")


def embed(page: str, marker: str, content: str) -> str:
    if page.count(marker) != 1:
        raise ValueError(f"Expected exactly one {marker} in the template")
    return page.replace(marker, content)


def script(path: Path, element_id: str, mime: str = "text/javascript") -> str:
    code = read(path).replace("</script", r"<\/script")
    return f'<script id="{element_id}" type="{mime}">{code}\n</script>\n'


def build() -> None:
    page = read(WEB / "index.html")
    styles = read(WEB / "base.css") + read(WEB / "calculator.css") + "\n" + read(WEB / "fields.css") + "\n"
    calculator = embed(
        read(WEB / "calculator.js"), "null /* KEYPAD_ART */", read(ROOT / "assets" / "art.json")
    )
    code = read(WEB / "core.js") + calculator + "\n" + read(WEB / "fields.js") + "\n" + read(WEB / "desktop.js") + "\n"

    # The worker loads the symbolic engine on demand. Keep both inert on the UI thread.
    libraries = (
        script(VENDOR / "math.js", "mathjs")
        + script(VENDOR / "katex.js", "")
        + script(VENDOR / "nerdamer.js", "casjs", "text/plain")
        + script(WEB / "worker.js", "worker", "text/plain")
    )
    page = embed(page, "/* STYLES */", styles)
    page = embed(page, "/* APP */", code)
    page = embed(page, "<!--libraries-->", libraries)
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(page, encoding="utf-8", newline="\r\n")


if __name__ == "__main__":
    build()
