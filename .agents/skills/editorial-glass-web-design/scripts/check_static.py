#!/usr/bin/env python3
"""Small offline HTML smoke check; intentionally not an accessibility audit."""
import argparse
from html.parser import HTMLParser
from pathlib import Path
import sys


class Page(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.language = False
        self.viewport = False
        self.title = False
        self.h1 = 0
        self.images_without_alt = 0
        self.empty_links = 0
        self.main = 0

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'html':
            self.language = bool(a.get('lang', '').strip())
        elif tag == 'meta' and a.get('name', '').lower() == 'viewport':
            self.viewport = True
        elif tag == 'title':
            self.title = True
        elif tag == 'h1':
            self.h1 += 1
        elif tag == 'main':
            self.main += 1
        elif tag == 'img' and 'alt' not in a:
            self.images_without_alt += 1
        elif tag == 'a' and (not a.get('href') or a.get('href') == '#'):
            self.empty_links += 1


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('html', type=Path)
    args = parser.parse_args()
    try:
        text = args.html.read_text(encoding='utf-8-sig')
    except (OSError, UnicodeError) as exc:
        print(f'ERROR: unable to read HTML: {exc}', file=sys.stderr)
        return 2
    page = Page()
    try:
        page.feed(text)
    except Exception as exc:
        print(f'ERROR: unable to parse HTML: {exc}', file=sys.stderr)
        return 2
    tests = {
        'document language': page.language,
        'viewport meta': page.viewport,
        'title element': page.title,
        'exactly one h1': page.h1 == 1,
        'main landmark': page.main >= 1,
        'all images have alt attribute': page.images_without_alt == 0,
        'no empty/hash-only links': page.empty_links == 0,
    }
    for label, ok in tests.items():
        print(f'{"PASS" if ok else "FAIL"}: {label}')
    print('NOTE: smoke checks only; render, functionality and accessibility require separate testing.')
    return 0 if all(tests.values()) else 1


if __name__ == '__main__':
    raise SystemExit(main())
