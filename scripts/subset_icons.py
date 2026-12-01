#!/usr/bin/env python3
"""按项目实际用到的 Material Symbols 生成子集字体 + 码点表。

背景：material-symbols 全量 woff2 有 3.78MB，首屏即使只显示十几个图标也要整包下载。
Material Symbols 同时提供 BMP 兼容码点（U+E000 起），因此可以：
  1. 扫描 src 下所有 `ms:<name>`（含连字符写法），得到显式图标集合；
  2. 额外收录源码中出现、且字体里真实存在的图标名（分类图标由 CATEGORY_ICONS
     动态拼成 `ms:${icon}`，只扫 `ms:` 会漏掉它们；多收几十个只增加几十 KB）；
  3. 用 code point 子集化字体（不走 ligature，避免 GSUB 闭包把 6000+ 图标全带回来）；
  4. 生成 AppIcon 使用的 name -> char 映射。

依赖：pip install fonttools brotli
用法：python3 scripts/subset_icons.py   （或 npm run icons:subset）
新增图标后必须重跑，否则 AppIcon 会回退到 help 并在 dev 控制台告警。
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "src"
FONT_IN = ROOT / "node_modules/material-symbols/material-symbols-outlined.woff2"
FONT_OUT = SRC / "assets/fonts/material-symbols-subset.woff2"
MAP_OUT = SRC / "components/common/icon-codepoints.ts"

# (?<![A-Za-z0-9_]) 防止把 `align-items:center` 里的 `ms:center` 误判成图标
ICON_RE = re.compile(r"(?<![A-Za-z0-9_])ms:([a-z0-9_-]+)")
STRING_RE = re.compile(r"['\"`]([a-z0-9_-]{2,40})['\"`]")


def source_files():
    for path in SRC.rglob("*"):
        if path.suffix in {".vue", ".ts", ".js"}:
            yield path


def main() -> int:
    if not FONT_IN.exists():
        print(f"找不到源字体：{FONT_IN}", file=sys.stderr)
        return 1

    # 全量字体的 glyph 名就是图标名（不含 .fill 变体）
    full_font = TTFont(FONT_IN)
    glyph_names = {g for g in full_font.getGlyphOrder() if not g.endswith(".fill")}
    cmap = full_font.getBestCmap()

    explicit: set[str] = set()
    incidental: set[str] = set()
    for path in source_files():
        text = path.read_text(errors="ignore")
        for match in ICON_RE.finditer(text):
            explicit.add(match.group(1).replace("-", "_"))
        for match in STRING_RE.finditer(text):
            name = match.group(1).replace("-", "_")
            if name in glyph_names:
                incidental.add(name)

    # help 是 AppIcon 的兜底图标，必须始终保留
    explicit.add("help")
    names = explicit | incidental

    codepoints: dict[str, int] = {}
    missing: list[str] = []
    for name in sorted(names):
        # 同一图标可能有多个兼容码点（如 search 的 E8B6 / EF7A），取 BMP 内最小值最稳
        candidates = [cp for cp, glyph in cmap.items() if glyph == name and cp <= 0xFFFF]
        if candidates:
            codepoints[name] = min(candidates)
        elif name in explicit:
            missing.append(name)

    if missing:
        print("以下图标在 Material Symbols 中不存在，请改名或删除：", file=sys.stderr)
        print("  " + ", ".join(missing), file=sys.stderr)
        return 1

    FONT_OUT.parent.mkdir(parents=True, exist_ok=True)
    subset.main(
        [
            str(FONT_IN),
            f"--unicodes={','.join(f'U+{cp:04X}' for cp in codepoints.values())}",
            "--layout-features=",  # 按码点渲染，不需要 ligature，避免 GSUB 闭包膨胀
            "--no-hinting",
            "--flavor=woff2",
            f"--output-file={FONT_OUT}",
        ]
    )

    lines = [
        "// 由 scripts/subset_icons.py 生成，勿手改。",
        "// Material Symbols 的 ligature 文本（如 'arrow_back'）在子集字体中没有 GSUB 规则，",
        "// 必须按码点渲染；新增图标后重跑脚本，否则 AppIcon 会回退到 help 并告警。",
        "export const ICON_CODEPOINTS: Record<string, string> = {",
    ]
    for name in sorted(codepoints):
        lines.append(f"  {name}: '\\u{codepoints[name]:04x}',")
    lines.append("}")
    lines.append("")
    MAP_OUT.write_text("\n".join(lines))

    print(f"icons: {len(codepoints)}")
    print(f"font : {FONT_OUT.relative_to(ROOT)}  {FONT_OUT.stat().st_size / 1024:.1f} KB")
    print(f"map  : {MAP_OUT.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
