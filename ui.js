const $ = (id) => document.getElementById(id),
  el = (tag, text) => {
    const e = document.createElement(tag);
    e.textContent = text;
    return e;
  };
let en = !navigator.language.startsWith("ko"),
  s = {
    version: 1,
    name: "Solar Burst",
    visual: { x: 0, y: 0, r: 120 },
    damage: { x: 24, y: 0, r: 155 },
    telegraphMs: 0,
    minWarningMs: 300,
    visualStartMs: 500,
    visualEndMs: 850,
    damageStartMs: 350,
    damageEndMs: 940,
    expectedHits: 1,
    hitsMs: [350, 860],
    mirror: { x: 24, y: 0, r: 155 },
    tolerance: 3,
    timeToleranceMs: 20,
  },
  result;
const tr = (a, b) => (en ? b : a),
  fmt = (n) => (typeof n === "number" ? +n.toFixed(3) : JSON.stringify(n));
function plot() {
  const c = $("plot").getContext("2d"),
    v = s.visual,
    d = s.damage;
  const scale =
    300 /
    Math.max(
      ...[v, d].flatMap((a) => [
        Math.abs(a.y) + a.r,
        (Math.abs(a.x) + a.r) * 0.6,
      ]),
    );
  c.clearRect(0, 0, 1200, 720);
  c.save();
  c.translate(600, 360);
  c.strokeStyle = "#233146";
  c.lineWidth = 1;
  for (let i = -600; i <= 600; i += 48) {
    c.beginPath();
    c.moveTo(i, -360);
    c.lineTo(i, 360);
    c.moveTo(-600, i);
    c.lineTo(600, i);
    c.stroke();
  }
  drawSheet(c, scale);
  for (const [a, color] of [
    [v, "#5fe4ca"],
    [d, "#ff887b"],
  ]) {
    const x = a.x * scale,
      y = -a.y * scale,
      r = a.r * scale;
    c.beginPath();
    c.arc(x, y, r, 0, 2 * Math.PI);
    c.fillStyle = color + "17";
    c.fill();
    c.strokeStyle = color;
    c.lineWidth = 4;
    c.setLineDash(a === v ? [] : [14, 10]);
    c.stroke();
    c.setLineDash([]);
    c.fillStyle = color;
    c.fillRect(x - 5, y - 5, 10, 10);
  }
  c.strokeStyle = "white";
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(-18, 0);
  c.lineTo(18, 0);
  c.moveTo(0, -18);
  c.lineTo(0, 18);
  c.stroke();
  c.restore();
  c.font = "24px Consolas";
  c.fillStyle = "#5fe4ca";
  c.fillText("VIS  R " + v.r, 24, 42);
  c.fillStyle = "#ff887b";
  c.fillText("HIT  R " + d.r, 24, 78);
}
function render() {
  try {
    result = judge(s);
    $("msg").textContent = "";
  } catch (e) {
    result = null;
    $("msg").textContent = e.message;
  }
  $("save").disabled = $("report").disabled = !result;
  $("json").value = JSON.stringify(s, null, 2);
  $("title").textContent = s.name;
  $("status").className = result?.status === "passed" ? "mint" : "red";
  $("status").textContent = !result
    ? "INVALID"
    : result.issues.length
      ? tr("확인 필요 ", "Review ") + result.issues.length
      : "PASS";
  $("results").replaceChildren();
  $("tracks").replaceChildren();
  $("mirror").textContent = "";
  if (!result) {
    $("plot").getContext("2d").clearRect(0, 0, 1200, 720);
    return;
  }
  plot();
  const total = Math.max(s.visualEndMs, s.damageEndMs, s.telegraphMs);
  for (const [label, start, end, color] of [
    [tr("예고", "Warning"), s.telegraphMs, s.damageStartMs, "#f5c56e"],
    [tr("시각 효과", "Visual"), s.visualStartMs, s.visualEndMs, "#5fe4ca"],
    [tr("피해 판정", "Damage"), s.damageStartMs, s.damageEndMs, "#ff887b"],
  ]) {
    let row = el("div", ""),
      track = el("div", ""),
      bar = el("div", "");
    row.className = "time";
    track.className = "track";
    bar.className = "bar";
    Object.assign(bar.style, {
      left: (start / total) * 100 + "%",
      width: (Math.max(0, end - start) / total) * 100 + "%",
      background: color,
    });
    track.append(bar);
    row.append(
      el("label", label),
      track,
      el("code", fmt(start) + "–" + fmt(end)),
    );
    $("tracks").append(row);
  }
  const labels = {
    OUTSIDE: "보이는 범위 밖 피해",
    UNCOVERED: "피해가 닿지 않는 범위",
    EARLY: "판정 시작이 빠름",
    LATE: "판정 시작이 늦음",
    SHORT: "판정 조기 종료",
    LINGER: "종료 후 판정 잔류",
    MIRROR: "좌우 반전 오차",
    WARNING: "예고 시간 부족",
    STRAY: "판정 시간 밖 타격",
    COUNT: "타격 횟수 불일치",
    UNCONFIRMED: "입력값 확인 필요",
  };
  for (const i of result.issues) {
    const row = el("div", "");
    row.className = "issue";
    row.append(
      el("code", tr(labels[i.code], i.code)),
      el("span", fmt(i.actual) + " → " + fmt(i.expected) + " " + i.unit),
    );
    $("results").append(row);
  }
  if (!result.issues.length)
    $("results").textContent = tr(
      "입력된 검사 항목이 모두 통과했습니다.",
      "All supplied checks passed.",
    );
  $("mirror").textContent = result.mirrorChecked
    ? tr("좌우 반전 검사 포함", "Mirror checked")
    : tr(
        "반대 방향 데이터 없음 · 반전 검사 생략",
        "Mirror skipped · opposite direction missing",
      );
}
function build() {
  for (const [k, v] of Object.entries({
    overlay: ["PNG 시트 겹쳐 보기", "Overlay PNG sheet"],
    clear: ["이미지 제거", "Remove image"],
    open: ["JSON 열기", "Open JSON"],
    save: ["스킬 저장", "Save skill"],
    sample: ["예제 복원", "Reset demo"],
    report: ["결과 저장", "Report"],
    vis: ["━ 시각 범위", "━ Visual"],
    dmg: ["┄ 피해 판정", "┄ Damage"],
    origin: ["＋ 시전자", "＋ Caster"],
    time: ["시간 비교 (ms)", "Timeline (ms)"],
    checks: ["검사 결과 · 측정값 → 기준", "Diagnostics · actual → target"],
    edit: ["스킬 설정", "Attack settings"],
    draftLabel: ["미확인 초안", "Unverified draft"],
    note: [
      "엔진에서 가져온 값과 예시 값을 확인한 후 초안을 해제하세요. 좌표는 시전자 기준이며 위쪽이 +Y입니다.",
      "Verify template and engine values before clearing draft. Caster-relative, Y up.",
    ],
    raw: ["JSON 직접 편집 · 반전 데이터 추가", "Edit JSON / add mirror"],
    apply: ["JSON 적용", "Apply JSON"],
  }))
    $(k).textContent = tr(...v);
  $("lang").textContent = en ? "한국어" : "EN";
  document.documentElement.lang = en ? "en" : "ko";
  $("fields").replaceChildren();
  function group(obj, keys, labels) {
    let g = el("div", "");
    g.className = "fields";
    keys.split(" ").forEach((key, i) => {
      const label = el("label", labels[i]),
        input = el("input", "");
      input.type = typeof obj[key] === "number" ? "number" : "text";
      input.value = obj[key];
      input.step = "any";
      if (input.type === "text") label.style.gridColumn = "1/-1";
      input.oninput = () => {
        obj[key] =
          key === "hitsMs"
            ? input.value.trim()
              ? input.value.split(",").map((a) => (a.trim() ? Number(a) : NaN))
              : []
            : input.type === "number"
              ? input.valueAsNumber
              : input.value;
        render();
      };
      label.append(input);
      g.append(label);
    });
    $("fields").append(g);
  }
  sheetLabels();
  group(s, "name", [tr("이름", "Name")]);
  for (const [k, label] of [
    ["visual", tr("시각", "Visual")],
    ["damage", tr("피해", "Hit")],
    ["mirror", tr("반전", "Mirror")],
  ])
    if (s[k])
      group(s[k], "x y r", [
        label + " X",
        label + " Y",
        label + tr(" 반경", " radius"),
      ]);
  group(
    s,
    "telegraphMs visualStartMs visualEndMs",
    tr(
      ["예고 시작", "시각 시작", "시각 종료"],
      ["Warn start", "VFX start", "VFX end"],
    ),
  );
  group(
    s,
    "minWarningMs damageStartMs damageEndMs",
    tr(
      ["최소 예고", "피해 시작", "피해 종료"],
      ["Min warning", "Hit start", "Hit end"],
    ),
  );
  group(
    s,
    "tolerance timeToleranceMs expectedHits",
    tr(
      ["공간 허용치", "시간 허용치", "목표 타격 수"],
      ["Space slack", "Time slack", "Target hits"],
    ),
  );
  group(s, "hitsMs", [
    tr(
      "관측 타격 시각 (ms, 쉼표로 구분)",
      "Observed hits (ms, comma separated)",
    ),
  ]);
  $("draft").checked = !!s.draft;
  render();
}
function load(text) {
  try {
    let data = JSON.parse(text);
    if (data.version === undefined) data = fromFlare(data);
    judge(data);
    s = data;
    sheet = null;
    $("png").value = "";
    build();
  } catch (e) {
    $("msg").textContent = e.message;
  }
}
function save(data, file) {
  const a = el("a", "");
  a.download = file;
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
$("draft").onchange = (e) => {
  s.draft = e.target.checked;
  render();
};
$("open").onclick = () => $("file").click();
$("file").onchange = async (e) => {
  if (e.target.files[0]) load(await e.target.files[0].text());
  e.target.value = "";
};
$("apply").onclick = () => load($("json").value);
$("save").onclick = () => save(s, "attack.json");
$("report").onclick = () => save(result, "report.json");
$("lang").onclick = () => {
  en = !en;
  build();
};
$("sample").onclick = () => location.reload();

let sheet = null;
const controls = [6, 4, 256].map((n) => {
  const input = el("input", "");
  input.type = "number";
  input.min = 1;
  input.value = n;
  input.oninput = () => {
    sheetLabels();
    if (result) plot();
  };
  return input;
});
function sizes() {
  return controls.map((c, i) =>
    Math.min(
      i === 2 ? 1e9 : 4096,
      Math.max(1, Math.floor(c.valueAsNumber || 1)),
    ),
  );
}
function sheetLabels() {
  const [x, y] = sizes();
  ["cols", "rows", "width"].forEach((id, i) => {
    const label = $(id + "Label");
    if (!label.firstChild)
      label.append(document.createTextNode(""), controls[i]);
    label.firstChild.nodeValue = tr(
      ["열", "행", "프레임 폭 (단위)"][i],
      ["Columns", "Rows", "Width (units)"][i],
    );
  });
  $("frame").max = x * y;
  $("frameLabel").textContent =
    tr("프레임 ", "Frame ") + $("frame").value + " / " + x * y;
}
function drawSheet(c, scale) {
  if (!sheet) return;
  const [x, y, units] = sizes(),
    i = $("frame").value - 1,
    w = sheet.width / x,
    h = sheet.height / y,
    dw = scale * units,
    dh = (dw * h) / w;
  c.drawImage(
    sheet,
    (i % x) * w,
    Math.floor(i / x) * h,
    w,
    h,
    -dw / 2,
    -dh / 2,
    dw,
    dh,
  );
}
$("frame").oninput = () => {
  sheetLabels();
  if (result) plot();
};
$("clear").onclick = () => {
  sheet = null;
  $("png").value = "";
  if (result) plot();
};
$("png").onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    sheet = await createImageBitmap(file);
    controls[0].value = sheet.width === 1536 ? 6 : 1;
    controls[1].value =
      sheet.width === 1536 ? Math.max(1, Math.floor(sheet.height / 256)) : 1;
    $("frame").value = 1;
    sheetLabels();
    if (result) plot();
  } catch {
    $("msg").textContent = "Invalid PNG";
  }
};
build();
