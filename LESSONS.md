# AP Calculus 备课规则

讲义、slides、学案等备课交付物的规则。练习网站的规则在 `AGENTS.md`。

## PDF language contract

All generated PDF deliverables in this project must use English-only visible content and English-only PDF metadata. Chinese may be used in internal discussion or non-PDF working notes, but it must not appear in exported PDFs. This project-level delivery rule overrides the bilingual first-use guidance below whenever the output format is PDF.

Exception (teacher 2026-11-01): the teacher copy of a lesson-prep handout (`<lesson> - Handout (Teacher).pdf`) may contain Chinese teacher notes, purpose lines and solutions; its student content stays English. The student copy and the answer copy stay English-only.

## Canonical LaTeX templates

- Notes use the A4, 11pt Hashem-inspired semantic-color layout under `资料/notes/unit-1/hashem/`.
- The Hashem color semantics remain consistent across formats: red for definitions, blue for theorems and questions, teal for examples, amber for cautions, green for applications, and gray for notes.

## Slide visual sourcing contract

- A storyboard visual cue is a delivery requirement, not a placeholder. The finished slide must contain the actual teaching visual or a documented reason why it was omitted.
- Use editable TikZ/PGFPlots for mathematical graphs, geometric constructions, areas, tangent/secant relationships, and other native mathematical diagrams when that is the clearest representation.
- For historical people, manuscripts, scientific data graphics, and real-world contexts, locate and use a real, identity-verified source asset. Do not substitute an AI-generated historical portrait for documentary evidence.
- Prefer public-domain or clearly licensed assets from museums, libraries, archives, universities, scientific agencies, or Wikimedia Commons with complete source metadata.
- Record the source page, creator or institution, license or rights note, caption, access date, and local filename under the lesson folder's `media/` (the material list `materials.yaml` of the lesson holds this record).
- Photographs must add context, scale, motivation, or evidence. Do not add decorative stock imagery when a mathematical visual would teach the idea better.
- Inspect the final crop and rendering at full-slide size. Public samples must exclude classroom join codes, account data, and other private course information.

> 注：本文件放在 `ap-calculus-practice` 仓库根目录，随仓库提交。下面讲义、幻灯片部分提到的 `资料/`、`slides/` 路径位于课程文件夹 `~/Documents/20_Study/AP Calculus/`，不在仓库里；在课程文件夹工作时，由那里的 `CLAUDE.md` 指向本文件。

## 讲解风格

撰写讲义、概念解释、例题解析、复习材料和网页时，使用全局技能 `teaching-style`（源文件在 `claude-config` 仓库的 `skills/teaching-style/`）。它规定：先直觉后形式、有边界的类比、可靠的历史与词源、中英对照术语、多个不同应用场景、先解释术语、视觉优先，以及交付前检查。AP Calculus 在此基础上还要满足下一节。

## AP Calculus 特别要求

- 同时关注图像、数值表、解析式和文字情境之间的转换。
- 明确区分函数值、平均变化率、瞬时变化率、导数值、积分值和累积量。
- 涉及模型时说明变量、单位、初始条件、定义域和结论适用的区间。
- 说明局部信息如何支持结论，也说明何时不能把局部结论推广到全局。
- 例题解析应解释“为什么选择这个方法”，而不只是展示计算步骤。
