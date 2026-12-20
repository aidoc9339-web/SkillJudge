# SkillJudge

**2D 스킬의 시각 범위와 실제 공격 판정을 비교합니다.**  
Offline attack QA for Unity, Godot & Unreal Engine • Korean / English • MIT

[Download ZIP](https://github.com/aidoc9339-web/SkillJudge/releases/latest) · [Engine setup](engines/README.md) · [Agent setup](#agents) · [English](#english)

![SkillJudge inspecting an attack](docs/preview.png)

## 1분 사용법

1. ZIP을 풀고 **index.html**을 여세요. 설치나 네트워크 연결 없이 동작합니다.
2. 기본 예제에서 시각 반경 120, 피해 반경 155, 중심 차이 24를 확인하세요. 피해가 오른쪽으로 최대 59단위 더 뻗습니다. 허용치는 3입니다.
3. 피해 X와 반전 X를 0, 피해 반경과 반전 반경을 120으로 바꾸세요. 피해 시작을 500, 종료를 850, 관측 타격 시각을 500 하나로 바꾸면 다섯 문제가 사라집니다.
4. **스킬 저장**은 다시 열 수 있는 입력 JSON, **결과 저장**은 검토용 보고서입니다. 원본 파일은 변경하지 않습니다. 다른 파일을 열기 전에 변경 사항을 저장하세요.

### 내 게임에서 쓰기

[엔진별 내보내기](engines/README.md)로 만든 JSON을 열고 예고, 시각 효과, 피해 시작과 종료, 타격 기록을 입력하세요. 단일 대상이 공격 범위에 계속 머무는 한 번의 시전을 기준으로 합니다. 시간을 모르면 미확인 초안을 유지하세요. 좌우 반전은 JSON 직접 편집에서 선택 항목 `mirror`를 추가해야 검사합니다.

[SkillFlare](https://github.com/aidoc9339-web/SkillFlare) 프리셋은 프레임 수와 FPS로 전체 길이만 가져옵니다. **PNG 시트 겹쳐 보기**에서 시트의 열·행 수와 한 프레임이 차지하는 게임 단위 폭을 맞추세요. 예를 들어 256px 한 칸이 100px/unit이면 폭은 2.56입니다. 프레임 중앙이 시전자 위치입니다. 이미지는 눈으로 대조하는 용도이며 저장되지 않습니다.

## English

Open **index.html** and switch to EN. Load [clean](examples/clean.json) or [broken](examples/broken.json) input. Edit circles and timings, overlay an optional PNG sheet, and save input and report separately. A SkillFlare preset gives a duration-only draft. Set sheet columns, rows and frame width in world units, with the caster at frame center. No image or telemetry is uploaded.

Version 1 checks a **static circular footprint** per file. It does not infer visual intent from pixels, observe live collisions or simulate moving projectiles. Use the [editor exporters](engines/README.md) for geometry, supply recorded hits for one continuously exposed target and confirm draft values before treating a pass as evidence.

## CLI & CI

Node.js 20+ · zero dependencies · run from the extracted folder.

```sh
node cli.js scan examples/clean.json
node cli.js scan examples --format json
node cli.js flare path/to/preset.json
node --test
```

Scan returns JSON. Exit **0** means passed, **1** findings, **2** invalid data or I/O failure. The examples directory intentionally exits 1. In CI, scan a dedicated folder of attack files only. Every JSON file there is evaluated, including nested folders except hidden directories, symlinks and node_modules. Keep reports elsewhere. The flare command prints a draft to stdout.

### Input contract

Start with [the complete example](examples/clean.json). Use version 1, a name, consistent world units, and nonnegative milliseconds from cast start. Coordinates are relative to the caster, +Y up. Each circle has x, y and positive r. The visual circle marks intended active coverage. The damage circle describes actual reach. Optional mirror is the observed **opposite** damage pose. Optional draft=true blocks passing.

| Code | Meaning |
|---|---|
| OUTSIDE / UNCOVERED | Center distance plus one radius minus the other exceeds tolerance, measured in each direction |
| MIRROR | Distance from reflected damage center plus absolute radius difference exceeds tolerance |
| EARLY / LATE | Damage starts before / after visualStartMs beyond timeToleranceMs |
| SHORT / LINGER | Damage ends before / after visualEndMs beyond timeToleranceMs |
| WARNING | damageStartMs minus telegraphMs is below minWarningMs |
| COUNT / STRAY | hitsMs count differs from expectedHits or an event falls outside [damageStartMs, damageEndMs) |
| UNCONFIRMED | Verify the evidence before clearing draft |

## Agents

Install a self-contained skill in a trusted project. Replace paths with the project root. The installer refuses to overwrite existing skills.

```sh
node install.js "/path/to/project/.agents/skills"
node install.js "/path/to/project/.claude/skills"
```

The first directory serves [Codex](https://developers.openai.com/codex/skills/) and [Antigravity](https://antigravity.google/docs/skills/). The second serves [Claude Code](https://code.claude.com/docs/en/skills). Reopen the workspace. Ask the agent to “Use skilljudge to scan attacks/ and explain failed checks without changing game balance.”

선택 사항으로 MCP 클라이언트에 아래 명령을 등록하면 파일 경로를 전달하지 않고 JSON 한 건씩 검사할 수 있습니다. 기존 설정에 병합하세요.

### Optional MCP over stdio

Launch `node /absolute/path/to/SkillJudge/cli.js mcp`. The read-only tool **judge_skill** accepts an object with a single **skill** field containing the attack JSON. For clients with an mcpServers configuration, merge this entry using an absolute path.

```json
{"mcpServers":{"skilljudge":{"command":"node","args":["/absolute/path/to/SkillJudge/cli.js","mcp"]}}}
```

For Codex config.toml use:

```toml
[mcp_servers.skilljudge]
command = "node"
args = ["/absolute/path/to/SkillJudge/cli.js", "mcp"]
```

[MIT license](LICENSE)
