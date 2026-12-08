#!/usr/bin/env python3
"""Собирает структуру и содержимое файлов проекта в один .txt для ИИ.

По умолчанию пропускает служебные каталоги (node_modules, .git, build, venv…),
бинарные файлы, крупные файлы, lock-файлы и секреты (.env, ключи). Итог — один
текстовый файл: дерево проекта + содержимое файлов с заголовками.

Примеры:
    python dump_project.py
    python dump_project.py ../my-project -o snapshot.txt
    python dump_project.py --max-file-kb 1024 --include-locks
    python dump_project.py --exclude '*.svg' --no-contents
"""

from __future__ import annotations

import argparse
import datetime as dt
import fnmatch
import os
import sys
from pathlib import Path

DEFAULT_EXCLUDE_DIRS = {
    '.git',
    '.hg',
    '.svn',
    'node_modules',
    'bower_components',
    'build',
    'dist',
    'out',
    'target',
    'bin',
    'obj',
    'coverage',
    '.next',
    '.nuxt',
    '.svelte-kit',
    '.cache',
    '.parcel-cache',
    '__pycache__',
    '.pytest_cache',
    '.mypy_cache',
    '.ruff_cache',
    '.tox',
    'venv',
    '.venv',
    'env',
    '.env',
    '.idea',
    '.vscode',
    '.gradle',
    '.terraform',
    'vendor',
    'Pods',
    '.DS_Store',
}

DEFAULT_EXCLUDE_GLOBS = [
    # прошлые дампы проекта
    'snapshot.txt',
    'project_snapshot.txt',
    # секреты и приватные ключи
    '.env',
    '.env.local',
    '.env.development',
    '.env.production',
    '.env.test',
    '.npmrc',
    '.netrc',
    '.git-credentials',
    '*.pem',
    '*.key',
    '*.p12',
    '*.pfx',
    'id_rsa*',
    'id_ed25519*',
    # бинарники/базы/архивы/медиа
    '*.sqlite',
    '*.sqlite3',
    '*.db',
    '*.log',
    '*.bin',
    '*.exe',
    '*.dll',
    '*.so',
    '*.dylib',
    '*.o',
    '*.a',
    '*.class',
    '*.jar',
    '*.zip',
    '*.tar',
    '*.gz',
    '*.7z',
    '*.rar',
    '*.pdf',
    '*.png',
    '*.jpg',
    '*.jpeg',
    '*.gif',
    '*.webp',
    '*.ico',
    '*.bmp',
    '*.tiff',
    '*.woff',
    '*.woff2',
    '*.ttf',
    '*.eot',
    '*.mp3',
    '*.mp4',
    '*.mov',
    '*.avi',
    '*.webm',
]

LOCK_FILES = ['package-lock.json', 'yarn.lock', 'pnpm-lock.yaml', 'composer.lock']

SAFE_ENV_SUFFIXES = ('.example', '.sample', '.template')


def matches_any(name: str, patterns: list[str]) -> bool:
    return any(fnmatch.fnmatch(name, pattern) for pattern in patterns)


def is_secret_env(path: Path) -> bool:
    name = path.name
    if name == '.env' or name.startswith('.env.'):
        return not name.endswith(SAFE_ENV_SUFFIXES)
    return False


def should_skip(path: Path, root: Path, args: argparse.Namespace) -> str | None:
    """Возвращает причину пропуска или None."""
    name = path.name
    rel = path.relative_to(root).as_posix()

    if path.resolve() == args.output_path:
        return 'этот файл отчёта'
    if is_secret_env(path):
        return 'секрет (.env)'
    if matches_any(name, DEFAULT_EXCLUDE_GLOBS):
        return 'бинарник/секрет по маске'
    if not args.include_locks and name in LOCK_FILES:
        return 'lock-файл (--include-locks)'
    if matches_any(rel, args.exclude) or matches_any(name, args.exclude):
        return 'исключено пользователем'

    try:
        size = path.stat().st_size
    except OSError as exc:
        return f'нет доступа ({exc})'
    if size > args.max_file_kb * 1024:
        return f'больше {args.max_file_kb} КБ'
    if size == 0:
        return None

    return None


def read_text(path: Path) -> tuple[str | None, str | None]:
    """Читает текст (utf-8, запасной cp1251). Возвращает (текст, причина)."""
    try:
        data = path.read_bytes()
    except OSError as exc:
        return None, f'не читается ({exc})'

    if b'\x00' in data[:8192]:
        return None, 'бинарный файл'

    for encoding in ('utf-8-sig', 'cp1251'):
        try:
            return data.decode(encoding), None
        except UnicodeDecodeError:
            continue
    return None, 'не текст (не UTF-8/cp1251)'


def render_tree(tree: dict, prefix: str = '') -> list[str]:
    lines: list[str] = []
    entries = sorted(tree.items(), key=lambda kv: (kv[1] is None, kv[0].lower()))
    for index, (name, child) in enumerate(entries):
        last = index == len(entries) - 1
        branch = '└── ' if last else '├── '
        is_dir = isinstance(child, dict)
        lines.append(prefix + branch + name + ('/' if is_dir else ''))
        if is_dir:
            lines.extend(render_tree(child, prefix + ('    ' if last else '│   ')))
    return lines


def build_tree(paths: list[Path], root: Path) -> dict:
    tree: dict = {}
    for path in paths:
        node = tree
        parts = path.relative_to(root).parts
        for part in parts[:-1]:
            node = node.setdefault(part, {})
        node.setdefault(parts[-1], None)
    return tree


def human_size(size: int) -> str:
    value = float(size)
    for unit in ('Б', 'КБ', 'МБ'):
        if value < 1024 or unit == 'МБ':
            return f'{value:.1f} {unit}' if unit != 'Б' else f'{int(value)} {unit}'
        value /= 1024
    return f'{size} Б'


def main() -> int:
    parser = argparse.ArgumentParser(
        description='Дамп структуры и содержимого проекта в один .txt для ИИ.'
    )
    parser.add_argument('root', nargs='?', default='.', help='корень проекта (по умолчанию: .)')
    parser.add_argument('-o', '--output', help='выходной .txt (по умолчанию: snapshot.txt в корне)')
    parser.add_argument(
        '--max-file-kb',
        type=int,
        default=512,
        help='пропускать файлы больше N КБ (по умолчанию: 512)',
    )
    parser.add_argument(
        '--include-locks',
        action='store_true',
        help='включить package-lock.json и другие lock-файлы',
    )
    parser.add_argument(
        '--exclude',
        action='append',
        default=[],
        help='доп. глоб-исключение по имени или пути (можно несколько раз)',
    )
    parser.add_argument('--no-contents', action='store_true', help='только дерево, без содержимого')
    args = parser.parse_args()

    root = Path(args.root).expanduser().resolve()
    if not root.is_dir():
        print(f'Ошибка: каталог не найден: {root}', file=sys.stderr)
        return 1

    output = Path(args.output).expanduser() if args.output else root / 'snapshot.txt'
    output = output.resolve()
    args.output_path = output

    files: list[Path] = []
    skipped: list[tuple[str, str]] = []

    for dirpath, dirnames, filenames in os.walk(root, followlinks=False):
        dirnames[:] = sorted(
            d for d in dirnames
            if d not in DEFAULT_EXCLUDE_DIRS and not d.endswith('.egg-info')
        )
        for name in sorted(filenames):
            path = Path(dirpath) / name
            if path.is_symlink():
                skipped.append((path.relative_to(root).as_posix(), 'символическая ссылка'))
                continue
            reason = should_skip(path, root, args)
            if reason:
                skipped.append((path.relative_to(root).as_posix(), reason))
            else:
                files.append(path)

    contents: dict[Path, str] = {}
    if not args.no_contents:
        kept: list[Path] = []
        for path in files:
            text, reason = read_text(path)
            if text is None:
                skipped.append((path.relative_to(root).as_posix(), reason or 'пропущен'))
            else:
                contents[path] = text
                kept.append(path)
        files = kept

    total_bytes = sum(p.stat().st_size for p in files)
    tree_lines = render_tree(build_tree(files, root))
    stamp = dt.datetime.now().strftime('%Y-%m-%d %H:%M')

    output.parent.mkdir(parents=True, exist_ok=True)
    with output.open('w', encoding='utf-8', newline='\n') as out:
        out.write(f'# Дамп проекта: {root.name}\n')
        out.write(f'# Сгенерировано: {stamp}\n')
        out.write(f'# Корень: {root}\n')
        out.write(f'# Файлов: {len(files)}, объём: {human_size(total_bytes)}\n\n')

        out.write('=' * 78 + '\n')
        out.write('СТРУКТУРА ПРОЕКТА\n')
        out.write('=' * 78 + '\n')
        out.write(f'{root.name}/\n')
        for line in tree_lines:
            out.write(line + '\n')

        if skipped:
            out.write('\n' + '=' * 78 + '\n')
            out.write('ПРОПУЩЕННЫЕ ФАЙЛЫ\n')
            out.write('=' * 78 + '\n')
            for rel, reason in sorted(skipped):
                out.write(f'- {rel} — {reason}\n')

        if not args.no_contents:
            for path in files:
                rel = path.relative_to(root).as_posix()
                out.write('\n' + '=' * 78 + '\n')
                out.write(f'FILE: {rel}\n')
                out.write('=' * 78 + '\n')
                text = contents[path]
                out.write(text)
                if text and not text.endswith('\n'):
                    out.write('\n')

    print(f'Готово: {output}')
    print(f'Файлов: {len(files)}, объём: {human_size(total_bytes)}, пропущено: {len(skipped)}')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
