#!/usr/bin/env python3
"""בונה את PDF מדריך המחשב של אולטרנט.

שימוש:  python3 build.py
דורש: playwright (chromium), pypdf. גופני Heebo נטענים מ-@fontsource/heebo.
"""
import base64, io, os, re, subprocess, sys, glob
from pathlib import Path
from pypdf import PdfReader, PdfWriter

HERE = Path(__file__).parent
FONTS = Path(os.environ.get("HEEBO_DIR", "/tmp/heebo/package/files"))
THEME = os.environ.get("THEME", "modern")   # modern | classic
CLASSIC = THEME == "classic"
FRL = Path(os.environ.get("FRL_DIR", "/tmp/frl/package/files"))
OUT = HERE / ("Ultranet-PC-Guide-Classic.pdf" if CLASSIC else "Ultranet-PC-Guide.pdf")

SITE = ""       # כתובת אתר / דף נחיתה. ריק = לא מוצג בשום מקום
PHONE = ""      # אפשר למלא טלפון / כתובת, יופיעו בעמוד האחרון
ADDRESS = ""

CHAPTERS = [
    ("ch1", "01", "תמונת המצב: איך מחשב עובד", "מפת דרכים לפני שנכנסים לפרטים"),
    ("ch2", "02", "המעבד (CPU)", "המוח שמריץ כל תוכנה"),
    ("ch3", "03", "לוח האם", "הבסיס שמחבר את כל המחשב"),
    ("ch4", "04", "זיכרון (RAM)", "שולחן העבודה של המחשב"),
    ("ch5", "05", "אחסון", "איפה נשמרים הקבצים והתוכנות"),
    ("ch6", "06", "כרטיס מסך (GPU)", "מי מצייר את התמונה"),
    ("ch7", "07", "ספק כוח", "הלב שמזרים חשמל לכל הרכיבים"),
    ("ch8", "08", "קירור", "למה המחשב צריך להישאר קר"),
    ("ch9", "09", "מארז", "אוויר, שקט ותחזוקה"),
    ("ch10", "10", "מה עוד סביב המחשב", "מסך, רשת, תוכנה והגנה"),
    ("ch11", "11", "נייח מול נייד", "איזה סוג מחשב מתאים לכם"),
    ("ch12", "12", "מדריך המלצות", "איזה מחשב לכל סוג שימוש"),
    ("ch13", "13", "רשימת בדיקה וטעויות נפוצות", "כולל שאלות נפוצות ומילון מונחים"),
]

def icon(paths):
    return ('<svg viewBox="0 0 48 48" fill="none" stroke="#fff" stroke-width="2.4" '
            'stroke-linecap="round" stroke-linejoin="round">' + paths + '</svg>')

ICONS = {
 "cpu": icon('<rect x="13" y="13" width="22" height="22" rx="3"/><rect x="19" y="19" width="10" height="10" rx="1.5"/>'
             '<path d="M18 13V7M24 13V7M30 13V7M18 41v-6M24 41v-6M30 41v-6M13 18H7M13 24H7M13 30H7M41 18h-6M41 24h-6M41 30h-6"/>'),
 "board": icon('<rect x="8" y="8" width="32" height="32" rx="3"/><rect x="14" y="14" width="10" height="10" rx="1.5"/>'
               '<path d="M30 14h4M30 19h4M14 31h20M14 36h12M30 24v4"/>'),
 "ram": icon('<rect x="5" y="15" width="38" height="16" rx="2"/><path d="M10 31v5M16 31v5M22 31v5M28 31v5M34 31v5M10 20h6M20 20h6M30 20h8"/>'),
 "ssd": icon('<rect x="6" y="17" width="36" height="14" rx="2.5"/><path d="M12 22h6M12 26h10"/><circle cx="35" cy="24" r="2.2"/>'),
 "gpu": icon('<rect x="4" y="12" width="40" height="20" rx="3"/><circle cx="19" cy="22" r="6"/><circle cx="19" cy="22" r="1.6"/><path d="M33 17h6M33 22h6M33 27h6M10 32v5M16 32v5"/>'),
 "psu": icon('<rect x="8" y="10" width="32" height="28" rx="3"/><circle cx="24" cy="24" r="7"/><path d="M26 18l-4 7h4l-4 6"/>'),
 "fan": icon('<circle cx="24" cy="24" r="17"/><circle cx="24" cy="24" r="3"/><path d="M24 21c-1-6 0-10 4-11 3 3 2 8-1 12M27 24c6-1 10 0 11 4-3 3-8 2-12-1M24 27c1 6 0 10-4 11-3-3-2-8 1-12M21 24c-6 1-10 0-11-4 3-3 8-2 12 1"/>'),
 "case": icon('<rect x="12" y="5" width="24" height="38" rx="3"/><circle cx="24" cy="16" r="5"/><path d="M18 28h12M18 33h12M18 38h5"/>'),
 "monitor": icon('<rect x="5" y="8" width="38" height="24" rx="2.5"/><path d="M17 40h14M24 32v8"/>'),
 "laptop": icon('<rect x="10" y="10" width="28" height="19" rx="2"/><path d="M4 35h40l-3 4H7z"/>'),
 "star": icon('<path d="M24 6l5.2 11 12 1.6-8.8 8.3 2.2 11.9L24 32.9 13.4 38.8l2.2-11.9L6.8 18.6 18.8 17z"/>'),
 "check": icon('<circle cx="24" cy="24" r="18"/><path d="M15 25l6 6 12-13"/>'),
}

def font_css():
    if CLASSIC:
        out = []
        for subset, rng in (("hebrew","U+0590-05FF,U+200C-2010,U+20AA,U+25CC,U+FB1D-FB4F"),
                            ("latin","U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+2074,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD")):
            for w, src in ((400,400),(500,500),(600,700),(700,700),(800,900),(900,900)):
                f = FRL / f"frank-ruhl-libre-{subset}-{src}-normal.woff2"
                b64 = base64.b64encode(f.read_bytes()).decode()
                out.append(f"@font-face{{font-family:'FRL';font-weight:{w};font-style:normal;src:url(data:font/woff2;base64,{b64}) format('woff2');unicode-range:{rng};}}")
        return "\n".join(out)
    css = []
    for subset, weights in (("hebrew", (400, 700, 900)), ("latin", (400, 700, 900))):
        rng = ("U+0590-05FF,U+200C-2010,U+20AA,U+25CC,U+FB1D-FB4F" if subset == "hebrew"
               else "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+2074,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD")
        for w in weights:
            f = FONTS / f"heebo-{subset}-{w}-normal.woff2"
            b64 = base64.b64encode(f.read_bytes()).decode()
            ws = (w, 500, 800) if w == 700 else (w,)
            for ww in ws:
                css.append(f"@font-face{{font-family:'Heebo';font-weight:{ww};font-style:normal;"
                           f"src:url(data:font/woff2;base64,{b64}) format('woff2');unicode-range:{rng};}}")
    return "\n".join(css)

def toc_html(pages):
    rows = []
    for cid, num, name, desc in CHAPTERS:
        alt = " alt" if int(num) % 2 == 0 else ""
        pg = pages.get(cid, "")
        rows.append(f'<a class="toc-row" href="#{cid}"><span class="toc-num{alt}">{num}</span>'
                    f'<span class="toc-name-wrap"><span class="toc-name">{name}</span>'
                    f'<span class="toc-desc">{desc}</span></span><span class="toc-dots">{pg}</span></a>')
    rows.append('<a class="toc-row" href="#"><span class="toc-num" style="background:#5a6a7e">+</span>'
                '<span class="toc-name-wrap"><span class="toc-name">מילון מונחים</span>'
                '<span class="toc-desc">כל הקיצורים במקום אחד</span></span>'
                f'<span class="toc-dots">{pages.get("gloss","")}</span></a>')
    return "\n".join(rows)

def body_html(pages):
    s = (HERE / "body.html").read_text(encoding="utf-8")
    s = s.replace("{{TOC}}", toc_html(pages))
    s = re.sub(r"\{\{ICON:(\w+)\}\}", lambda m: ICONS[m.group(1)], s)
    s = re.sub(r'(<h1 class="chapter[^"]*" id="(ch\d+)">)', lambda m: m.group(1) + f'<span style="font-size:1px;color:transparent;position:absolute">MARK{m.group(2)}END</span>', s)
    s = s.replace('<h2 class="pg" style="margin-top:0">מילון מונחים</h2>', '<h2 class="pg" style="margin-top:0">מילון מונחים<span style="font-size:1px;color:transparent">MARKglossEND</span></h2>')
    pill = (f'<div style="display:inline-block; background:var(--teal); color:#fff; font-weight:800; font-size:13pt; padding:3.5mm 9mm; border-radius:10mm;">{SITE}</div>' if SITE else '')
    s = s.replace('<div style="display:inline-block; background:var(--teal); color:#fff; font-weight:800; font-size:13pt; padding:3.5mm 9mm; border-radius:10mm;">{{SITE}}</div>', pill)
    contact = ""
    if PHONE or ADDRESS:
        bits = " &nbsp;|&nbsp; ".join(x for x in (PHONE, ADDRESS) if x)
        contact = f'<div style="margin-top:5mm;color:var(--ink);font-weight:700;font-size:11pt">{bits}</div>'
    s = s.replace("{{CONTACT}}", contact)
    css = (HERE / "style.css").read_text(encoding="utf-8")
    if CLASSIC:
        css += "\n" + (HERE / "style_classic.css").read_text(encoding="utf-8")
    return f'<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><title>המדריך המלא להבנת המחשב | אולטרנט</title><style>{font_css()}\n{css}</style></head><body>{s}</body></html>'

def cover_classic():
    logo = base64.b64encode((HERE / "logo.png").read_bytes()).decode()
    return f'''<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><style>{font_css()}
@page{{size:A4;margin:0}} *{{box-sizing:border-box}} html,body{{margin:0}} html{{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
.cover{{width:210mm;height:297mm;position:relative;background:#fbfaf6;font-family:'FRL',serif;color:#000;direction:rtl;text-align:center}}
.frame{{position:absolute;inset:12mm;border:.6mm solid #000}}
.frame2{{position:absolute;inset:15mm;border:.25mm solid #1a8a76}}
.logo{{position:absolute;top:32mm;left:0;right:0}} .logo img{{width:40mm;height:40mm;border:.25mm solid #999;background:#fff}}
.kick{{position:absolute;top:92mm;left:0;right:0;font-size:13pt;letter-spacing:1mm;color:#0f6e56;font-weight:700}}
h1{{position:absolute;top:104mm;left:20mm;right:20mm;margin:0;font-size:50pt;line-height:1.15;font-weight:900}}
.rule{{position:absolute;top:158mm;left:85mm;right:85mm;height:1.1mm;background:#1a8a76}}
.sub{{position:absolute;top:168mm;left:32mm;right:32mm;font-size:16pt;line-height:1.6;font-style:italic;color:#333}}
.bot{{position:absolute;bottom:30mm;left:0;right:0;font-size:12pt}} .bot b{{display:block;font-size:19pt;font-weight:900;margin-bottom:1.5mm}}
.ed{{position:absolute;bottom:22mm;left:0;right:0;font-size:10pt;color:#666;letter-spacing:.5mm}}
</style></head><body><div class="cover"><div class="frame"></div><div class="frame2"></div>
<div class="logo"><img src="data:image/png;base64,{logo}"></div>
<div class="kick">מדריך מקצועי · מהדורת 2026</div>
<h1>המדריך המלא<br>להבנת המחשב</h1><div class="rule"></div>
<div class="sub">כל רכיב, כל תפקיד, כל החלטה. ממעבד ועד ספק כוח, מנייח לנייד, ועד המלצות קנייה לכל שימוש.</div>
<div class="bot"><b>אולטרנט</b>הידע שמאחורי הקנייה הנכונה</div>
</div></body></html>'''

def cover_html():
    if CLASSIC:
        return cover_classic()
    logo = base64.b64encode((HERE / "logo.png").read_bytes()).decode()
    css = font_css()
    return f'''<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><style>{css}
@page{{size:A4;margin:0}} *{{box-sizing:border-box}} html,body{{margin:0;padding:0}}
html{{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
.cover{{width:210mm;height:297mm;position:relative;overflow:hidden;font-family:'Heebo',sans-serif;color:#fff;direction:rtl;
 background:linear-gradient(160deg,#101a28 0%,#13333a 45%,#0f6e56 100%);}}
.circuit{{position:absolute;inset:0;opacity:.9}}
.glow1{{position:absolute;width:150mm;height:150mm;border-radius:50%;left:-45mm;top:70mm;background:radial-gradient(circle,rgba(34,176,154,.45),rgba(34,176,154,0) 68%)}}
.glow2{{position:absolute;width:130mm;height:130mm;border-radius:50%;right:-40mm;bottom:-20mm;background:radial-gradient(circle,rgba(142,68,173,.55),rgba(142,68,173,0) 68%)}}
.top{{position:absolute;top:20mm;right:20mm;left:20mm;display:flex;align-items:center;justify-content:space-between}}
.logo{{width:34mm;height:34mm;background:#fff;border-radius:7mm;padding:1mm;box-shadow:0 6mm 16mm rgba(0,0,0,.35)}}
.logo img{{width:100%;height:100%;border-radius:6mm;display:block}}
.badge{{border:.4mm solid rgba(255,255,255,.55);border-radius:10mm;padding:2mm 6mm;font-weight:700;font-size:11pt;letter-spacing:.3mm;background:rgba(255,255,255,.08)}}
.main{{position:absolute;right:20mm;left:20mm;top:92mm}}
.kicker{{display:inline-block;background:#8e44ad;border-radius:10mm;padding:1.6mm 6mm;font-size:12pt;font-weight:700;margin-bottom:8mm}}
h1{{margin:0;font-size:56pt;line-height:1.08;font-weight:900;letter-spacing:-.3mm}}
h1 .hl{{color:#22b09a}}
.rule{{width:34mm;height:2.2mm;background:linear-gradient(90deg,#22b09a,#8e44ad);border-radius:2mm;margin:9mm 0 8mm}}
.sub{{font-size:17pt;font-weight:400;line-height:1.55;max-width:150mm;color:#dbe9e6}}
.chips{{position:absolute;right:20mm;left:20mm;bottom:58mm;display:flex;flex-wrap:wrap;gap:3mm}}
.chip{{border:.35mm solid rgba(255,255,255,.35);border-radius:10mm;padding:1.4mm 5mm;font-size:10.5pt;font-weight:500;background:rgba(255,255,255,.07)}}
.bottom{{position:absolute;right:20mm;left:20mm;bottom:20mm;display:flex;align-items:flex-end;justify-content:space-between;border-top:.35mm solid rgba(255,255,255,.3);padding-top:6mm}}
.free{{font-size:13pt;font-weight:700}} .free small{{display:block;font-weight:400;font-size:10pt;color:#bcd3cf;margin-top:1mm}}
.site{{font-size:13pt;font-weight:800;direction:ltr;color:#22b09a}}
</style></head><body><div class="cover">
<svg class="circuit" viewBox="0 0 210 297" preserveAspectRatio="none" fill="none" stroke="rgba(34,176,154,.28)" stroke-width=".35">
 <path d="M0 60H40L52 72H105"/><path d="M0 75H30L42 87H80L92 99"/><path d="M210 40H170L158 52H120"/><path d="M210 55H185L173 67H140L128 79"/>
 <path d="M0 220H35L47 232H90"/><path d="M0 235H55L67 247H120"/><path d="M210 210H165L153 222H115L103 234"/><path d="M210 228H190L178 240H150"/>
 <circle cx="105" cy="72" r="1.6"/><circle cx="92" cy="99" r="1.6"/><circle cx="120" cy="52" r="1.6"/><circle cx="128" cy="79" r="1.6"/>
 <circle cx="90" cy="232" r="1.6"/><circle cx="120" cy="247" r="1.6"/><circle cx="103" cy="234" r="1.6"/><circle cx="150" cy="240" r="1.6"/>

</svg>
<div class="glow1"></div><div class="glow2"></div>
<div class="top"><div class="logo"><img src="data:image/png;base64,{logo}"></div><div class="badge">מהדורת 2026</div></div>
<div class="main">
 <div class="kicker">מדריך מקצועי חינם</div>
 <h1>המדריך המלא<br>להבנת <span class="hl">המחשב</span></h1>
 <div class="rule"></div>
 <div class="sub">כל רכיב, כל תפקיד, כל החלטה. ממעבד ועד ספק כוח, מנייח לנייד, ועד המלצות קנייה לכל שימוש.</div>
</div>
<div class="chips"><span class="chip">מעבד</span><span class="chip">זיכרון</span><span class="chip">אחסון</span><span class="chip">כרטיס מסך</span><span class="chip">לוח אם</span><span class="chip">ספק כוח</span><span class="chip">קירור</span><span class="chip">נייח מול נייד</span><span class="chip">מדריך המלצות</span></div>
<div class="bottom"><div class="free">אולטרנט<small>הידע שמאחורי הקנייה הנכונה</small></div><div class="site">{SITE}</div></div>
</div></body></html>'''

FOOTER = ('<div style="width:100%;font-family:Arial,sans-serif;font-size:8px;color:#333;padding:0 17mm;'
          'display:flex;justify-content:space-between;direction:rtl;-webkit-print-color-adjust:exact;">'
          '<span style="border-top:1px solid #1a8a76;padding-top:3px;flex:1;">אולטרנט | המדריך המלא להבנת המחשב</span>'
          '<span style="border-top:1px solid #1a8a76;padding-top:3px;width:20mm;text-align:left;color:#0f6e56;font-weight:bold;">'
          '<span class="pageNumber"></span></span></div>')

def render(page, html, path, **kw):
    f = HERE / "_tmp.html"
    f.write_text(html, encoding="utf-8")
    page.goto(f"file://{f}")
    page.wait_for_load_state("networkidle")
    page.evaluate("document.fonts.ready")
    page.pdf(path=str(path), prefer_css_page_size=True, print_background=True, **kw)
    f.unlink()

def find_pages(pdf, offset):
    r = PdfReader(str(pdf))
    pages = {}
    for i, p in enumerate(r.pages):
        t = p.extract_text() or ""
        for m in re.finditer(r"MARK(\w+?)END", t):
            pages.setdefault(m.group(1), i + 1 + offset)
    return pages

def main():
    from playwright.sync_api import sync_playwright
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=os.environ.get('CHROME_BIN') or None, args=['--no-sandbox'])
        pg = b.new_page()
        cover = HERE / "_cover.pdf"
        render(pg, cover_html(), cover)
        body = HERE / "_body.pdf"
        kw = dict(display_header_footer=True, header_template="<span></span>", footer_template=FOOTER)
        render(pg, body_html({}), body, **kw)
        pages = find_pages(body, 0)
        print("pages:", pages)
        render(pg, body_html(pages), body, **kw)
        b.close()
    w = PdfWriter()
    for src in (cover, body):
        for p in PdfReader(str(src)).pages:
            w.add_page(p)
    w.add_metadata({"/Title": "המדריך המלא להבנת המחשב | אולטרנט", "/Author": "אולטרנט"})
    with open(OUT, "wb") as fh:
        w.write(fh)
    cover.unlink(); body.unlink()
    print("OK", OUT, len(PdfReader(str(OUT)).pages), "pages")

if __name__ == "__main__":
    main()
