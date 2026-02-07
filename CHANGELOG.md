# Changelog

All notable changes to the Goldweaver plugin will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.0.0] - 2025-11-24

### 🔥 MAJOR FEATURE: Cultivation System

**Active Gamification** - Users now actively rate and cultivate their notes to earn XP!

### Added
- **Cultivation System**: Brand new active progression system separate from passive Shen Points
- **calculateCultivationXP()**: Calculates XP based on 5 criteria (max 110 XP per note):
  - 📝 **Umfang** (20 XP): Word count milestones (>50, >200, >500, >1000)
  - 🔗 **Vernetzung** (30 XP): 3 XP per link (uses MetadataCache)
  - ✍️ **Eigener Content** (30 XP): Ratio of own content vs. foreign content
  - 🏗️ **Struktur** (20 XP): Headings, tags, frontmatter, lists
  - 📅 **Alter-Bonus** (10 XP): Notes >7 days old get revision bonus
- **Foreign Content Markup**: New syntax to mark foreign/quoted content:
  ```markdown
  %% START_FOREIGN %%
  %% START_FOREIGN: Source Name %%
  Quoted or foreign content here
  %% END_FOREIGN %%
  ```
- **9 Cultivation Levels** with Chinese names:
  1. 凡人 Sterblicher (0-100 XP)
  2. 入門 Eingeweihter (100-300 XP)
  3. 築基 Fundament (300-700 XP)
  4. 開光 Erleuchtung (700-1500 XP)
  5. 金丹 Goldener Kern (1500-3000 XP)
  6. 元嬰 Geist-Embryo (3000-6000 XP)
  7. 出竅 Seelen-Austritt (6000-12000 XP)
  8. 分神 Geist-Teilung (12000-25000 XP)
  9. 大乘 Große Vollendung (25000+ XP)
- **Cultivation Dashboard Section**: New prominent section showing:
  - Current cultivation level and XP progress
  - Visual progress bar
  - Large "🔥 KULTIVIERE AKTUELLE NOTE" button
  - Cultivation statistics (cultivated notes count and percentage)
- **Cultivation Command**: "Kultiviere aktuelle Note" with hotkey Cmd/Ctrl+Shift+K
- **Frontmatter Properties** for cultivated notes:
  - `cultivation_xp`: Current XP value of the note
  - `cultivation_count`: How many times cultivated
  - `last_cultivation`: Last cultivation date (YYYY-MM-DD)
- **Rich Cultivation Notice**: 10-second popup showing:
  - Note name and earned XP
  - Detailed breakdown by category
  - Foreign vs. own content statistics
  - Total cultivation XP and level
  - Cultivation progress
- **Beautiful CSS Styling**:
  - Gradient background for cultivation section
  - Animated hover effects on button
  - Modern gradient button design
  - Responsive layout

### Changed
- **Dual Progression System**:
  - **Shen Points** (passive): Automatic vault-wide statistics
  - **Cultivation XP** (active): User-driven note rating system
- Dashboard now shows both systems separately
- Cultivation section appears prominently after header, before passive stats

### Philosophy
The Cultivation System enables **equal progression** for all users:
- New users with small vaults can start cultivating immediately
- Experienced users with large vaults don't have unfair advantage
- Progress is based on **quality and active improvement**, not just quantity
- Users decide which notes are important to them
- Multiple cultivations of same note only award XP for actual improvements

### Technical Details
- `getTotalCultivationXP()`: Efficiently sums all cultivation_xp from frontmatter via MetadataCache
- Fast even with 10,000+ notes (no file reads, only cache access)
- Regex-based foreign content detection: `/%%\s*START_FOREIGN[^\n]*%%([\s\S]*?)%%\s*END_FOREIGN\s*%%/g`
- Source information in START_FOREIGN marker is ignored by parser but useful for documentation
- `cultivateCurrentNote()` updates frontmatter and shows detailed results

## [1.9.1] - 2025-11-24

### Added
- Daily inspirational quotes feature in dashboard header
- New `quotes.json` file with 30 Eastern philosophy quotes
- Quotes from Confucius (论语), Laozi (道德经), Zhuangzi (庄子), Mencius (孟子), Buddhist texts, and Neo-Confucian philosophy
- Beautiful CSS styling for quote display with original text, translation, and source
- `loadRandomQuote()` function that randomly selects a quote on each dashboard refresh

### Changed
- `renderHeader()` function is now async to support quote loading
- Quote container includes three-tier display: Chinese text, German/English translation, and source attribution

## [1.9.0] - 2025-11-24

### Added
- Initial quote system implementation (20 quotes)

## [1.8.1] - 2025-11-24

### Added
- Intelligent folder selection with autocomplete for "Excluded Folders" setting
- Chip-based UI for excluded folders matching LYT folder selectors
- Migration logic for converting old comma-separated excluded folders to array format

### Changed
- `excludedFolders` setting changed from String to Array format
- All folder settings now use consistent `FolderSuggestComponent` interface

### Fixed
- Settings page rendering issue with folder selectors

## [1.8.0] - 2025-11-24

### Changed
- **BREAKING**: Replaced regex-based link counting with Obsidian's MetadataCache API
- Link counting now matches other plugins like "Vault Statistics" (more accurate)
- Link counts exclude code blocks and comments automatically
- Significant performance improvement (no file reads required)

### Technical Details
- Changed from `content.match(/\[\[(.*?)\]\]/g)` to `cache?.links || []`
- Resolves discrepancy between plugin count (5600) and accurate count (4762)

## [1.7.1] - 2025-11-24

### Fixed
- Settings page breaking when loading legacy string-based folder settings
- Added robust migration logic in `loadSettings()` to convert strings to arrays
- Added `Array.isArray()` checks in `FolderSuggestComponent` constructor
- Added try-catch error handling in FolderSuggestComponent rendering

### Technical Details
- Fixed compatibility issue with existing `data.json` files containing comma-separated folder paths

## [1.7.0] - 2025-11-24

### Added
- **Intelligent Folder Selection**: New `FolderSuggestComponent` class for all LYT archetype folders
- Live autocomplete folder search while typing
- Full path display to distinguish folders with identical names
- Chip-based UI with × remove buttons for selected folders
- Enter key selection and Escape key to close suggestions
- Folder suggestions sorted alphabetically

### Changed
- LYT folder settings changed from String to Array format:
  - `lytInnerGuideFolders`: `""` → `[]`
  - `lytSynthesizerFolders`: `""` → `[]`
  - `lytProducerFolders`: `""` → `[]`
  - `lytCreativeFolders`: `""` → `[]`
- Settings UI replaced text fields with folder selector components
- Added migration logic to automatically convert old comma-separated values to arrays

### Added CSS
- `.goldweaver-folder-chips` - Container for selected folder chips
- `.goldweaver-folder-chip` - Individual chip styling
- `.goldweaver-folder-chip-remove` - Remove button styling
- `.goldweaver-folder-input-container` - Input wrapper with relative positioning
- `.goldweaver-folder-input` - Search input field
- `.goldweaver-folder-suggestions` - Dropdown suggestions container
- `.goldweaver-folder-suggestion` - Individual suggestion item

## [1.6.0] - 2025-11-24

### Added
- **External Locale System**: All language strings moved to external JSON files
- Four locale variants:
  - `de-daoist.json` - Deutsch mit daoistischer Gamification
  - `de-neutral.json` - Deutsch neutral mit LYT-Fokus
  - `en-daoist.json` - English with Daoist gamification
  - `en-neutral.json` - English neutral with LYT focus
- New `locales/` directory for language files
- `loadLocale()` function for async locale loading
- `AVAILABLE_LOCALES` constant for locale selection in settings
- Locale dropdown in settings UI

### Changed
- Removed hardcoded `LANGUAGES` object (~390 lines)
- Changed `language: "de"` setting to `locale: "de-daoist"`
- All classes now load locale asynchronously during initialization
- Settings page displays locale names from JSON files

### Technical Details
- Locale files use JSON format with key-value pairs
- Automatic fallback to `de-daoist` if locale file not found
- Enables users to create custom locale variants without modifying code

## [1.5.0] - 2025-11-24

### Added
- Folder-based LYT Archetype detection (5 points per note in assigned folder)
- Four new settings for LYT folder assignments:
  - Inner Guide Folders
  - Synthesizer Folders
  - Producer Folders
  - Creative Folders
- Folders can be specified as comma-separated lists
- Combined scoring: Frontmatter properties (0-10 points) + Folder assignment (5 points)

### Changed
- `calculateLYTArchetypes()` now checks both frontmatter AND folder paths
- LYT section displays counts for both frontmatter and folder-based ratings
- Average calculation includes both rating types

### DataView Companion
- Created `Goldweaver v8.md` - DataView version with plugin feature parity
- Network Analysis included
- LYT Archetypes (frontmatter-based only in DataView)
- All multipliers configurable via frontmatter
- Uses MetadataCache for consistency

## [1.4.0] - Earlier

### Added
- LYT Archetypes Self-Assessment Profile
- Four archetypes: Inner Guide, Synthesizer, Producer, Creative
- Frontmatter properties for rating notes (0-10 scale)
- Toggle to show/hide LYT section in dashboard
- Balance visualization for archetype distribution

## [1.3.0] - Earlier

### Added
- Network Analysis section
- Coverage Ratio metric
- Orphaned notes detection
- Quality indicators for network metrics
- Warning when >30% notes are orphaned

## [1.2.0] - Earlier

### Added
- Energy Balance system (Confucian, Daoist, Buddhist)
- Personalized Daily Quests based on weakest energy
- Quest recommendations for MOC development, networking, synthesis
- Energy bar visualizations

## [1.1.0] - Earlier

### Added
- Consistency Multiplier system
- Activity tracking over 30, 90, and 365 days
- Weighted consistency bonus
- Consistency Analysis section in dashboard

## [1.0.0] - Earlier

### Initial Release
- Basic point system (Notes, Links, MOCs, Synthesis Memos)
- Level progression system (10 levels)
- Rank titles
- Progress bar
- Points breakdown table
- Auto-refresh functionality
- Excluded folders setting
- Link counting methods (instances vs unique)

---

## Version History Summary

- **1.9.x** - Daily quotes system
- **1.8.x** - MetadataCache integration & folder selection improvements
- **1.7.x** - Intelligent folder selection with autocomplete
- **1.6.x** - External locale system
- **1.5.x** - Folder-based LYT archetypes
- **1.4.x** - LYT Archetypes self-assessment
- **1.3.x** - Network analysis
- **1.2.x** - Energy balance & quests
- **1.1.x** - Consistency multiplier
- **1.0.x** - Initial release

---

## Roadmap / Ideas for Future Versions

### Potential Features
- Export statistics to CSV/JSON
- Historical data tracking over time
- Custom quest creation
- Achievements/badges system
- Graph view integration
- Daily/weekly reports
- Multi-vault support
- Community-contributed quote packs
- Customizable rank titles
- Theme customization options

### Technical Improvements
- Performance optimization for large vaults (>10,000 notes)
- Caching for faster statistics calculation
- Background processing for auto-refresh
- Unit tests for core calculations
- API for other plugins to integrate

---

## Contributing

If you have suggestions for new features or improvements, please open an issue or submit a pull request on GitHub.

## License

[License information here]

## Credits

**Author**: Dr. Jochen Kulow

**Philosophy Sources**:
- Confucius - Analects (论语)
- Laozi - Daodejing (道德经)
- Zhuangzi (庄子)
- Mencius (孟子)
- Buddhist Sutras (心经, 金刚经)
- Neo-Confucian texts

**Inspired by**:
- LYT Framework (Linking Your Thinking) by Nick Milo
- Zettelkasten method
- Personal Knowledge Management principles
- Eastern philosophy and wisdom traditions
