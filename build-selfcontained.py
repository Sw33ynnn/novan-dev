#!/usr/bin/env python3
"""Build the self-contained pages for NOVAN.DEV.

Sources (edit these):
    src/index.src.html, src/projects/*.src.html   page templates
    src/partials/header.html, footer.html         shared header and footer
    css/style.css, css/responsive.css, js/main.js

Output (generated, do not edit by hand):
    index.html, projects/*.html   -> CSS, JS and images inlined (single files)

Template syntax:
    {{English text|Teks Indonesia}}   bilingual text, toggled by the EN/ID switch
    alt="{{English|Indonesia}}"       bilingual alt / aria-label attribute
    <!--@include header-->            shared partial
    <!--@css-->  <!--@js-->           inline stylesheet / script

Usage:  python3 build-selfcontained.py
"""
import base64
import mimetypes
import os
import re
import sys

BASE = os.path.dirname(os.path.abspath(__file__))

FAVICON = ("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E"
           "%3Crect width='64' height='64' fill='%23f4f740'/%3E"
           "%3Cpath d='M15 49V15h7l20 24V15h7v34h-7L22 25v24z' fill='%23000'/%3E%3C/svg%3E")

NOSCRIPT = ("<noscript><style>.nav-toggle,.lang{display:none}.header-bar{height:auto;flex-wrap:wrap;padding:8px 0}"
            ".site-nav{position:static;display:block;width:100%;border:0}.site-nav ul{display:flex;flex-wrap:wrap}"
            ".site-nav a{border:0;padding:6px 10px}</style></noscript>")

PAGES = [
    ("src/index.src.html", "index.html", "", ""),
    ("src/projects/whatsapp-bot.src.html", "projects/whatsapp-bot.html", "../", "../index.html"),
    ("src/projects/telegram-ai-agent.src.html", "projects/telegram-ai-agent.html", "../", "../index.html"),
    ("src/projects/web-projects.src.html", "projects/web-projects.html", "../", "../index.html"),
]


def read(rel):
    with open(os.path.join(BASE, rel), encoding="utf-8") as f:
        return f.read()


def i18n(html):
    html = re.sub(r'(alt|aria-label)="\{\{([^{}|]*)\|([^{}]*)\}\}"',
                  r'\1="\2" data-\1-id="\3"', html)
    return re.sub(r"\{\{([^{}|]*)\|([^{}]*)\}\}",
                  r'<span class="l-en" lang="en">\1</span><span class="l-id" lang="id">\2</span>',
                  html)


def inline_images(html, page_dir):
    missing = []

    def repl(match):
        rel = match.group(2)
        path = os.path.join(BASE, rel)
        if not os.path.isfile(path):
            missing.append(rel)
            return match.group(0)
        mime = mimetypes.guess_type(path)[0] or "application/octet-stream"
        with open(path, "rb") as f:
            data = base64.b64encode(f.read()).decode("ascii")
        return 'src="data:%s;base64,%s"' % (mime, data)

    html = re.sub(r'src="(\.\./)?(assets/[^"]+)"', repl, html)
    return html, missing


def build():
    css = read("css/style.css") + "\n" + read("css/responsive.css")
    js = read("js/main.js")
    problems = 0
    for src, out, root, home in PAGES:
        html = read(src)
        for name in ("header", "footer"):
            html = html.replace("<!--@include %s-->" % name, read("src/partials/%s.html" % name))
        is_project = out.startswith("projects/")
        html = (html.replace("@@HOME@@", home)
                    .replace("@@PROJ_CUR@@", 'aria-current="page"' if is_project else "")
                    .replace("@@FAVICON@@", FAVICON))
        html = i18n(html)
        html, missing = inline_images(html, root)
        html = html.replace("<!--@css-->", "<style>\n" + css + "\n</style>\n" + NOSCRIPT)
        html = html.replace("<!--@js-->", "<script>\n" + js + "\n</script>")
        for leftover in ("{{", "@@", "<!--@"):
            if leftover in html:
                print("ERROR: leftover %r in %s" % (leftover, out), file=sys.stderr)
                problems += 1
        for rel in missing:
            print("ERROR: missing image %s in %s" % (rel, out), file=sys.stderr)
            problems += 1
        target = os.path.join(BASE, out)
        os.makedirs(os.path.dirname(target), exist_ok=True)
        with open(target, "w", encoding="utf-8") as f:
            f.write(html)
        print("built %-36s %7.1f KB" % (out, len(html.encode("utf-8")) / 1024))
    return problems


if __name__ == "__main__":
    sys.exit(1 if build() else 0)
