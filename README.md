# 🏮 Goldweaver - PKM Gamification Plugin for Obsidian

**Transform your Personal Knowledge Management into an engaging cultivation journey!**

Goldweaver is a comprehensive Obsidian plugin that gamifies your note-taking experience through a **dual progression system**: passive vault-wide statistics (**Shen Points**) and active note cultivation (**Cultivation XP**).

## 🎯 Core Philosophy

> "学而不思则罔，思而不学则殆。"
> *"Learning without thought is labor lost; thought without learning is perilous."*
> — Confucius, Analects 2.15

Goldweaver combines Eastern philosophical wisdom with modern PKM principles to create a meaningful progression system that rewards both **quantity** (building your knowledge base) and **quality** (refining individual notes).

---

## 🌟 Key Features

### 1. 🔥 **Cultivation System** (v2.0.0 - NEW!)

**Active Gamification** - Take control of your progression!

- **Actively cultivate** individual notes by clicking the cultivation button
- Earn **XP** based on 5 quality criteria (max 110 XP per note)
- Progress through **9 cultivation stages** with Chinese names
- **Equal start for everyone** - vault size doesn't matter, only active improvement counts
- **Multiple cultivations allowed** - earn XP only for actual improvements

#### XP Calculation Criteria:

| Category | Max XP | How to Earn |
|----------|--------|-------------|
| 📝 **Umfang** (Scope) | 20 XP | Word count: >50 (+5), >200 (+5), >500 (+5), >1000 (+5) |
| 🔗 **Vernetzung** (Links) | 30 XP | 3 XP per link (uses Obsidian's MetadataCache) |
| ✍️ **Eigener Content** (Own Content) | 30 XP | Ratio of own writing vs. quoted/foreign content |
| 🏗️ **Struktur** (Structure) | 20 XP | Headings (+5), Tags (+5), Frontmatter (+5), Lists (+5) |
| 📅 **Alter-Bonus** (Age Bonus) | 10 XP | Notes >7 days old get revision bonus |

#### 9 Cultivation Stages:

1. **凡人 Sterblicher** (0-100 XP) - The Mortal
2. **入門 Eingeweihter** (100-300 XP) - The Initiate
3. **築基 Fundament** (300-700 XP) - Foundation Building
4. **開光 Erleuchtung** (700-1500 XP) - Enlightenment
5. **金丹 Goldener Kern** (1500-3000 XP) - Golden Core
6. **元嬰 Geist-Embryo** (3000-6000 XP) - Spirit Embryo
7. **出竅 Seelen-Austritt** (6000-12000 XP) - Soul Exit
8. **分神 Geist-Teilung** (12000-25000 XP) - Spirit Division
9. **大乘 Große Vollendung** (25000+ XP) - Great Perfection

---

### 2. 📊 **Shen Points System** (Passive)

**Automatic vault-wide statistics**

- Calculates points based on your entire vault
- Tracks: Notes, Links, MOCs, Synthesis Notes
- **Network Analysis**: Coverage ratio, orphaned notes detection
- **Consistency Multiplier**: Rewards regular activity over 30/90/365 days
- **Energy Balance**: Confucian (Structure), Daoist (Connection), Buddhist (Depth)

---

### 3. 🎭 **LYT Archetypes** (Optional)

Self-assessment system based on Nick Milo's **Linking Your Thinking** framework:

- 🔮 **Inner Guide**: Self-reflection & personal insights
- 🔬 **Synthesizer**: Gathering & processing information
- 🏭 **Producer**: External deliverables & outputs
- 🎨 **Creative**: Expressive, narrative creation

**Two rating methods:**
1. **Frontmatter properties** (0-10 points per note)
2. **Folder assignments** (5 points per note)

---

### 4. 💬 **Daily Quotes**

Inspirational quotes from Eastern philosophy displayed randomly in the dashboard:
- **30 quotes** from Confucius, Laozi, Zhuangzi, Mencius, Buddhist texts
- Original text + translation + source
- New quote on each dashboard refresh

---

### 5. 🎯 **Personalized Quests**

Daily recommendations based on your weakest "energy":
- MOC development quests
- Networking/linking quests
- Synthesis and reflection quests

---

## 🚀 Quick Start

### Installation

1. Download the latest release
2. Extract to `.obsidian/plugins/goldweaver/`
3. Enable the plugin in Obsidian settings
4. Open dashboard via ribbon icon (⭐) or command palette

### First Steps with Cultivation

1. **Open your dashboard**: Click the star icon in the left ribbon
2. **Review the cultivation section**: See your current level (starts at 凡人 Sterblicher)
3. **Open a note** you want to cultivate
4. **Click "🔥 KULTIVIERE AKTUELLE NOTE"** or use hotkey `Cmd/Ctrl+Shift+K`
5. **Review the results**: A notice shows you how much XP you earned and why

### Marking Foreign Content

To get accurate XP for "own content", mark quoted or foreign content:

```markdown
Your own thoughts and writing here.

%% START_FOREIGN %%
This is a quote from someone else.
"The Dao that can be told is not the eternal Dao."
%% END_FOREIGN %%

More of your own content.

%% START_FOREIGN: Niklas Luhmann - Zettelkasten (1992) %%
Luhmann's quote about communication partner.
%% END_FOREIGN %%
```

**Note**: Everything between `%% START_FOREIGN %%` and `%% END_FOREIGN %%` is counted as foreign content. The optional source information (after `:` or space) is for your documentation only - the parser ignores it.

---

## ⚙️ Configuration

### Settings

- **Auto-Refresh**: Automatically update statistics
- **Refresh Interval**: How often to update (minutes)
- **Excluded Folders**: Folders to ignore in calculations (uses intelligent chip-based selector)
- **Link Counting Method**:
  - **Instances**: Count every link occurrence
  - **Unique**: Count each target only once
- **Language/Variant**: Choose between:
  - Deutsch - Daoistische Gamification
  - Deutsch - Neutral (LYT-Fokus)
  - English - Daoist Gamification
  - English - Neutral (LYT Focus)
- **Point Multipliers**: Customize how much each element is worth
- **Consistency Weights**: Adjust 30/90/365-day activity weights
- **Energy Multipliers**: Fine-tune Confucian/Daoist/Buddhist balance
- **LYT Folder Assignments**: Assign folders to archetypes (optional)
- **Show LYT Archetypes**: Toggle LYT section visibility

---

## 📖 Usage Guide

### Dashboard Overview

```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🏮 Shen Level 5 - Der Strukturierer
   [Daily Inspirational Quote]
━━━━━━━━━━━━━━━━━━━━━━━━━━━━

🔥 KULTIVIERUNG
━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Stufe: 築基 Fundament (3)
XP: 720 / 1500
[████████░░░░░░░░░░░░] 48%

[🔥 KULTIVIERE AKTUELLE NOTE]

Kultivierte Notizen: 47 / 1.200 (3.9%)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━

📊 PKM Statistiken (Shen Points - Passiv)
[... automatic vault statistics ...]
```

### Cultivation Workflow

1. **Write/improve a note**
   - Add content, links, structure
   - Mark foreign content with `%% START_FOREIGN %%` ... `%% END_FOREIGN %%`
   - Add frontmatter, tags, lists

2. **Cultivate the note**
   - Click button in dashboard OR
   - Use command `Cmd/Ctrl+Shift+K`

3. **Review XP breakdown**
   - Notice shows exactly what you earned
   - Check frontmatter for cultivation history

4. **Track progress**
   - Dashboard shows total cultivation XP
   - See current level and progress to next
   - View percentage of vault cultivated

### Frontmatter Properties

After cultivation, your note gets these properties:

```yaml
---
cultivation_xp: 65
cultivation_count: 3
last_cultivation: 2025-11-24
---
```

- `cultivation_xp`: Current XP value of this note
- `cultivation_count`: How many times you've cultivated it
- `last_cultivation`: Date of last cultivation

**Tip**: You can manually check/edit these if needed!

---

## 🎨 Themes & Languages

### Available Locales

**Daoist Gamification** (Spiritual/Playful):
- Rank titles: "The Seeker", "The Learner", "The Master Weaver", "The Sage"
- Energy types: "Confucian Energy", "Daoist Energy", "Buddhist Energy"
- Daily quests with mystical flair

**Neutral (LYT Focus)** (Professional/Practical):
- Rank titles: "Beginner", "Learner", "Practitioner", "Master"
- Work types: "Structure", "Networking", "Synthesis"
- Task-oriented recommendations

### Creating Custom Locales

1. Copy a locale file from `locales/`
2. Rename it (e.g., `en-custom.json`)
3. Edit the translations
4. Add to `AVAILABLE_LOCALES` in `main.js`

---

## 💡 Tips & Best Practices

### Cultivation Strategy

- **Start with important notes**: Don't try to cultivate everything at once
- **Focus on improvement**: Multiple cultivations only help if you actually improve the note
- **Balance is key**: Don't neglect structure or links for word count
- **Use foreign content markers**: Get fair XP for your own thinking
- **Check XP breakdown**: Learn what gives you the most points

### Vault Organization

- **Use MOCs** for structure (10 points each in Shen system)
- **Link generously** (3 points per link in Cultivation)
- **Tag consistently** (5 structure points)
- **Revisit old notes** (10 XP age bonus if >7 days)

### Gamification Balance

- **Passive (Shen Points)**: Shows your vault's overall health
- **Active (Cultivation)**: Rewards conscious improvement
- **Don't chase points**: Use them as motivation, not obsession
- **Quality > Quantity**: A well-cultivated note beats 10 mediocre ones

---

## 🔧 Troubleshooting

### Dashboard doesn't appear
- Check if plugin is enabled in settings
- Try reloading Obsidian
- Check console for errors (Ctrl+Shift+I)

### Cultivation button does nothing
- Make sure a note is open and active
- Check if frontmatter is valid YAML
- Try the command `Cmd/Ctrl+Shift+K` instead

### XP seems wrong
- Check if foreign content is properly marked
- Verify frontmatter exists (5 structure points)
- Check if links are valid wikilinks `[[Note]]`
- Old notes (>7 days) should get age bonus

### Stats not updating
- Enable auto-refresh in settings
- Manually refresh: reopen dashboard
- Check excluded folders setting

---

## 🤝 Contributing

Contributions are welcome! Please:
- Open an issue for bugs or feature requests
- Submit pull requests for improvements
- Share your custom locale files
- Report performance issues with large vaults

---

## 📜 License

[Your license here]

---

## 🙏 Credits

**Author**: Dr. Jochen Kulow

**Inspired by**:
- **Linking Your Thinking (LYT)** by Nick Milo
- **Zettelkasten Method** by Niklas Luhmann
- **Eastern Philosophy**: Confucius, Laozi, Zhuangzi, Buddhist teachings
- **Cultivation/Xianxia novels**: Progression and leveling concepts

**Special Thanks**:
- Obsidian community for feedback and inspiration
- Claude (Anthropic) for development assistance

---

## 📊 Version History

- **2.0.0** (2025-11-24): 🔥 Cultivation System - Active note rating and XP progression
- **1.9.1** (2025-11-24): 30 daily quotes from Eastern philosophy
- **1.8.1** (2025-11-24): Intelligent folder selection with chips
- **1.8.0** (2025-11-24): MetadataCache integration for accurate link counting
- **1.7.0** (2025-11-24): Folder autocomplete for LYT archetypes
- **1.6.0** (2025-11-24): External locale system with 4 variants
- **1.5.0** (2025-11-24): Folder-based LYT archetypes
- Earlier versions: See CHANGELOG.md

---

## 🔮 Roadmap

Potential future features:
- Historical cultivation tracking (XP over time graphs)
- Achievements/badges system
- Custom cultivation criteria
- Export statistics to CSV
- Mobile optimization
- Community quote packs
- Integration with Daily Notes
- Vault comparison stats

---

**May your cultivation journey lead to wisdom and mastery! 🏮**

*"温故而知新，可以为师矣。"*
*"By reviewing the old, one learns the new. Such a person can be a teacher."*
— Confucius, Analects 2.11
