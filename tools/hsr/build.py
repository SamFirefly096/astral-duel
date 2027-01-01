#!/usr/bin/env python3
"""Build the Honkai: Star Rail card pool for 命途对决.

Sources:
  - hsr-database/hsr.sqlite (characters, light cones, enemies; see repo hsr-database/README.md)
  - tools/hsr/enemy-index.json (303 enemy rows from BiliGame 敌人一览, with version/rank/weakness)

The generated card schema follows model.js: every visitor gets a unique id, 111+;
legacy cards keep 1..106 until the final rebuild removes them.
"""
import argparse, collections, hashlib, html, json, os, re, sqlite3, sys, unicodedata

TRIGGERS = {
    "play": "登场", "death": "谢幕", "start": "己方回合开始",
    "end": "己方回合结束", "spell": "己方施法后", "attack": "攻击后", "damaged": "受到攻击后",
    "crown": "每次加冕",
}
ACTIONS = {
    "draw": "抽取 {n} 张牌", "damage": "对敌方英雄造成 {n} 点伤害", "area": "对所有敌方随从造成 {n} 点伤害",
    "shield": "己方英雄获得 {n} 点护盾", "heal": "为己方英雄恢复 {n} 点生命", "self": "己方英雄受到 {n} 点伤害",
    "buff": "己方随从获得 +{n}/+{n}", "burn": "给敌方英雄附加燃烧 {n}", "scry": "推演 {n}",
    "mana": "获得 {n} 点战技点", "attackUp": "使目标获得 +{n} 攻击", "healthUp": "使目标获得 +{n} 生命", "strike": "对目标造成 {n} 点伤害",
    "splash": "对目标以外的敌方随从造成 {n} 点伤害", "sweep": "对所有敌方角色造成 {n} 点伤害",
    "shieldT": "使目标获得 {n} 点护盾", "healT": "恢复目标 {n} 点生命", "buffT": "使目标获得 +{n}/+{n}",
    "weakenT": "使目标失去 {n} 点攻击", "burnT": "对目标施加 {n} 层燃烧", "erodeT": "对目标施加 {n} 层侵蚀",
    "freezeT": "禁锢目标", "summon": "召唤 {n} 个召唤物", "discard": "使对手随机弃掉 {n} 张牌",
    "shieldAll": "使己方全体角色获得 {n} 点护盾", "healAll": "使己方全体角色恢复 {n} 点生命",
    "buffAll": "使己方所有随从获得 +{n}/+{n}", "weakenAll": "使所有敌方随从失去 {n} 点攻击",
}
KEYWORDS = ["嘲讽", "突进", "冲锋", "屏障", "隐匿", "汲取", "致命", "反击", "锁敌", "燃魂", "猎杀", "虫群"]

VERSION_ORDER = ["1.0", "1.1", "1.2", "1.3", "1.4", "1.5", "1.6", "2.0", "2.1", "2.2", "2.3", "2.4", "2.5", "2.6", "2.7",
                 "3.0", "3.1", "3.2", "3.3", "3.4", "3.5", "3.6", "3.7", "3.8", "4.0", "4.1", "4.2", "4.3", "4.4", "4.5", "4.6", "4.7", "4.8"]
DAMAGE_TAGS = {"单攻", "扩散", "群攻", "弹射", "横扫", "扫射", "分摊", "锁定"}
ALL_TAGS = {"群攻", "横扫", "扫射", "分摊"}
RANK_STATS = {
    "周本BOSS": (8, 7, 7, "传说"), "剧情BOSS": (7, 6, 6, "传说"), "模拟宇宙首领": (6, 6, 6, "传说"),
    "末日幻影首领": (6, 6, 6, "传说"), "末日幻影周本": (8, 7, 7, "传说"), "活动首领": (6, 6, 6, "传说"),
    "强敌": (4, 4, 4, "稀有"), "模拟宇宙精英": (4, 4, 4, "稀有"),
    "普通": (2, 2, 2, "普通"), "模拟宇宙普通": (2, 2, 2, "普通"), "召唤物": (1, 1, 1, "普通"),
}
# 令使/星神级战力与已确认的特殊角色升为传说；流萤沿用传说。
DERIVATIVE_ENEMIES = {"反物质引擎（1.0）", "灾虐的右手（1.0）", "黎明的左手（1.0）", "反物质引擎（2.4）"}
RANK_DAMAGE = {"周本BOSS": 5, "剧情BOSS": 4, "模拟宇宙首领": 4, "末日幻影首领": 4, "末日幻影周本": 5,
               "活动首领": 4, "强敌": 3, "模拟宇宙精英": 3, "普通": 2, "模拟宇宙普通": 2, "召唤物": 1}
PATH_ALL = ["毁灭", "巡猎", "智识", "同谐", "虚无", "存护", "丰饶", "记忆", "欢愉", "中立"]


def clamp(n, a, b):
    return max(a, min(b, n))


def vkey(v):
    try:
        return tuple(int(x) for x in str(v).split("."))
    except Exception:
        return (99, 99)


def clean_text(s, limit=None):
    s = s or ""
    s = re.sub(r"<[^>]+>", "", s)
    s = html.unescape(s)
    s = s.replace("\u00a0", " ")
    s = s.replace("•", "·").replace("・", "·").replace("‧", "·").replace("∙", "·")
    s = re.sub(r"\d+\[f\d+\]", "?", s)
    s = s.replace("&", "＆").replace("<", "＜").replace(">", "＞").replace('"', "“").replace("'", "’")
    s = s.replace("\r", "").strip()
    if limit:
        s = s[:limit]
    return s


def clean_name(s):
    s = clean_text(s, 120)
    return re.sub(r"\s+", " ", s).strip()


def match_key(s):
    s = unicodedata.normalize("NFKC", s or "")
    s = re.sub(r"[•·・‧∙]", "·", s)
    return re.sub(r"\s+", "", s).replace("（", "(").replace("）", ")")


def render_text(card):
    lines = []
    kw = card.get("kw") or ""
    if kw:
        lines.append(kw)
    for row in card.get("effects") or []:
        label = TRIGGERS[row["when"]]
        effect = ACTIONS[row["action"]].replace("{n}", str(row["n"]))
        if row.get("target") == "randomEnemy":
            effect = effect.replace("目标", "一个随机敌方角色")
        if card["type"] == "法术":
            if row["when"] == "play":
                lines.append("施放：" + effect.replace("目标", "一个友方随从") + "。")
            else:
                lines.append("施放：赋予该随从「" + label + "：" + effect.replace("目标", "自身") + "」。")
        else:
            lines.append(("登场" if row["when"] == "play" else label) + "：" + effect + "。")
    return "\n".join(lines)


def card_base(kind, source_id, version, order):
    return {"_kind": kind, "_sid": str(source_id), "_version": version, "_order": order}


def base_fields(name, type_, path, rarity, cost, atk, hp, group, tags, set_="星穹铁道"):
    return {
        "key": "", "name": clean_name(name), "type": type_, "path": path, "rarity": rarity,
        "cost": cost, "atk": atk, "hp": hp, "group": group or "无", "tags": tags or "",
        "kw": "", "text": "", "extra": 0, "boost": "", "field": "无", "uses": 0,
        "set": set_, "source": "", "params": {}, "native": False, "effects": [],
    }


# ---------------------------------------------------------------- helpers

def atk_pct(text):
    vals = []
    for m in re.finditer(r"(\d+(?:\.\d+)?)%\s*(?:的)?攻击力", text):
        vals.append(float(m.group(1)))
    if not vals:
        for m in re.finditer(r"攻击力\s*(\d+(?:\.\d+)?)%", text):
            vals.append(float(m.group(1)))
    return max(vals) if vals else None


def extra_mult(text):
    m = re.search(r"额外造成\s*(\d+)\s*次", text)
    if m:
        return clamp(1 + int(m.group(1)), 1, 4)
    return 1


def damage_value(text, tag, rarity, rank=None, kind="character"):
    if kind == "enemy":
        n = RANK_DAMAGE.get(rank, 2)
        if tag in ALL_TAGS:
            n = max(1, n)
        return clamp(n, 1, 8)
    pct = atk_pct(text)
    if pct is None:
        pct = 120.0
    mult = extra_mult(text)
    v = 1 + (pct / 100.0) * mult * 0.8
    n = int(round(v))
    if tag == "群攻":
        n -= 1
    return clamp(n, 1, 3)


def is_all_text(text):
    return ("全体" in text) or ("所有" in text)


def is_random_text(text):
    return ("随机" in text) and ("指定" not in text)


def sentences(text):
    return [x for x in re.split(r"[。；;\n]", text or "") if x.strip()]


def sentence_with(text, words):
    for part in sentences(text):
        if any(w in part for w in words):
            return part
    return text


def all_scope(text, words):
    part = sentence_with(text, words)
    return ("全体" in part) or ("所有" in part)


def self_scope(text, words):
    part = sentence_with(text, words)
    return ("自身" in part) or ("自己" in part)


def restore_amount(text, word):
    """Return the amount of 战技点 restored, 0 if negated or absent."""
    for part in sentences(text):
        if word not in part:
            continue
        m = re.search(r"(?:恢复|回复|获得)[^。；]{0,24}?" + word, part)
        if not m:
            continue
        if any(neg in part for neg in ("无法", "不能", "不会", "不可", "不再")):
            return 0
        n = re.search(r"(\d+)\s*(?:个|点)?\s*" + word, part)
        if n:
            return clamp(int(n.group(1)), 1, 6)
        return 1
    return 0


def enemy_token(owner_id, name, path, rarity, tokens):
    key = "hsr-t-%s-%s" % (owner_id, hashlib.md5(str(name).encode("utf-8")).hexdigest()[:8])
    if key not in tokens:
        tokens[key] = {
            "key": key, "name": clean_name(name) or "召唤物", "type": "随从", "path": "中立",
            "rarity": "普通", "cost": 0, "atk": 3 if rarity == 5 else 2, "hp": 3 if rarity == 5 else 2,
            "group": "召唤物", "tags": "召唤物", "kw": "", "text": "召唤物。", "extra": 0, "boost": "",
            "field": "无", "uses": 0, "set": "衍生牌", "source": "", "params": {}, "native": False,
            "effects": [], "target": "",
        }
    return key


def ensure_token(owner_id, name, path, rarity, tokens):
    key = "hsr-t-%s-%s" % (owner_id, hashlib.md5(str(name).encode("utf-8")).hexdigest()[:8])
    if key not in tokens:
        tokens[key] = {
            "key": key, "name": clean_name(name) or "召唤物", "type": "随从", "path": path if path in PATH_ALL else "中立",
            "rarity": "普通", "cost": 0, "atk": 3 if rarity == 5 else 2, "hp": 3 if rarity == 5 else 2,
            "group": "召唤物", "tags": "召唤物", "kw": "", "text": "召唤物。", "extra": 0, "boost": "",
            "field": "无", "uses": 0, "set": "衍生牌", "source": "", "params": {}, "native": False,
            "effects": [], "target": "",
        }
    return key


def summon_names(text):
    names = []
    names += re.findall(r"召唤【([^】]+)】", text)
    for m in re.finditer(r"召唤忆灵([^，。；\s].*?)(?=使|并|，|。|；|$)", text):
        names.append(m.group(1))
    for m in re.finditer(r"召唤「([^」]+)」([^\s，。；]{0,4})?", text):
        names.append(m.group(1) + (m.group(2) or ""))
    for m in re.finditer(r"召唤(?!物|且|忆灵|【|「)([^，。；\s]{1,10}?)(?=使|并|，|。|；|$)", text):
        names.append(m.group(1))
    clean = []
    for n in names:
        n = n.replace("「", "").replace("」", "").strip()
        if n and n not in clean:
            clean.append(n)
    return clean


def target_for_side(action, side, card_target):
    """Return a row target for a rider."""
    if action in ("area", "sweep", "shieldAll", "healAll", "buffAll", "weakenAll", "mana", "draw", "scry"):
        return None
    if action in ("mana", "summon"):
        return None
    if side == "enemy":
        if card_target == "foe":
            return "chosen"
        return "randomEnemy"
    if side == "ally":
        if action in ("shieldT", "healT", "buffT"):
            if card_target == "allies":
                return "chosen"
            return "randomAlly" if action in ("shieldT", "healT") else "randomAllyMinion"
    if side == "self":
        return "self"
    return None


def side_of(action):
    if action in ("strike", "splash", "weakenT", "burnT", "erodeT", "freezeT", "weakenAll"):
        return "enemy"
    if action in ("shieldT", "healT", "buffT"):
        return "ally"
    return "self"


def add_rider(rows, action, n, side, card_target, token=None):
    row = {"when": "play", "action": action, "n": int(n)}
    tgt = target_for_side(action, side, card_target)
    if tgt:
        row["target"] = tgt
    if token:
        row["token"] = token
    rows.append(row)


def make_riders(text, rarity, kind, card_target, primary_actions, tokens, owner, path):
    rows = []
    found = set(primary_actions)

    def has(*acts):
        return any(a in found for a in acts)

    def push(action, n, side, token=None):
        if action in found:
            return False
        add_rider(rows, action, n, side, card_target, token)
        found.add(action)
        return True

    # A small, priority-ordered subset of the original riders.
    if ("冻结" in text or "禁锢" in text) and "免疫" not in sentence_with(text, ("冻结", "禁锢")):
        push("freezeT", 1, "enemy")
    for word, act in (("灼烧", "burnT"), ("裂伤", "burnT"), ("触电", "erodeT"), ("风化", "erodeT")):
        if word in text:
            push(act, 1, "enemy")
            break
    if any(w in text for w in ("防御力降低", "攻击力降低", "速度降低", "受到的伤害提高", "受到的伤害降低", "易伤")):
        if all_scope(text, ("防御力降低", "攻击力降低", "速度降低", "受到的伤害提高", "得到的伤害降低", "易伤")):
            push("weakenAll", 1, "enemy")
        else:
            push("weakenT", 1, "enemy")
    if "召唤" in text:
        names = summon_names(text)
        if names and not has("summon"):
            tok = ensure_token(owner, names[0], path, rarity, tokens)
            push("summon", 1, "self", token=tok)
    shield_part = sentence_with(text, ("护盾", "屏障"))
    if ("护盾" in text or "屏障" in text) and any(w in shield_part for w in ("提供", "获得", "施加")):
        if all_scope(text, ("护盾", "屏障")):
            push("shieldAll", 1, "self")
        else:
            push("shieldT", 1, "ally")
    if re.search(r"(?:恢复|回复)[^。]{0,16}生命", text) or ("治疗" in text and any(w in sentence_with(text, ("治疗",)) for w in ("我方", "友方", "自身", "目标"))):
        if all_scope(text, ("治疗", "生命")):
            push("healAll", 1, "self")
        else:
            push("healT", 1, "ally")
    if restore_amount(text, "战技点") > 0:
        push("mana", clamp(restore_amount(text, "战技点"), 1, 4), "self")
    if any(w in text for w in ("攻击力提高", "速度提高", "暴击率提高", "暴击伤害提高", "防御力提高")):
        if all_scope(text, ("攻击力提高", "速度提高", "暴击率提高", "暴击伤害提高", "防御力提高")):
            push("buffAll", 1, "self")
        elif self_scope(text, ("攻击力提高", "速度提高", "暴击率提高", "暴击伤害提高", "防御力提高")):
            push("buffT", 1, "self")
        elif kind == "character" and "我方" not in sentence_with(text, ("攻击力提高", "速度提高", "暴击率提高", "暴击伤害提高", "防御力提高")):
            push("buffT", 1, "self")
        else:
            push("buffT", 1, "ally")
    return rows[:2]


# ---------------------------------------------------------------- skill parsing

def parse_skill(skill, rarity, kind, tokens, owner, path, rank=None):
    """Return (rows, card_target, primary_actions)."""
    text = clean_text(skill.get("description", ""))
    tag = skill.get("tag", "") or ""
    rows = []
    primary = []

    # ---- damage primary
    damage = False
    if tag in DAMAGE_TAGS and "造成" in text:
        damage = True
    elif tag in ("辅助", "强化", "其他", "蓄力", "") and "伤害" in text and re.search(r"造成(?!的)", text):
        damage = True

    if damage:
        n = damage_value(text, tag, rarity, rank, kind)
        random = is_random_text(text)
        if tag in ALL_TAGS:
            act = "area"
            add_rider(rows, act, n, "self", "", None)
            card_target = ""
        else:
            act = "strike"
            tgt = "randomEnemy" if random else "chosen"
            row = {"when": "play", "action": act, "n": n}
            if tgt:
                row["target"] = tgt
            rows.append(row)
            primary.append(act)
            if tag == "扩散":
                row2 = {"when": "play", "action": "splash", "n": max(1, n - 1),
                        "target": "randomEnemy" if (random) else "chosen"}
                rows.append(row2)
                primary.append("splash")
            card_target = "" if random else "foe"
        if act == "area":
            primary.append("area")
        # riders after damage
        rows += make_riders(text, rarity, kind, card_target, primary, tokens, owner, path)
        return rows, card_target, primary

    # ---- impair (妨害) primary
    if tag == "妨害":
        if "冻结" in text or "禁锢" in text:
            act = "freezeT"
        elif "灼烧" in text or "裂伤" in text:
            act = "burnT"
        elif "风化" in text or "触电" in text:
            act = "erodeT"
        else:
            act = "weakenT"
        if act == "weakenT" and all_scope(text, ("防御力降低", "攻击力降低", "受到的伤害提高", "易伤", "受到的伤害增加", "速度降低")):
            rows.append({"when": "play", "action": "weakenAll", "n": 1})
            primary.append("weakenAll")
            card_target = ""
        else:
            rows.append({"when": "play", "action": act, "n": 1,
                         "target": "chosen"})
            primary.append(act)
            card_target = "foe"
        rows += make_riders(text, rarity, kind, card_target, primary, tokens, owner, path)
        return rows, card_target, primary

    # ---- shield / heal
    if tag == "防御" or "护盾" in text:
        if all_scope(text, ("护盾", "屏障")):
            rows.append({"when": "play", "action": "shieldAll", "n": 1})
            primary.append("shieldAll")
            card_target = ""
        elif self_scope(text, ("护盾", "屏障")) and "自身以外" not in text:
            rows.append({"when": "play", "action": "shieldT", "n": 1, "target": "self"})
            primary.append("shieldT")
            card_target = ""
        else:
            rows.append({"when": "play", "action": "shieldT", "n": 1,
                         "target": "chosen"})
            primary.append("shieldT")
            card_target = "allies"
        rows += make_riders(text, rarity, kind, card_target, primary, tokens, owner, path)
        return rows, card_target, primary

    if tag == "回复" or "治疗" in text or re.search(r"(?:恢复|回复)[^。]{0,18}生命", text):
        if all_scope(text, ("治疗", "生命")):
            rows.append({"when": "play", "action": "healAll", "n": 1})
            primary.append("healAll")
            card_target = ""
        elif self_scope(text, ("治疗", "生命")) and "自身以外" not in text:
            rows.append({"when": "play", "action": "healT", "n": 1, "target": "self"})
            primary.append("healT")
            card_target = ""
        else:
            rows.append({"when": "play", "action": "healT", "n": 1,
                         "target": "chosen"})
            primary.append("healT")
            card_target = "allies"
        rows += make_riders(text, rarity, kind, card_target, primary, tokens, owner, path)
        return rows, card_target, primary

    # ---- summon primary
    if "召唤" in text and tag == "召唤":
        names = summon_names(text)
        if names:
            tok = ensure_token(owner, names[0], path, rarity, tokens)
            rows.append({"when": "play", "action": "summon", "n": 1, "token": tok})
            primary.append("summon")
            card_target = ""
            rows += make_riders(text, rarity, kind, card_target, primary, tokens, owner, path)
            return rows, card_target, primary

    # ---- buff
    if any(w in text for w in ("攻击力提高", "速度提高", "暴击率提高", "暴击伤害提高", "造成的伤害提高", "伤害提高", "防御力提高", "攻击力提升", "全体获得")):
        if all_scope(text, ("攻击力提高", "速度提高", "暴击率提高", "暴击伤害提高", "伤害提高", "防御力提高", "攻击力提升", "全体获得")):
            rows.append({"when": "play", "action": "buffAll", "n": 1})
            primary.append("buffAll")
            card_target = ""
        elif self_scope(text, ("攻击力提高", "速度提高", "暴击率提高", "暴击伤害提高", "伤害提高", "防御力提高", "攻击力提升", "全体获得")):
            rows.append({"when": "play", "action": "buffT", "n": 1, "target": "self"})
            primary.append("buffT")
            card_target = ""
        elif kind == "character" and "我方" not in sentence_with(text, ("攻击力提高", "速度提高", "暴击率提高", "暴击伤害提高", "伤害提高", "防御力提高", "攻击力提升", "全体获得")):
            rows.append({"when": "play", "action": "buffT", "n": 1, "target": "self"})
            primary.append("buffT")
            card_target = ""
        else:
            rows.append({"when": "play", "action": "buffT", "n": 1,
                         "target": "chosen"})
            primary.append("buffT")
            card_target = "allies"
        rows += make_riders(text, rarity, kind, card_target, primary, tokens, owner, path)
        return rows, card_target, primary

    # ---- mana
    if restore_amount(text, "战技点") > 0:
        rows.append({"when": "play", "action": "mana", "n": clamp(restore_amount(text, "战技点"), 1, 4)})
        primary.append("mana")
        rows += make_riders(text, rarity, kind, "", primary, tokens, owner, path)
        return rows, "", primary

    # ---- debuff without damage
    if tag == "妨害" or any(w in text for w in ("冻结", "灼烧", "风化", "触电", "裂伤", "防御力降低", "攻击力降低")):
        act = None
        if "冻结" in text or "禁锢" in text:
            act = "freezeT"
        elif "灼烧" in text or "裂伤" in text:
            act = "burnT"
        elif "风化" in text or "触电" in text:
            act = "erodeT"
        elif "防御力降低" in text or "攻击力降低" in text:
            act = "weakenT"
        if act:
            if "全体" in text:
                rows.append({"when": "play", "action": "weakenAll", "n": 1})
                primary.append("weakenAll")
                card_target = ""
            else:
                rows.append({"when": "play", "action": act, "n": 1,
                             "target": "chosen"})
                primary.append(act)
                card_target = "foe"
            rows += make_riders(text, rarity, kind, card_target, primary, tokens, owner, path)
            return rows, card_target, primary

    # ---- fallback
    if kind == "enemy":
        rows.append({"when": "play", "action": "strike", "n": RANK_DAMAGE.get(rank, 2), "target": "chosen"})
        primary.append("strike")
        card_target = "foe"
    elif tag == "辅助" or tag == "强化":
        use_all = all_scope(text, ("攻击力提高", "速度提高", "暴击率提高", "暴击伤害提高", "伤害提高", "防御力提高", "攻击力提升"))
        use_self = self_scope(text, ("攻击力提高", "速度提高", "暴击率提高", "暴击伤害提高", "伤害提高", "防御力提高", "攻击力提升"))
        rows.append({"when": "play", "action": "buffAll" if use_all else "buffT", "n": 1,
                     "target": None if use_all else ("self" if use_self else "chosen")})
        primary.append(rows[-1]["action"])
        card_target = "" if (use_all or use_self) else "allies"
    else:
        rows.append({"when": "play", "action": "strike", "n": 1,
                     "target": "chosen"})
        primary.append("strike")
        card_target = "foe"
    # remove None target fields
    for r in rows:
        if r.get("target") is None:
            r.pop("target", None)
    return rows, card_target, primary


# ---------------------------------------------------------------- character cards

def build_characters(conn, tokens):
    rows = [dict(r) for r in conn.execute("select * from characters order by version,id")]
    # Trailblazer: merge the Stelle/Caelus clones; keep one card per path (穹 kept, 星 removed).
    rows = [r for r in rows if not (r["name"].startswith("开拓者") and "（星）" in r["name"])]
    for r in rows:
        if r["name"].startswith("开拓者") and "（穹）" in r["name"]:
            r["name"] = r["name"].replace("（穹）", "")
    name_count = collections.Counter(r["name"] for r in rows)
    out = []
    for r in rows:
        name = r["name"]
        if name_count[name] > 1:
            name = name + "·" + r["path"]
        skills = json.loads(r["skills"] or "[]")
        traces = json.loads(r["traces"] or "[]")
        # pick one skill per slot, first non-empty
        slots = {}
        for s in skills:
            if not s.get("description"):
                continue
            slot = s.get("slot") or ""
            if slot not in slots:
                slots[slot] = s
        if "skill" not in slots:
            for s in skills:
                if s.get("type") == "战技" and s.get("description"):
                    slots["skill"] = s
                    break
        if "ultimate" not in slots:
            for s in skills:
                if s.get("type") == "终结技" and s.get("description"):
                    slots["ultimate"] = s
                    break
        skill = slots.get("skill") or slots.get("basic") or slots.get("elation") or {}
        talent = slots.get("talent") or {}
        rarity = 5 if r["rarity"] == 5 else 4

        play_rows, target, play_primary = parse_skill(skill, rarity, "character", tokens, r["id"], r["path"])

        # any named summon not already handled by a skill becomes an on-play summon
        all_summon_names = []
        for sk in skills:
            for n in summon_names(clean_text(sk.get("description", ""))):
                if n not in all_summon_names:
                    all_summon_names.append(n)
        if all_summon_names and not any(x["action"] == "summon" for x in play_rows):
            tok = ensure_token(r["id"], all_summon_names[0], r["path"], rarity, tokens)
            play_rows.append({"when": "play", "action": "summon", "n": 1, "token": tok})

        # keyword passives
        all_text = " ".join(clean_text(s.get("description", "")) for s in skills)
        if "反击" in all_text:
            kw = "反击"
        elif "嘲讽" in all_text or "吸引火力" in all_text:
            kw = "嘲讽"
        else:
            kw = ""

        # stats / cost
        base_atk, base_hp = (4, 4) if rarity == 5 else (2, 3)
        if r["path"] in ("毁灭", "巡猎"):
            base_atk, base_hp = base_atk + 1, max(1, base_hp - 1)
        elif r["path"] in ("同谐", "丰饶", "存护"):
            base_atk, base_hp = max(1, base_atk - 1), base_hp + 1
        cost = 6 if rarity == 5 else 4
        char_rarity = "传说" if rarity == 5 else "稀有"
        skill_data = []
        for label, slot in (("普攻", "basic"), ("战技", "skill"), ("终结技", "ultimate"),
                            ("天赋", "talent"), ("秘技", "technique"), ("欢愉技", "elation")):
            s = slots.get(slot)
            if s and s.get("description") and s.get("type") != "固有行迹":
                skill_data.append({"kind": label, "name": clean_name(s.get("name", "")),
                                   "body": clean_text(s.get("description", ""))})
        for t in traces[:3]:
            if t.get("description"):
                skill_data.append({"kind": "额外能力", "name": clean_name(t.get("name", "")),
                                   "body": clean_text(t.get("description", ""))})
        c = base_fields(name, "随从", r["path"], char_rarity, cost, base_atk, base_hp,
                        r["camp"] or "无", "、".join([x for x in (r["element"], r["path"]) if x]))
        c.update({
            "_kind": "character", "_version": r["version"], "_sid": str(r["id"]),
            "_order": int(r["id"]) if str(r["id"]).isdigit() else 10 ** 9,
            "key": "hsr-c-%s" % r["id"], "source": "星铁 " + r["version"], "version": r["version"],
            "element": r["element"], "target": target or "",
            "effects": (play_rows)[:6], "lore": character_lore(slots, traces, skills),
            "skills": skill_data,
        })
        if not c["effects"]:
            c["effects"] = [{"when": "play", "action": "strike", "n": 1, "target": "chosen"}]
            c["target"] = "foe"
        c["kw"] = kw
        c["text"] = render_text(c)
        out.append(c)
    return out


def character_lore(slots, traces, skills):
    items = []
    # chronological/main slots
    for label, key in (("普攻", "basic"), ("战技", "skill"), ("终结技", "ultimate"), ("天赋", "talent"), ("秘技", "technique"), ("欢愉技", "elation")):
        s = slots.get(key)
        if s and s.get("description") and s.get("type") != "固有行迹":
            items.append("【%s】%s：%s" % (label, clean_name(s.get("name", "")), clean_text(s.get("description", ""), 120)))
    for t in traces[:3]:
        if t.get("description"):
            items.append("【额外能力】%s：%s" % (clean_name(t.get("name", "")), clean_text(t.get("description", ""), 100)))
    return clean_text("；".join(items), 1900)


# ---------------------------------------------------------------- light cones

def lc_effect(r1_text):
    text = clean_text(r1_text or "")
    has_atk = any(w in text for w in ("攻击力", "暴击率", "暴击伤害", "造成的伤害", "伤害提高", "速度"))
    has_hp = any(w in text for w in ("生命值", "防御力", "治疗量", "护盾量"))
    return has_atk, has_hp


def build_light_cones(conn):
    rows = [dict(r) for r in conn.execute("select * from light_cones order by version,id")]
    out = []
    for r in rows:
        raw = json.loads(r["raw"] or "{}")
        effect = (raw.get("effectByRefinement") or {}).get("R1") or raw.get("effect") or ""
        text = clean_text(effect)
        rarity = int(r["rarity"] or 3)
        atk = 5 if rarity == 5 else 4 if rarity == 4 else 3
        has_atk, has_hp = lc_effect(text)
        if rarity == 5:
            eq_a, eq_h = (1, 3) if (has_hp and not has_atk) else (2, 2)
            cost = 3
        elif rarity == 4:
            eq_a, eq_h = (1, 2) if (has_hp and not has_atk) else (2, 1)
            cost = 2
        else:
            eq_a, eq_h = (1, 1)
            cost = 1
        c = base_fields(r["name"], "法术", r["path"], {5: "史诗", 4: "稀有", 3: "普通"}.get(rarity, "普通"), cost, 0, 0,
                        "星穹铁道", "光锥")
        c.update({
            "_kind": "lc", "_version": r["version"], "_sid": str(r["id"]),
            "_order": int(r["id"]) if str(r["id"]).isdigit() else 10 ** 9,
            "key": "hsr-lc-%s" % r["id"], "source": "星铁 " + r["version"], "version": r["version"],
            "target": "ally", "effects": [
                {"when": "play", "action": action, "n": n, "target": "chosen"}
                for action, n in ([("buffT", eq_a)] if eq_a == eq_h else [("attackUp", eq_a), ("healthUp", eq_h)])
            ], "kw": "",
            "lore": clean_text(("叠影1阶：%s\n%s" % (text, r["lore"] or "")), 1900),
        })
        # one simple passive
        if restore_amount(text, "战技点") > 0:
            c["effects"].append({"when": "start" if rarity == 5 else "play", "action": "mana", "n": clamp(restore_amount(text, "战技点"), 1, 4)})
        elif "追加攻击" in text:
            c["effects"].append({"when": "attack", "action": "strike", "n": 1, "target": "randomEnemy"})
        elif "受到攻击" in text and ("屏障" in text or "护盾" in text):
            c["effects"].append({"when": "damaged", "action": "shieldT", "n": 1, "target": "self"})
        elif any(w in text for w in ("防御力降低", "攻击力降低", "易伤", "负面效果")):
            c["effects"].append({"when": "attack", "action": "weakenT", "n": 1, "target": "randomEnemy"})
        c["text"] = render_text(c)
        out.append(c)
    return out


# ---------------------------------------------------------------- enemies

def build_enemies(conn, wiki_rows, tokens):
    by_name = collections.defaultdict(list)
    for row in conn.execute("select * from enemies"):
        by_name[match_key(row["name"])].append(dict(row))
    name_count = collections.Counter(w["name"] for w in wiki_rows)
    used_keys = set()
    out = []
    generic = None
    for idx, w in enumerate(wiki_rows):
        name = clean_text(w["name"], 120)
        cands = by_name.get(match_key(w["name"]), [])
        version = w["p6"]
        cands_match = [c for c in cands if c.get("version") == version]
        pool = cands_match or cands
        if pool:
            chosen = sorted(pool, key=lambda c: (len(str(c["id"])), str(c["id"])))[0]
        else:
            chosen = {"id": "0", "skills": "[]", "description": ""}
        skills = json.loads(chosen.get("skills") or "[]")
        # choose a non-summon skill for the on-play effect
        cands_skill = [s for s in skills if s.get("type") == "技能" and s.get("description") and s.get("tag") != "召唤"]
        if not cands_skill:
            cands_skill = [s for s in skills if s.get("description") and s.get("tag") != "召唤"]
        if not cands_skill:
            cands_skill = [s for s in skills if s.get("description")]
        skill = cands_skill[-1] if cands_skill else {"description": "", "tag": "", "name": ""}
        rank = w.get("p2", "普通")
        cost, atk, hp, rarity = RANK_STATS.get(rank, (2, 2, 2, "稀有"))
        card_name = name
        if name_count[w["name"]] > 1:
            card_name = name + "（" + version + "）"
        enemy_type = "衍生物" if card_name in DERIVATIVE_ENEMIES else "随从"
        c = base_fields(card_name, enemy_type, "中立", rarity, cost, atk, hp, w.get("p1") or "无",
                        "、".join(x for x in (w.get("p3"), w.get("p2")) if x))
        c.update({
            "_kind": "enemy", "_version": version, "_sid": str(chosen["id"]), "_order": idx,
            "key": "hsr-e-%s" % chosen["id"], "source": "星铁 " + version, "version": version,
            "element": w.get("p4") or "", "weak": w.get("p3") or "", "rank": rank,
            "target": "",
            "lore": enemy_lore(skills) or clean_text(chosen.get("description", ""), 1900) or "敌方单位。",
        })
        rows, target, _ = parse_skill(skill, 5 if rarity == "传说" else 4, "enemy", tokens, "e" + str(chosen["id"]), "中立", rank)
        c["effects"] = rows[:6]
        c["target"] = target or ""
        if not c["effects"]:
            c["effects"] = [{"when": "play", "action": "strike", "n": RANK_DAMAGE.get(rank, 2), "target": "chosen"}]
            c["target"] = "foe"
        c["kw"] = "反击" if "反击" in " ".join(clean_text(s.get("description", "")) for s in skills) else ""
        c["text"] = render_text(c)
        if c["key"] in used_keys:
            c["key"] += "-v" + version
        used_keys.add(c["key"])
        out.append(c)
    return out


def enemy_lore(skills):
    items = []
    for s in skills[:6]:
        if not s.get("description"):
            continue
        items.append("【%s】%s：%s" % (s.get("type") or "技能", clean_name(s.get("name", "")), clean_text(s.get("description", ""), 110)))
    return clean_text("；".join(items), 1900)


# ---------------------------------------------------------------- merge / rules

def load_rules(path):
    raw = open(path, encoding="utf-8").read()
    i = raw.find("{")
    j = raw.rfind("}")
    return json.loads(raw[i:j + 1])


def write_rules(path, db):
    open(path, "w", encoding="utf-8").write("globalThis.DB = " + json.dumps(db, ensure_ascii=False, indent=2) + "\n")


def assign_ids(cards, tokens):
    for c in cards:
        c["id"] = 0
    cards.sort(key=lambda c: (vkey(c["_version"]), {"character": 0, "lc": 1, "enemy": 2}[c["_kind"]], c["_order"]))
    next_id = 111
    for c in cards:
        c["id"] = next_id
        next_id += 1
    # tokens sorted by key; ids above the card range
    for i, k in enumerate(sorted(tokens)):
        tokens[k]["id"] = 9001 + i
    return cards


def clean_card(c):
    for k in ("_kind", "_sid", "_version", "_order"):
        c.pop(k, None)
    c["lore"] = clean_text(c.get("lore", ""), 1900)
    c["text"] = clean_text(c.get("text", ""), 590)
    if not c["text"]:
        c["text"] = ""
    return c


def card_schema(c):
    return [c["key"], c["type"], ",".join(sorted(c["params"].keys()))]


def main():
    ap = argparse.ArgumentParser()
    root = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
    ap.add_argument("--db", default=os.environ.get("HSR_DB") or os.path.normpath(os.path.join(root, "..", "hsr-database", "hsr.sqlite")))
    ap.add_argument("--enemies", default=os.path.join(os.path.dirname(__file__), "enemy-index.json"))
    ap.add_argument("--cards", default=os.path.join(root, "cards.json"))
    ap.add_argument("--rules", default=os.path.join(root, "rules.js"))
    ap.add_argument("--through", default="4.8")
    ap.add_argument("--final", action="store_true")
    args = ap.parse_args()
    conn = sqlite3.connect(args.db)
    conn.row_factory = sqlite3.Row
    wiki = json.load(open(args.enemies, encoding="utf-8"))
    tokens = {}
    chars = build_characters(conn, tokens)
    lcs = build_light_cones(conn)
    enemies = build_enemies(conn, wiki, tokens)
    char_names = {c["name"] for c in chars}
    for e in enemies:
        if e["name"] in char_names:
            e["name"] = e["name"] + "（敌方）"
    cards = chars + lcs + enemies
    assign_ids(cards, tokens)
    # ---- merge
    existing = json.load(open(args.cards, encoding="utf-8"))
    if args.final:
        final_cards = [c for c in cards if vkey(c["_version"]) <= vkey(args.through)]
    else:
        legacy = [c for c in existing if c["id"] <= 106]
        final_cards = legacy + [c for c in cards if vkey(c["_version"]) <= vkey(args.through)]
        final_cards.sort(key=lambda c: c["id"])
    # Preserve expansion assignment from the live card database for regenerated cards.
    existing_by_key = {c["key"]: c for c in existing}
    for c in final_cards:
        ex = existing_by_key.get(c["key"])
        if not ex:
            continue
        if not c.get("expansion") and ex.get("expansion"):
            c["expansion"] = ex["expansion"]
        # Preserve manual path conversions (for example neutral-to-path enemy rebalances).
        if ex.get("path"):
            c["path"] = ex["path"]
        if ex.get("paths"):
            c["paths"] = ex["paths"]
    # strip private markers and sort
    final_cards = [clean_card(c) for c in final_cards]
    final_cards.sort(key=lambda c: c["id"])
    # Hand-authored cards and redesigns take precedence over the raw import.
    manual = {c["key"]: c for c in existing if c.get("source") == "命途工坊" or c.get("designed")}
    final_cards = [manual.pop(c["key"], c) for c in final_cards]
    final_cards.extend(c for c in manual.values() if c.get("source") == "命途工坊" or c.get("designed"))
    final_cards.sort(key=lambda c: c["id"])
    if len({c["id"] for c in final_cards}) != len(final_cards):
        raise ValueError("手工牌与导入牌编号冲突，请先为新牌分配独立编号")
    # tokens actually referenced
    used_tokens = set()
    for c in final_cards:
        for row in c.get("effects", []):
            if row.get("token"):
                used_tokens.add(row["token"])
    token_list = []
    for k in sorted(tokens):
        if k in used_tokens:
            t = clean_card(tokens[k])
            token_list.append(t)
    json.dump(final_cards, open(args.cards, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    open(args.cards, "a", encoding="utf-8").write("\n")
    # rules
    db = load_rules(args.rules)
    db["schema"] = [card_schema(c) for c in final_cards if c["id"] < 10001]
    db["tokens"] = token_list
    write_rules(args.rules, db)
    print("cards", len(final_cards), "chars", len(chars), "lcs", len(lcs), "enemies", len(enemies), "tokens", len(token_list))


if __name__ == "__main__":
    main()
